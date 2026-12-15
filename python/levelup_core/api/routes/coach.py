from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

from levelup_core.services.coach import (
    get_ai_response,
    validate_coach_response,
    build_user_state,
    build_comprehensive_analysis,
    generate_personalized_plan,
)
from levelup_core.models.user import UserProfile, ChatMessage, UserState

router = APIRouter()


class CoachRequest(BaseModel):
    user_profile: UserProfile
    user_state: Optional[UserState] = None
    message: str
    chat_history: List[ChatMessage] = Field(default_factory=list)
    persona_id: Optional[str] = None


class CoachResponse(BaseModel):
    response: str
    reasoning: str
    action: Optional[str] = None
    payload: Optional[Dict[str, Any]] = None
    confidence: float = 1.0


class AnalysisRequest(BaseModel):
    user_profile: UserProfile
    user_state: UserState


class PlanRequest(BaseModel):
    user_profile: UserProfile
    user_state: UserState


@router.post("/chat", response_model=CoachResponse)
async def chat_with_coach(request: CoachRequest):
    """Get a coach response for the user's message."""
    try:
        response = await get_ai_response(
            user_profile=request.user_profile,
            user_state=request.user_state,
            message=request.message,
            chat_history=request.chat_history,
            persona_id=request.persona_id,
        )
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze", response_model=Dict[str, Any])
async def analyze_user(request: AnalysisRequest):
    """Build comprehensive analysis for the user."""
    try:
        analysis = build_comprehensive_analysis(request.user_profile, request.user_state)
        return analysis
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/plan", response_model=Dict[str, Any])
async def generate_plan(request: PlanRequest):
    """Generate a personalized workout plan."""
    try:
        plan = generate_personalized_plan(request.user_profile, request.user_state)
        return plan
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/validate", response_model=Dict[str, Any])
async def validate_response(response_data: Dict[str, Any]):
    """Validate a coach response."""
    try:
        is_valid, errors = validate_coach_response(response_data)
        return {"valid": is_valid, "errors": errors}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))