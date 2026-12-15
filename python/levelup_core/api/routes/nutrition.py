from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from levelup_core.services.nutrition import (
    get_daily_calorie_goal,
    get_protein_goal,
    get_calorie_block_reason,
    calculate_macros,
)
from levelup_core.models.user import UserProfile, UserState

router = APIRouter()


class CalorieGoalRequest(BaseModel):
    profile: UserProfile
    state: UserState
    mode: str = "maintenance"  # "maintenance", "surplus", "deficit"


class ProteinGoalRequest(BaseModel):
    profile: UserProfile
    state: UserState


class MacrosRequest(BaseModel):
    calories: float
    protein_per_kg: Optional[float] = None
    weight_kg: Optional[float] = None
    goal: str = "maintenance"  # "maintenance", "muscle_gain", "fat_loss"


@router.post("/calorie-goal")
async def get_calorie_goal(request: CalorieGoalRequest):
    """Get daily calorie goal for the user."""
    try:
        goal = get_daily_calorie_goal(request.profile, request.state, request.mode)
        return {"calorie_goal": goal}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/protein-goal")
async def get_protein_goal_endpoint(request: ProteinGoalRequest):
    """Get daily protein goal for the user."""
    try:
        goal = get_protein_goal(request.profile, request.state)
        return {"protein_goal": goal}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/block-reason")
async def get_block_reason(request: CalorieGoalRequest):
    """Get reason for calorie block."""
    try:
        reason = get_calorie_block_reason(request.profile, request.state, request.mode)
        return {"reason": reason}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/macros")
async def calculate_macros_endpoint(request: MacrosRequest):
    """Calculate macro breakdown for given calories."""
    try:
        macros = calculate_macros(
            calories=request.calories,
            protein_per_kg=request.protein_per_kg,
            weight_kg=request.weight_kg,
            goal=request.goal,
        )
        return macros
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))