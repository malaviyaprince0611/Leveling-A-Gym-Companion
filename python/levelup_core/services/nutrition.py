"""Nutrition calculations - Python equivalent of calorieGoals.ts logic."""

from typing import Optional
from levelup_core.models.user import UserProfile


def get_daily_calorie_goal(profile: Optional[UserProfile]) -> Optional[int]:
    """Calculate daily calorie goal based on profile."""
    if not profile or not profile.height or not profile.weight or not profile.age or not profile.gender:
        return None

    # Mifflin-St Jeor equation
    if profile.gender.lower() == "male":
        bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + 5
    else:
        bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age - 161

    # Activity multiplier
    activity_multipliers = {
        "Sedentary": 1.2,
        "Beginner": 1.375,
        "Intermediate": 1.55,
        "Advanced": 1.725,
        "Athlete": 1.9,
    }
    multiplier = activity_multipliers.get(profile.activityLevel, 1.375)

    tdee = bmr * multiplier

    # Goal adjustment
    goal_adjustments = {
        "Lose Weight": -500,
        "Lose Fat": -500,
        "Build Muscle": 300,
        "Gain Weight": 300,
        "Maintain": 0,
        "Recomposition": -100,
        "General Fitness": 0,
    }
    adjustment = goal_adjustments.get(profile.goal, 0)

    return round(tdee + adjustment)


def get_protein_goal(profile: Optional[UserProfile]) -> Optional[float]:
    """Calculate protein goal in grams."""
    if not profile or not profile.weight:
        return None

    # 1.6-2.2g per kg for muscle building, 1.2-1.6 for maintenance
    if profile.goal in ["Build Muscle", "Gain Weight"]:
        return round(profile.weight * 2.0, 1)
    elif profile.goal in ["Lose Weight", "Lose Fat", "Recomposition"]:
        return round(profile.weight * 2.2, 1)
    else:
        return round(profile.weight * 1.6, 1)


def get_calorie_block_reason(profile: Optional[UserProfile]) -> Optional[str]:
    """Return reason why calorie goal can't be calculated."""
    if not profile:
        return "Complete your profile to get a calorie estimate."
    if not profile.height or profile.height < 120 or profile.height > 230:
        return "Enter a valid height (120-230 cm) to get a calorie estimate."
    if not profile.weight or profile.weight < 30 or profile.weight > 350:
        return "Enter a valid weight (30-350 kg) to get a calorie estimate."
    if not profile.age:
        return "Enter your age to get a calorie estimate."
    if not profile.gender:
        return "Select a gender to get a calorie estimate."
    return None


def calculate_macros(profile: Optional[UserProfile], calorie_goal: Optional[int]) -> dict:
    """Calculate macro targets from calorie goal."""
    if not calorie_goal or not profile:
        return {"protein": 0, "carbs": 0, "fat": 0}

    protein_g = get_protein_goal(profile) or 0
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