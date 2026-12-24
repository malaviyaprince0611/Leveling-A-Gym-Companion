"""Nutrition calculations - Python equivalent of calorieGoals.ts logic."""

from typing import Optional
from levelup_core.models.user import UserProfile


def get_daily_calorie_goal(profile: Optional[UserProfile], goal_mode: Optional[str] = None) -> Optional[int]:
    """Return a conservative adult calorie estimate, or None when context is insufficient."""
    if get_calorie_block_reason(profile):
        return None

    base = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age
    sex_adjustment = 5 if profile.gender.lower() == "male" else -161 if profile.gender.lower() == "female" else 0
    maintenance = round((base + sex_adjustment) * 1.4)
    mode = _goal_mode(profile, goal_mode)
    if get_calorie_block_reason(profile, mode):
        return None
    adjustment = {"gain": 200, "loss": -250, "maintain": 0}[mode]
    return maintenance + adjustment


def get_protein_goal(profile: Optional[UserProfile]) -> Optional[float]:
    """Return a broad adult tracker guide; minors and invalid profiles get no target."""
    if not profile or not profile.weight or profile.age is None or profile.age < 18:
        return None
    if profile.weight < 30 or profile.weight > 350 or get_calorie_block_reason(profile):
        return None
    if profile.proteinGoal and 30 <= profile.proteinGoal <= 300:
        return round(profile.proteinGoal)
    mode = _goal_mode(profile)
    multiplier = 1.8 if mode == "loss" else 1.6 if mode == "gain" else {
        "beginner": 1.4, "intermediate": 1.6, "advanced": 1.8
    }.get((profile.activityLevel or "intermediate").lower(), 1.6)
    return round(min(profile.weight * multiplier, 180))


def _goal_mode(profile: UserProfile, requested: Optional[str] = None) -> str:
    value = (requested or profile.goal or "").lower()
    if value in {"loss", "deficit", "cut"} or any(term in value for term in ("lose", "loss", "cut", "fat loss")):
        return "loss"
    if value in {"gain", "surplus", "bulk"} or any(term in value for term in ("gain", "bulk", "build muscle")):
        return "gain"
    return "maintain"


def get_calorie_block_reason(profile: Optional[UserProfile], goal_mode: Optional[str] = None) -> Optional[str]:
    """Explain why this app withholds a personalized estimate."""
    if not profile:
        return "Complete your profile to get a calorie estimate."
    if profile.age is None:
        return "Add your age to see whether an adult calorie estimate is appropriate."
    if profile.age < 18:
        return "Personalized calorie targets are hidden for users under 18."
    if profile.age > 120:
        return "Enter a valid age to get a calorie estimate."
    if not profile.height or profile.height < 120 or profile.height > 230:
        return "Enter a valid height (120-230 cm) to get a calorie estimate."
    if not profile.weight or profile.weight < 30 or profile.weight > 350:
        return "Enter a valid weight (30-350 kg) to get a calorie estimate."
    bmi = profile.weight / ((profile.height / 100) ** 2)
    if bmi < 18.5:
        mode = _goal_mode(profile, goal_mode)
        prefix = "Weight-loss" if mode == "loss" else "Personalized"
        return f"{prefix} calorie targets are hidden because the saved measurements fall below the standard adult BMI screening range. Ask a qualified health professional for individual guidance."
    return None


def calculate_macros(profile: Optional[UserProfile], calorie_goal: Optional[int], protein_override: Optional[float] = None) -> dict:
    """Calculate broad tracker macros while keeping protein separate from creatine."""
    if not calorie_goal or not profile:
        return {"protein": 0, "carbs": 0, "fat": 0}

    protein_g = protein_override if protein_override is not None else (get_protein_goal(profile) or 0)
    protein_g = max(0, min(float(protein_g), calorie_goal / 4))
    protein_cals = protein_g * 4
    remaining = calorie_goal - protein_cals

    # Default split: 30% fat, 70% carbs of remaining
    fat_cals = remaining * 0.3
    carb_cals = remaining * 0.7

    return {
        "protein": round(protein_g),
        "carbs": round(carb_cals / 4),
        "fat": round(fat_cals / 9),
    }
