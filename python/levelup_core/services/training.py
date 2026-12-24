"""Training schedule logic - Python equivalent of trainingSchedule.ts."""

from typing import List, Optional
from levelup_core.models.user import UserProfile


WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]


def get_weekday_name(index: int) -> str:
    """Get weekday name from 0-6 index."""
    return WEEKDAYS[index % 7]


def get_training_days(profile: Optional[UserProfile] = None, frequency: Optional[int] = None) -> List[int]:
    """Get training days as indices 0-6 based on frequency."""
    freq = frequency if frequency is not None else (profile.gymFrequency if profile and profile.gymFrequency is not None else
                         3 if profile and profile.activityLevel == "Beginner" else
                         5 if profile and profile.activityLevel == "Advanced" else 4)

    if freq <= 0:
        return []
    freq = min(freq, 7)
    if freq == 7:
        return list(range(7))

    # Evenly distribute days across the week
    days = []
    step = 7 / freq
    for i in range(freq):
        day = round(i * step) % 7
        if day not in days:
            days.append(day)
    return sorted(days)


def get_training_mode(profile: Optional[UserProfile] = None) -> str:
    """Determine training mode from profile."""
    if not profile:
        return "full_body"
    frequency = len(get_training_days(profile))
    if profile.goal in ["Build Muscle", "Gain Weight"]:
        return "upper_lower" if frequency >= 4 else "full_body"
    if profile.goal in ["Lose Weight", "Lose Fat"]:
        return "full_body"
    if profile.goal == "Recomposition":
        return "push_pull_legs" if frequency >= 5 else "upper_lower"
    return "full_body"


def get_schedule_day_label(day_index: int, mode: str, week: int = 0) -> str:
    """Get human-readable label for a schedule day."""
    weekday = get_weekday_name(day_index)
    if mode == "full_body":
        return f"{weekday} (Full Body)"
    elif mode == "upper_lower":
        return f"{weekday} ({'Upper' if week % 2 == 0 else 'Lower'})"
    elif mode == "push_pull_legs":
        parts = ["Push", "Pull", "Legs"]
        return f"{weekday} ({parts[week % 3]})"
    return weekday
