"""Exercise retrieval from the shared Python movement catalog."""

from __future__ import annotations

import re
from typing import List, Optional

from levelup_core.data.catalogs import EXERCISES
from levelup_core.models.exercise import Exercise


def _as_model(item: dict) -> Exercise:
    muscles = item.get("muscles", [])
    muscle_names = [muscle.get("name", "").casefold() for muscle in muscles if isinstance(muscle, dict)]
    slug = re.sub(r"[^a-z0-9]+", "_", str(item.get("name", "").lower())).strip("_")
    return Exercise(
        id=slug,
        name=item.get("name", ""),
        muscles=muscle_names,
        category=item.get("category", "strength"),
        difficulty=item.get("difficulty", "beginner"),
        equipment=item.get("equipment", "none"),
    )


def get_all_exercises() -> List[Exercise]:
    return [_as_model(item) for item in EXERCISES]


def get_exercises_by_category(category: str) -> List[Exercise]:
    return [exercise for exercise in get_all_exercises() if exercise.category == category]


def get_exercises_by_difficulty(difficulty: str) -> List[Exercise]:
    return [exercise for exercise in get_all_exercises() if exercise.difficulty == difficulty]


def get_exercises_by_equipment(equipment: str) -> List[Exercise]:
    return [exercise for exercise in get_all_exercises() if exercise.equipment == equipment]


def get_exercise_by_name(name: str) -> Optional[Exercise]:
    needle = name.strip().casefold()
    return next((exercise for exercise in get_all_exercises() if exercise.name.casefold() == needle), None)
