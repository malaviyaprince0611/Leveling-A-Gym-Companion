from fastapi import APIRouter
from typing import List, Optional
from levelup_core.services.exercise_db import (
    get_all_exercises,
    get_exercise_by_name,
    get_exercises_by_equipment
)

router = APIRouter()

@router.get("/")
async def list_exercises(
    category: Optional[str] = None,
    equipment: Optional[str] = None,
    search: Optional[str] = None
):
    exercises = get_all_exercises()
    if category:
        exercises = [ex for ex in exercises if hasattr(ex, 'category') and ex.category == category]
    if equipment:
        exercises = [ex for ex in exercises if hasattr(ex, 'equipment') and ex.equipment == equipment]
    if search:
        search_lower = search.lower()
        exercises = [ex for ex in exercises if search_lower in ex.name.lower()]
    return {"exercises": exercises, "total": len(exercises)}

@router.get("/{name}")
async def get_exercise(name: str):
    exercise = get_exercise_by_name(name)
    if not exercise:
        return {"error": "Exercise not found", "exercise": None}
    return {"exercise": exercise}
