from fastapi import APIRouter
from typing import List, Optional
from levelup_core.models.user import UserProfile
from levelup_core.services.training import get_training_days, get_training_mode, get_schedule_day_label

router = APIRouter()

@router.post("/days")
async def calculate_training_days(profile: Optional[UserProfile] = None, frequency: Optional[int] = None):
    days = get_training_days(profile, frequency)
    return {"days": days, "count": len(days)}

@router.post("/mode")
async def calculate_training_mode(profile: Optional[UserProfile] = None):
    mode = get_training_mode(profile)
    return {"mode": mode}

@router.get("/label")
async def get_day_label(day_index: int, mode: str = "full_body", week: int = 0):
    label = get_schedule_day_label(day_index, mode, week)
    return {"label": label}
