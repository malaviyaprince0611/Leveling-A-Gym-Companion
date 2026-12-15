"""Offline coach logic - Python equivalent of aiPlanEngine.ts core business logic."""

from typing import Optional, List, Dict, Any
from datetime import datetime
from dataclasses import dataclass

from levelup_core.models.user import UserProfile, UserState, ChatMessage
from levelup_core.services.nutrition import get_daily_calorie_goal, get_protein_goal, calculate_macros
from levelup_core.services.training import get_training_days, get_training_mode, get_weekday_name
from levelup_core.services.exercise_db import get_exercise_by_name, get_all_exercises


# Safety disclaimer constant
SAFETY_DISCLAIMER = (
    "I'm an AI fitness companion, not a licensed professional. "
    "My responses are general information based on your logged data. "
    "Consult a qualified healthcare provider, registered dietitian, or certified trainer before making "
    "significant changes to your exercise, nutrition, or supplement routine."
)


@dataclass
class CoachContext:
    """Context for generating coach responses."""
    profile: Optional[UserProfile]
    state: UserState
    persona: str
    conversation: List[ChatMessage]
    activity_context: str = ""


PERSONAS = {
    "coach": "You are an encouraging, evidence-based fitness coach. Be concise, practical, and supportive.",
    "nutritionist": "You are a nutrition-focused coach. Prioritize food quality, macros, and sustainable habits.",
    "motivator": "You are a hype coach. Energy, consistency, and celebration. Short, punchy, encouraging.",
    "recovery": "You are a recovery specialist. Emphasize sleep, mobility, deloads, and listening to the body.",
    "educator": "You are a teacher. Explain the 'why' behind recommendations. Clear, structured, referenced.",
}


def get_persona_prompt(persona_id: str) -> str:
    return PERSONAS.get(persona_id, PERSONAS["coach"])


def build_user_state(profile: Optional[UserProfile],
                     habits: List[Dict],
                     supplements: List[Dict],
                     workouts: List[Dict],
                     foods: List[Dict],
                     body_stats: List[Dict],
                     wearable: Optional[Dict],
                     xp_state: Dict) -> UserState:
    """Build UserState from raw data (mirrors JS getUserState)."""
    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    hour = now.hour

    good_habits = [h for h in habits if not h.get("isBad") and h.get("tab") == "Good"]
    bad_habits = [h for h in habits if h.get("isBad") and h.get("tab") == "Bad"]
    completed_good = sum(1 for h in good_habits if today in h.get("completionHistory", []))

    bad_slips = 0
    try:
        reward_state = xp_state.get("daily_habit_rewards")
        if reward_state and reward_state.get("date") == today and isinstance(reward_state.get("bad"), list):
            bad_slips = len(reward_state["bad"])
    except Exception:
        pass

    max_streak = max((h.get("streak", 0) for h in good_habits), default=0)

    # Weekly workout logs
    week_ago = datetime.fromtimestamp(now.timestamp() - 7 * 86400000)
    recent_logs = [w for w in workouts if week_ago <= datetime.fromisoformat(w["date"].replace("Z", "+00:00")) <= now]

    weekly_volume = 0
    for log in recent_logs:
        for ex in log.get("exercises", []):
            for s in ex.get("sets", []):
                weekly_volume += (s.get("weight", 0) or 0) * (s.get("reps", 0) or 0)

    latest_log = sorted(recent_logs, key=lambda x: x["date"], reverse=True)[0] if recent_logs else None

    # Nutrition today
    eaten_today = [f for f in foods if f.get("date") == today and f.get("checked")]
    food_protein = sum(f.get("protein", 0) or 0 for f in eaten_today)
    food_carbs = sum(f.get("carbs", 0) or 0 for f in eaten_today)
    food_calories = sum(f.get("calories", 0) or 0 for f in eaten_today)
    food_fat = sum(f.get("fat", 0) or 0 for f in eaten_today)

    supplement_protein = sum(s.get("proteinGrams", 0) or 0 for s in supplements
                            if s.get("category") == "protein" and s.get("taken"))
    creatine_today = sum(s.get("creatineGrams", 0) or 0 for s in supplements
                        if s.get("category") == "creatine" and s.get("taken"))

    consistency = round((completed_good / len(good_habits)) * 100) if good_habits else 0

    time_of_day = ("morning" if hour < 12 else "afternoon" if hour < 17 else
                   "evening" if hour < 21 else "night")
    day_of_week = get_weekday_name(now.weekday())

    # Body stats
    valid_first = next((b for b in body_stats if 30 <= b.get("weight", 0) <= 350), None)
    valid_latest = next((b for b in reversed(body_stats) if 30 <= b.get("weight", 0) <= 350), None)
    weight_change = None
    if valid_first and valid_latest and len(body_stats) > 1 and valid_first != valid_latest:
        weight_change = {
            "initial": valid_first["weight"],
            "current": valid_latest["weight"],
            "delta": valid_latest["weight"] - valid_first["weight"],
            "initialDate": valid_first["date"],
            "currentDate": valid_latest["date"],
        }

    device_activity = "No wearable summary synced today."
    device_sleep = None
    if wearable:
        device_activity = (
            f"Steps: {wearable.get('steps', 'not synced')}; "
            f"exercise minutes: {wearable.get('activeMinutes', 'not synced')}; "
            f"device-reported active calories: {wearable.get('activeCaloriesKcal', 'not synced')} kcal; "
            f"workouts: {wearable.get('workoutSessions', 'not synced')}; "
            f"last night's sleep: {wearable.get('sleepHours', 'not synced')} h "
            f"({wearable.get('source', 'unknown')}, synced {wearable.get('updatedAt', 'unknown')})."
        )
        device_sleep = wearable.get("sleepHours")

    return UserState(
        completedGoodHabits=completed_good,
        totalGoodHabits=len(good_habits),
        badHabitSlipsToday=bad_slips,
        totalBadHabits=len(bad_habits),
        streak=max_streak,
        todayXP=xp_state.get("dailyXPGained", 0),
        totalXP=xp_state.get("totalXP", 0),
        recentWorkouts=len(recent_logs),
        targetWorkoutDays=len(get_training_days(profile)),
        latestWorkout={
            "name": ", ".join(ex["name"] for ex in latest_log.get("exercises", []) if ex.get("completed") or ex.get("sets"))[:3],
            "date": latest_log["date"],
            "exerciseCount": len([ex for ex in latest_log.get("exercises", []) if ex.get("completed") or ex.get("sets")]),
        } if latest_log else None,
        proteinToday=food_protein + supplement_protein,
        proteinTarget=get_protein_goal(profile) or 0,
        creatineToday=creatine_today,
        carbsToday=food_carbs,
        carbsTarget=profile.carbsGoal if profile and profile.carbsGoal and 50 <= profile.carbsGoal <= 700 else 250,
        caloriesToday=food_calories,
        fatToday=food_fat,
        mealsToday=len(set(f.get("meal", "Unassigned meal") for f in eaten_today)),
        consistencyScore=consistency,
        timeOfDay=time_of_day,
        dayOfWeek=day_of_week,
        weeklyVolume=weekly_volume,
        weeklyWorkoutSessions=len(recent_logs),
        weightChange=weight_change,
        deviceActivity=device_activity,
        deviceSleepHours=device_sleep,
    )


def build_comprehensive_analysis(profile: Optional[UserProfile],
                                  state: UserState,
                                  plan: Optional[Dict],
                                  activity_context: str = "") -> str:
    """Build the coach's context string (mirrors JS buildComprehensiveAnalysis)."""
    valid_height = profile.height if profile and profile.height and 120 <= profile.height <= 230 else None
    valid_weight = profile.weight if profile and profile.weight and 30 <= profile.weight <= 350 else None
    bmi = round(valid_weight / ((valid_height / 100) ** 2), 1) if valid_height and valid_weight else None

    profile_summary = (
        f"{profile.age} years · {profile.gender or 'gender not set'} · "
        f"{profile.goal or 'goal not set'} · {profile.activityLevel} · {profile.dietType}"
        f"{f' · self-selected body type: {profile.bodyType}' if profile and profile.bodyType else ''}"
    ) if profile else "No completed profile is saved yet."

    body_summary = " · ".join([
        f"Height: {f'{valid_height} cm' if valid_height else 'not set or outside the accepted range'}",
        f"Weight: {f'{valid_weight} kg' if valid_weight else 'not set or outside the accepted range'}",
        f"BMI: {bmi} (screening estimate only)" if bmi else "BMI: unavailable until height and weight are valid",
    ])

    weight_trend = (
        f"Recorded weight trend: {state.weightChange['initial']} kg on {state.weightChange['initialDate']} "
        f"→ {state.weightChange['current']} kg on {state.weightChange['currentDate']} "
        f"({state.weightChange['delta']:+.1f} kg). This compares dated entries; single-day fluctuations are normal."
    ) if state.weightChange else "No valid two-point weight history is available yet."

    height_trend = (
        f"Saved height: {valid_height} cm; for adults this is a profile measurement, not a daily progress target."
    ) if valid_height else "Height is not saved; body-mass estimates will not be guessed."

    latest_workout = (
        f"Latest logged session: {state.latestWorkout['name']}, "
        f"{datetime.fromisoformat(state.latestWorkout['date'].replace('Z', '+00:00')).strftime('%B %d, %Y')}, "
        f"{state.latestWorkout['exerciseCount']} exercises."
    ) if state.latestWorkout else "No workout session is logged in the last seven days."

    training_volume = (
        f"{round(state.weeklyVolume):,} kg weighted volume"
        if state.weeklyVolume > 0 else "no weighted volume recorded (bodyweight sets are not included)"
    )

    if plan and plan.get("nutritionAvailable"):
        nutrition_target = (
            f"Tracker goals: {state.proteinTarget} g protein and {state.carbsTarget} g carbs. "
            f"Broad calorie estimate: {plan['dailyCalories']} kcal; estimated fat target: {plan['fatTarget']} g. "
            f"Logged intake so far: {round(state.caloriesToday)} kcal "
            f"({max(0, plan['dailyCalories'] - state.caloriesToday)} kcal to estimate"
            f"{'; ' + str(round(state.caloriesToday - plan['dailyCalories'])) + ' kcal over' if state.caloriesToday > plan['dailyCalories'] else ''})."
        )
    elif plan:
        nutrition_target = "No calorie or macro estimate is shown because adult height and weight are not both saved."
    else:
        nutrition_target = "Nutrition targets are unavailable until a profile is complete."

    sleep_water = " · ".join(filter(None, [
        f"Profile sleep entry: {profile.sleepHours} h" if profile and profile.sleepHours and not state.deviceSleepHours else None,
        f"Profile water entry: {profile.waterIntake} L/day" if profile and profile.waterIntake else "Water: not recorded",
    ])) or "No recovery values saved."

    return "\n".join(filter(None, [
        "=== USER PROFILE ===",
        profile_summary,
        "",
        "=== BODY METRICS ===",
        body_summary,
        "",
        "=== WEIGHT TREND ===",
        weight_trend,
        "",
        "=== HEIGHT ===",
        height_trend,
        "",
        "=== LATEST WORKOUT ===",
        latest_workout,
        "",
        "=== WEEKLY TRAINING VOLUME ===",
        training_volume,
        "",
        "=== NUTRITION TARGETS & INTAKE ===",
        nutrition_target,
        "",
        "=== RECOVERY ===",
        sleep_water,
        "",
        "=== ACTIVITY CONTEXT ===",
        activity_context or state.deviceActivity,
        "",
        "=== SAFETY ===",
        SAFETY_DISCLAIMER,
    ]))


def generate_personalized_plan(profile: Optional[UserProfile],
                                state: UserState) -> Dict[str, Any]:
    """Generate a structured plan (mirrors JS generatePersonalizedPlan)."""
    if not profile:
        return {"nutritionAvailable": False}

    calorie_goal = get_daily_calorie_goal(profile)
    macros = calculate_macros(profile, calorie_goal)

    training_days = get_training_days(profile)
    mode = get_training_mode(profile)

    workout_plan = []
    for i, day_idx in enumerate(training_days):
        day_name = get_weekday_name(day_idx)
        # Simple focus assignment based on mode
        if mode == "full_body":
            focus = "Full Body"
        elif mode == "upper_lower":
            focus = "Upper" if i % 2 == 0 else "Lower"
        elif mode == "push_pull_legs":
            focus = ["Push", "Pull", "Legs"][i % 3]
        else:
            focus = "Full Body"

        workout_plan.append({
            "day": day_name,
            "focus": focus,
            "exercises": [],  # Filled by JS from templates
        })

    return {
        "summary": f"{mode.replace('_', ' ').title()} · {len(training_days)} days/week",
        "nutritionAvailable": calorie_goal is not None,
        "dailyCalories": calorie_goal or 0,
        "proteinTarget": macros["protein"],
        "carbTarget": macros["carbs"],
        "fatTarget": macros["fat"],
        "workoutDays": len(training_days),
        "workoutPlan": workout_plan,
        "nutritionTips": [
            f"Target {macros['protein']}g protein daily",
            "Prioritize whole foods",
            "Stay hydrated",
        ],
        "habitSuggestions": [
            "Log workouts consistently",
            "Track protein at each meal",
            "Sleep 7-9 hours",
        ],
        "weeklyMilestones": [
            f"Complete {len(training_days)} workouts",
            f"Hit protein target {len(training_days)} days",
        ],
    }


def get_ai_response(message: str,
                     profile: Optional[UserProfile],
                     persona_id: str = "coach",
                     conversation: List[ChatMessage] = None,
                     activity_context: str = "",
                     # Raw data passed from JS (localStorage)
                     habits: List[Dict] = None,
                     supplements: List[Dict] = None,
                     workouts: List[Dict] = None,
                     foods: List[Dict] = None,
                     body_stats: List[Dict] = None,
                     wearable: Dict = None,
                     xp_state: Dict = None) -> str:
    """
    Main entry point for coach responses.
    Python handles ALL business logic; JS only passes raw data and renders.
    """
    if conversation is None:
        conversation = []
    if habits is None:
        habits = []
    if supplements is None:
        supplements = []
    if workouts is None:
        workouts = []
    if foods is None:
        foods = []
    if body_stats is None:
        body_stats = []
    if xp_state is None:
        xp_state = {}

    # Build state from raw data
    state = build_user_state(profile, habits, supplements, workouts, foods, body_stats, wearable, xp_state)

    # Generate plan
    plan = generate_personalized_plan(profile, state)

    # Build context
    context = build_comprehensive_analysis(profile, state, plan, activity_context)

    # Get persona
    persona_prompt = get_persona_prompt(persona_id)

    # For offline mode: return structured response with context
    # Online mode would call an LLM with this context
    return {
        "context": context,
        "plan": plan,
        "persona": persona_prompt,
        "user_message": message,
        "conversation_history": [{"role": c.role, "content": c.content} for c in conversation],
    }


def validate_coach_response(response: str, profile: Optional[UserProfile]) -> Dict[str, Any]:
    """Validate coach response for safety (mirrors JS validation)."""
    issues = []

    # Check for medical advice
    medical_keywords = ["prescribe", "diagnose", "treatment", "medication", "medical advice"]
    if any(kw in response.lower() for kw in medical_keywords):
        issues.append("Response may contain medical advice")

    # Check for dangerous exercise advice
    dangerous_patterns = ["hold your breath", "push through pain", "ignore pain"]
    if any(p in response.lower() for p in dangerous_patterns):
        issues.append("Response may contain unsafe exercise advice")

    # Check for extreme nutrition advice
    extreme_patterns = ["starve", "zero carb", "zero fat", "water fast", "dry fast"]
    if any(p in response.lower() for p in extreme_patterns):
        issues.append("Response may contain extreme nutrition advice")

    return {
        "valid": len(issues) == 0,
        "issues": issues,
        "disclaimer_included": SAFETY_DISCLAIMER in response,
    }