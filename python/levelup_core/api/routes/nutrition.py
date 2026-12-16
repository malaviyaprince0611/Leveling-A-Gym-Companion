import logging

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Literal, Optional

from levelup_core.services.nutrition import (
    get_daily_calorie_goal,
    get_protein_goal,
    get_calorie_block_reason,
    calculate_macros,
)
from levelup_core.models.user import UserProfile, UserState

router = APIRouter()
logger = logging.getLogger(__name__)


class CalorieGoalRequest(BaseModel):
    profile: Optional[UserProfile] = None
    state: UserState = Field(default_factory=UserState)
    mode: Literal["maintenance", "surplus", "deficit", "gain", "loss"] = "maintenance"


class ProteinGoalRequest(BaseModel):
    profile: Optional[UserProfile] = None
    state: UserState = Field(default_factory=UserState)


class MacrosRequest(BaseModel):
    calories: float = Field(gt=0, le=10000)
    weight_kg: float = Field(ge=30, le=350)
    protein_per_kg: Optional[float] = Field(default=None, ge=0.8, le=2.5)
    goal: Literal["maintenance", "muscle_gain", "fat_loss"] = "maintenance"


@router.post("/calorie-goal")
async def get_calorie_goal(request: CalorieGoalRequest):
    """Get daily calorie goal for the user."""
    try:
        goal = get_daily_calorie_goal(request.profile, request.mode)
        return {
            "calorie_goal": goal,
            "block_reason": get_calorie_block_reason(request.profile, request.mode),
            "mode": request.mode,
        }
    except Exception:
        logger.exception("Calorie goal calculation failed")
        raise HTTPException(status_code=500, detail="Calorie goal could not be calculated.") from None


@router.post("/protein-goal")
async def get_protein_goal_endpoint(request: ProteinGoalRequest):
    """Get daily protein goal for the user."""
    try:
        goal = get_protein_goal(request.profile)
        return {"protein_goal": goal}
    except Exception:
        logger.exception("Protein goal calculation failed")
        raise HTTPException(status_code=500, detail="Protein goal could not be calculated.") from None


@router.post("/block-reason")
async def get_block_reason(request: CalorieGoalRequest):
    """Get reason for calorie block."""
    try:
        reason = get_calorie_block_reason(request.profile, request.mode)
        return {"reason": reason}
    except Exception:
        logger.exception("Nutrition block reason calculation failed")
        raise HTTPException(status_code=500, detail="Nutrition guidance could not be calculated.") from None


@router.post("/macros")
async def calculate_macros_endpoint(request: MacrosRequest):
    """Calculate macro breakdown for given calories."""
    try:
        goal = {"muscle_gain": "Build Muscle", "fat_loss": "Lose Weight", "maintenance": "Maintain"}[request.goal]
        profile = UserProfile(age=30, weight=request.weight_kg, goal=goal)
        multiplier = {"muscle_gain": 1.6, "fat_loss": 1.8, "maintenance": 1.4}[request.goal]
        protein_per_kg = request.protein_per_kg if request.protein_per_kg is not None else multiplier
        macros = calculate_macros(profile, round(request.calories), request.weight_kg * protein_per_kg)
        return macros
    except Exception:
        logger.exception("Macro calculation failed")
        raise HTTPException(status_code=500, detail="Macro targets could not be calculated.") from None
