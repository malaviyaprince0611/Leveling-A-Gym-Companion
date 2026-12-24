"""Tests for pure-local 3-layer coach memory/RAG and pre-owned gym trainer answers."""

from __future__ import annotations

import pytest

from levelup_core.models.user import UserProfile, UserState
from levelup_core.services.coach import get_ai_response
from levelup_core.services.coach_memory import build_coach_memory_context


def _adult_veg_profile() -> UserProfile:
    return UserProfile(
        name="Aarav",
        age=24,
        goal="Build Muscle",
        activityLevel="Beginner",
        dietType="veg",
        trainingMode="gym",
        gymFrequency=3,
    )


def test_memory_context_includes_pinned_facts_and_snapshot():
    state = UserState(
        weeklyWorkoutSessions=2,
        targetWorkoutDays=3,
        weeklyVolume=1400,
        proteinToday=45,
        proteinTarget=110,
        creatineToday=5,
        deviceSleepHours=6.5,
    )
    memory = build_coach_memory_context(
        message="What vegetarian high protein food should I eat after squats?",
        profile=_adult_veg_profile(),
        state=state,
    )
    text = memory["context_text"]
    assert "Aarav" in text
    assert "Diet: veg" in text
    assert "45g / 110g (65g remaining)" in text
    assert "Creatine today (separate, NOT protein): 5g" in text
    assert "Device sleep estimate: 6.5h" in text
    assert memory["is_minor"] is False


def test_memory_context_hides_targets_for_minors():
    teen = UserProfile(name="Riya", age=16, dietType="vegan", trainingMode="home", gymFrequency=3)
    state = UserState(proteinToday=30, proteinTarget=100, caloriesToday=1200)
    memory = build_coach_memory_context(
        message="How many calories should I eat?",
        profile=teen,
        state=state,
    )
    assert memory["is_minor"] is True
    assert "Nutrition targets hidden for users under 18." in memory["context_text"]
    assert "100g" not in memory["context_text"]


@pytest.mark.parametrize(
    ("message", "expected"),
    [
        ("How should I warm up before lifting?", "5–8 minutes"),
        ("How long should I rest between sets?", "60–90 seconds"),
        ("I hit a plateau, how do I apply progressive overload?", "top of the range"),
        ("My legs are really sore, is DOMS normal?", "1–3 days"),
        ("How much water should I drink for hydration?", "Drink to thirst"),
        ("I missed a workout because I was busy, what now?", "don’t try to punish"),
        ("How do I do sustainable fat loss?", "modest calorie deficit"),
        ("How do I build muscle faster?", "twice a week"),
        ("What rep range should a beginner use?", "2–3 sets of 8–12"),
        ("Which workout split is best for 4 days?", "Upper / Lower"),
        ("What should I eat before workout?", "easy-to-digest carb"),
        ("What are the biggest beginner mistakes?", "too heavy too soon"),
        ("When should I take a deload week?", "cut sets roughly in half"),
        ("How do I perform a bench press?", "mid-chest"),
        ("How to do a deadlift safely?", "hip-width apart"),
        ("How do I do a plank?", "straight line from head to heels"),
    ],
)
def test_pre_owned_local_trainer_answers(message: str, expected: str):
    result = get_ai_response(message=message, profile=_adult_veg_profile())
    assert expected.lower() in result["response"].lower()


def test_fat_loss_question_blocks_deficits_for_teens():
    teen = UserProfile(name="Riya", age=16, dietType="veg", trainingMode="home", gymFrequency=3)
    result = get_ai_response(message="How do I do fat loss quickly?", profile=teen)
    assert "under 18" in result["response"].lower()
    assert "deficit" in result["response"].lower()
    assert "won’t recommend" in result["response"].lower()
