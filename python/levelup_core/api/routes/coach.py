import logging

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from levelup_core.services.coach import (
    get_ai_response,
    validate_coach_response,
    build_comprehensive_analysis,
    generate_personalized_plan,
)
from levelup_core.models.user import UserProfile, ChatMessage, UserState

router = APIRouter()
logger = logging.getLogger(__name__)


class CoachRequest(BaseModel):
    user_profile: Optional[UserProfile] = None
    user_state: Optional[UserState] = None
    message: str = Field(min_length=1, max_length=2000)
    chat_history: List[ChatMessage] = Field(default_factory=list, max_length=20)
    persona_id: Optional[str] = None
    activity_context: str = Field(default="", max_length=2000)
    habits: List[Dict[str, Any]] = Field(default_factory=list, max_length=250)
    supplements: List[Dict[str, Any]] = Field(default_factory=list, max_length=250)
    workouts: List[Dict[str, Any]] = Field(default_factory=list, max_length=250)
    foods: List[Dict[str, Any]] = Field(default_factory=list, max_length=500)
    body_stats: List[Dict[str, Any]] = Field(default_factory=list, max_length=250)
    wearable: Optional[Dict[str, Any]] = None
    xp_state: Dict[str, Any] = Field(default_factory=dict)


class CoachResponse(BaseModel):
    response: str
    reasoning: str
    action: Optional[str] = None
    payload: Optional[Dict[str, Any]] = None
    confidence: float = 1.0


class AnalysisRequest(BaseModel):
    user_profile: Optional[UserProfile] = None
    user_state: UserState = Field(default_factory=UserState)


class PlanRequest(BaseModel):
    user_profile: Optional[UserProfile] = None
    user_state: UserState = Field(default_factory=UserState)


class ValidationRequest(BaseModel):
    response: str = Field(min_length=1, max_length=12000)
    user_profile: Optional[UserProfile] = None


@router.post("/chat", response_model=CoachResponse)
async def chat_with_coach(request: CoachRequest):
    """Get a local offline coach response for the user's message."""
    try:
        result = get_ai_response(
            profile=request.user_profile,
            state=request.user_state,
            message=request.message,
            persona_id=request.persona_id or "coach",
            conversation=request.chat_history,
            activity_context=request.activity_context,
            habits=request.habits,
            supplements=request.supplements,
            workouts=request.workouts,
            foods=request.foods,
            body_stats=request.body_stats,
            wearable=request.wearable,
            xp_state=request.xp_state,
        )
        return result
    except Exception:
        logger.exception("Coach chat request failed")
        raise HTTPException(status_code=500, detail="Coach request failed. Please try again.") from None


@router.post("/analyze", response_model=Dict[str, Any])
async def analyze_user(request: AnalysisRequest):
    """Build comprehensive analysis for the user."""
    try:
        plan = generate_personalized_plan(request.user_profile, request.user_state)
        analysis = build_comprehensive_analysis(request.user_profile, request.user_state, plan)
        return {"analysis": analysis, "plan": plan}
    except Exception:
        logger.exception("Coach analysis request failed")
        raise HTTPException(status_code=500, detail="Analysis request failed. Please try again.") from None


@router.post("/plan", response_model=Dict[str, Any])
async def generate_plan(request: PlanRequest):
    """Generate a personalized workout plan."""
    try:
        plan = generate_personalized_plan(request.user_profile, request.user_state)
        return plan
    except Exception:
        logger.exception("Coach plan request failed")
        raise HTTPException(status_code=500, detail="Plan request failed. Please try again.") from None


@router.post("/validate", response_model=Dict[str, Any])
async def validate_response(request: ValidationRequest):
    """Validate a coach response."""
    try:
        return validate_coach_response(request.response, request.user_profile)
    except Exception:
        logger.exception("Coach response validation failed")
        raise HTTPException(status_code=500, detail="Response validation failed. Please try again.") from None
