from dataclasses import dataclass, field
from typing import Optional, List, Dict, Any
from datetime import datetime


@dataclass
class UserProfile:
    """User profile matching the JS UserProfile type."""
    age: Optional[int] = None
    gender: Optional[str] = None
    goal: Optional[str] = None
    activityLevel: Optional[str] = None
    trainingMode: Optional[str] = None
    dietType: Optional[str] = None
    bodyType: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    gymFrequency: Optional[int] = None
    proteinGoal: Optional[float] = None
    carbsGoal: Optional[int] = None
    sleepHours: Optional[float] = None
    waterIntake: Optional[float] = None
    supplements: List[str] = field(default_factory=list)
    medicalConditions: List[str] = field(default_factory=list)
    injuries: List[str] = field(default_factory=list)
    email: Optional[str] = None
    name: Optional[str] = None


@dataclass
class ChatMessage:
    role: str  # "user" | "assistant" | "system"
    content: str


@dataclass
class UserState:
    """Aggregated user state for coach context."""
    completedGoodHabits: int = 0
    totalGoodHabits: int = 0
    badHabitSlipsToday: int = 0
    totalBadHabits: int = 0
    streak: int = 0
    todayXP: int = 0
    totalXP: int = 0
    recentWorkouts: int = 0
    targetWorkoutDays: int = 0
    latestWorkout: Optional[Dict[str, Any]] = None
    proteinToday: float = 0
    proteinTarget: float = 0
    creatineToday: float = 0
    carbsToday: float = 0
    carbsTarget: float = 0
    caloriesToday: float = 0
    fatToday: float = 0
    mealsToday: int = 0
    consistencyScore: int = 0
    timeOfDay: str = "morning"
    dayOfWeek: str = "Monday"
    weeklyVolume: float = 0
    weeklyWorkoutSessions: int = 0
    weightChange: Optional[Dict[str, Any]] = None
    deviceActivity: str = ""
    deviceSleepHours: Optional[float] = None
