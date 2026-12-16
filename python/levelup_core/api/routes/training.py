from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional
from levelup_core.models.user import UserProfile
from levelup_core.services.training import get_training_days, get_training_mode, get_schedule_day_label

router = APIRouter()

class TrainingDaysRequest(BaseModel):
    profile: Optional[UserProfile] = None
    frequency: Optional[int] = Field(default=None, ge=0, le=7)

class TrainingModeRequest(BaseModel):
    profile: Optional[UserProfile] = None

@router.post("/days")
async def calculate_training_days(request: TrainingDaysRequest):
    days = get_training_days(request.profile, request.frequency)
    return {"days": days, "count": len(days)}

@router.post("/mode")
async def calculate_training_mode(request: TrainingModeRequest):
    mode = get_training_mode(request.profile)
    return {"mode": mode}

@router.get("/label")
async def get_day_label(day_index: int, mode: str = "full_body", week: int = 0):
    label = get_schedule_day_label(day_index, mode, week)
    return {"label": label}
