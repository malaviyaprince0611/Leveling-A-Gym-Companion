"""Compact 3-layer memory & local retrieval context builder for GymTrainerAi.

Layer 1: Pinned profile facts (always included, tiny).
Layer 2: Current snapshot totals (computed in Python so LLMs never do arithmetic).
Layer 3: Top-k relevant exercise / diet-compatible food lookups for the current query.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional

from levelup_core.models.user import UserProfile, UserState
from levelup_core.services.exercise_db import get_all_exercises
from levelup_core.services.food_db import get_food_catalog
from levelup_core.services.training import get_training_days, get_training_mode


_STOP_WORDS = {
    "the", "and", "for", "with", "what", "when", "where", "which", "could",
    "would", "should", "about", "from", "your", "this", "that", "how", "does",
    "give", "some", "good", "best", "today", "please", "want", "need", "help",
    "can", "you", "have", "make", "tell", "more", "than", "into",
}


def _query_tokens(message: str) -> List[str]:
    words = re.findall(r"[a-z][a-z'-]{2,}", (message or "").lower())
    return list(dict.fromkeys(w for w in words if w not in _STOP_WORDS))


def _diet_compatible(food_diet: Any, user_diet: str) -> bool:
    diet = (user_diet or "").lower()
    if isinstance(food_diet, str):
        tags = {food_diet.lower()}
    elif isinstance(food_diet, (list, tuple, set)):
        tags = {str(x).lower() for x in food_diet}
    else:
        return True
    if not tags:
        return True
    if diet == "vegan":
        return "vegan" in tags
    if diet in {"veg", "vegetarian"}:
        return bool({"veg", "vegetarian", "vegan"} & tags)
    return True


def retrieve_relevant_exercises(message: str, profile: Optional[UserProfile], limit: int = 3) -> List[str]:
    tokens = _query_tokens(message)
    if not tokens:
        return []
    home_mode = bool(profile and (profile.trainingMode or "").lower() == "home")
    beginner = bool(profile and (profile.activityLevel or "Beginner").lower() == "beginner")

    scored = []
    for ex in get_all_exercises():
        if home_mode and ex.equipment not in {"bodyweight", "none"}:
            continue
        if beginner and ex.difficulty not in {"beginner", "intermediate"}:
            continue
        haystack = " ".join([
            ex.name,
            ex.category or "",
            ex.equipment or "",
            " ".join(ex.muscles or []),
        ]).lower()
        name_lower = ex.name.lower()
        score = (10 if name_lower in message.lower() else 0) + sum(
            (3 if tok in name_lower else 1) for tok in tokens if tok in haystack
        )
        if score > 0:
            scored.append((score, ex))

    scored.sort(key=lambda pair: (-pair[0], pair[1].name))
    out: List[str] = []
    for _, ex in scored[:limit]:
        muscles = ", ".join(ex.muscles or [])
        out.append(f"{ex.name} ({ex.equipment}; muscles: {muscles}; level: {ex.difficulty})")
    return out


def retrieve_relevant_foods(message: str, profile: Optional[UserProfile], limit: int = 4) -> List[str]:
    if not re.search(r"food|meal|eat|diet|protein|carb|calorie|snack|lunch|dinner|breakfast|veg|vegan", message or "", re.I):
        return []
    tokens = _query_tokens(message)
    user_diet = profile.dietType if profile and profile.dietType else "nonveg"
    scored = []
    for food in get_food_catalog(user_diet):
        name = food.name
        name_lower = name.lower()
        protein = float(food.protein or 0)
        score = sum(5 for tok in tokens if tok in name_lower) + (protein / 10.0 if "protein" in (message or "").lower() else 0.0)
        if score > 0 or protein >= 10:
            scored.append((score, name, food))

    scored.sort(key=lambda item: (-item[0], item[1]))
    results: List[str] = []
    for _, name, food in scored[:limit]:
        results.append(f"{name} ({food.serving}): ~{food.calories} kcal, {food.protein}g protein, {food.carbs}g carbs (estimate)")
    return results


def build_coach_memory_context(
    message: str,
    profile: Optional[UserProfile],
    state: UserState,
    activity_context: str = "",
) -> Dict[str, Any]:
    """Assemble compact, grounded 3-layer coaching context."""
    age = profile.age if profile else None
    is_minor = age is not None and age < 18

    # Layer 1: Pinned profile facts
    if profile:
        training_days = len(get_training_days(profile))
        mode = get_training_mode(profile)
        pinned = (
            f"Name: {profile.name or 'User'} | Age band: {'teen (<18)' if is_minor else 'adult'} | "
            f"Goal: {profile.goal or 'not set'} | Level: {profile.activityLevel or 'Beginner'} | "
            f"Diet: {profile.dietType or 'not set'} | Mode: {profile.trainingMode or 'gym'} "
            f"({mode.replace('_', ' ')}, {training_days} days/wk)"
        )
    else:
        pinned = "No profile saved yet."

    # Layer 2: Pre-computed snapshot facts (avoids LLM math errors)
    protein_rem = max(0, round(state.proteinTarget - state.proteinToday)) if state.proteinTarget else None
    snapshot_parts = [
        f"Workouts (last 7d): {state.weeklyWorkoutSessions}/{state.targetWorkoutDays}",
        f"Weekly weighted volume: {round(state.weeklyVolume)} kg",
        f"Habits today: {state.completedGoodHabits}/{state.totalGoodHabits} (streak {state.streak}d)",
    ]
    if state.latestWorkout and state.latestWorkout.get("name"):
        snapshot_parts.append(f"Latest workout: {state.latestWorkout['name']}")
    if not is_minor:
        if state.proteinTarget:
            snapshot_parts.append(
                f"Protein today: {round(state.proteinToday)}g / {round(state.proteinTarget)}g "
                f"({protein_rem}g remaining)"
            )
        else:
            snapshot_parts.append(f"Protein today: {round(state.proteinToday)}g (no target set)")
        snapshot_parts.append(f"Carbs today: {round(state.carbsToday)}g | Calories today: {round(state.caloriesToday)} kcal")
        snapshot_parts.append(f"Creatine today (separate, NOT protein): {state.creatineToday:g}g")
    else:
        snapshot_parts.append("Nutrition targets hidden for users under 18.")

    if state.deviceSleepHours is not None:
        snapshot_parts.append(f"Device sleep estimate: {state.deviceSleepHours:g}h")
    if activity_context:
        snapshot_parts.append(f"Activity note: {activity_context[:300]}")

    # Layer 3: Local RAG lookups
    exercises = retrieve_relevant_exercises(message, profile, limit=3)
    foods = retrieve_relevant_foods(message, profile, limit=4)

    lines = [
        "=== PINNED PROFILE ===",
        pinned,
        "=== PRE-COMPUTED USER SNAPSHOT ===",
        "\n".join(f"- {part}" for part in snapshot_parts),
    ]
    if exercises:
        lines.append("=== RELEVANT EXERCISES ===")
        lines.extend(f"- {item}" for item in exercises)
    if foods:
        lines.append("=== DIET-COMPATIBLE FOOD REFERENCES ===")
        lines.extend(f"- {item}" for item in foods)

    return {
        "context_text": "\n".join(lines),
        "is_minor": is_minor,
        "retrieved_exercises": exercises,
        "retrieved_foods": foods,
    }
