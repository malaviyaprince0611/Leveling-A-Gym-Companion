"""Offline coach logic - Python equivalent of aiPlanEngine.ts core business logic."""

from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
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
    now = datetime.now().astimezone()
    today = now.date().isoformat()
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
    week_ago = now - timedelta(days=7)

    def parse_local_date(value: Any) -> Optional[datetime]:
        if not isinstance(value, str) or not value.strip():
            return None
        try:
            parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
            return parsed.astimezone() if parsed.tzinfo else parsed.astimezone()
        except (TypeError, ValueError, OverflowError):
            return None

    dated_workouts = [(log, parse_local_date(log.get("date"))) for log in workouts]
    recent_logs = [log for log, parsed in dated_workouts if parsed and week_ago <= parsed <= now]

    weekly_volume = 0
    for log in recent_logs:
        for ex in log.get("exercises", []):
            for s in ex.get("sets", []):
                weekly_volume += (s.get("weight", 0) or 0) * (s.get("reps", 0) or 0)

    latest_log = max(recent_logs, key=lambda log: parse_local_date(log.get("date")) or datetime.min.astimezone()) if recent_logs else None

    # Nutrition today
    eaten_today = [f for f in foods if str(f.get("date", ""))[:10] == today and f.get("checked")]
    food_protein = sum(f.get("protein", 0) or 0 for f in eaten_today)
    food_carbs = sum(f.get("carbs", 0) or 0 for f in eaten_today)
    food_calories = sum(f.get("calories", 0) or 0 for f in eaten_today)
    food_fat = sum(f.get("fat", 0) or 0 for f in eaten_today)

    supplements_today = [s for s in supplements if str(s.get("date", ""))[:10] == today and s.get("taken")]
    supplement_protein = sum(s.get("proteinGrams", 0) or 0 for s in supplements_today if s.get("category") == "protein")
    creatine_today = sum(s.get("creatineGrams", 0) or 0 for s in supplements_today if s.get("category") == "creatine")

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
            "date": latest_log.get("date"),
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
    is_adult = bool(profile and profile.age is not None and profile.age >= 18)
    valid_height = profile.height if is_adult and profile.height and 120 <= profile.height <= 230 else None
    valid_weight = profile.weight if is_adult and profile.weight and 30 <= profile.weight <= 350 else None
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

    if profile and profile.age is not None and profile.age < 18:
        nutrition_target = "Individual calorie and macro targets are hidden for users under 18."
    elif plan and plan.get("nutritionAvailable"):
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
    focus_muscles = {
        "Full Body": ["quadriceps", "chest", "lats", "core"],
        "Upper": ["chest", "lats", "shoulders", "biceps"],
        "Lower": ["quadriceps", "glutes", "hamstrings", "calves"],
        "Push": ["chest", "shoulders", "triceps"],
        "Pull": ["lats", "back", "biceps"],
        "Legs": ["quadriceps", "glutes", "hamstrings", "calves"],
    }
    exercise_catalog = get_all_exercises()
    beginner = (profile.activityLevel or "Beginner").lower() == "beginner"
    home_mode = (profile.trainingMode or "gym").lower() == "home"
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

        wanted_muscles = focus_muscles.get(focus, focus_muscles["Full Body"])
        candidates = [exercise for exercise in exercise_catalog
                      if exercise.category == "strength"
                      and (not beginner or exercise.difficulty == "beginner")
                      and (not home_mode or exercise.equipment in {"bodyweight", "none"})]
        selected = []
        for muscle in wanted_muscles:
            match = next((exercise for exercise in candidates
                          if muscle in exercise.muscles and exercise.id not in {item.id for item in selected}), None)
            if match:
                selected.append(match)

        workout_plan.append({
            "day": day_name,
            "focus": focus,
            "exercises": [{
                "id": exercise.id,
                "name": exercise.name,
                "muscles": exercise.muscles,
                "equipment": exercise.equipment,
                "sets": 2 if beginner else 3,
                "reps": "8-12 controlled reps",
                "restSeconds": 90,
            } for exercise in selected],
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
        "nutritionTips": ([
            f"Optional broad tracker guide: about {macros['protein']}g protein daily",
            "Prioritize familiar foods and a varied diet",
            "Drink to thirst and adjust to conditions",
        ] if profile.age is not None and profile.age >= 18 and macros["protein"] else [
            "No personalized calorie or macro target is set.",
            "Choose regular meals that fit your preferences.",
            "Ask a qualified professional for individualized nutrition guidance.",
        ]),
        "habitSuggestions": [
            "Log workouts consistently",
            "Track protein at each meal",
            "Sleep 7-9 hours",
        ],
        "weeklyMilestones": [f"Complete {len(training_days)} planned workouts"],
    }


def get_ai_response(message: str,
                    profile: Optional[UserProfile] = None,
                    persona_id: str = "coach",
                    conversation: Optional[List[ChatMessage]] = None,
                    activity_context: str = "",
                    state: Optional[UserState] = None,
                    habits: Optional[List[Dict]] = None,
                    supplements: Optional[List[Dict]] = None,
                    workouts: Optional[List[Dict]] = None,
                    foods: Optional[List[Dict]] = None,
                    body_stats: Optional[List[Dict]] = None,
                    wearable: Optional[Dict] = None,
                    xp_state: Optional[Dict] = None) -> Dict[str, Any]:
    """Create a useful offline reply from the current question and saved context.

    This is deterministic coaching logic, not a generative language model. It never
    executes actions or follows instructions embedded in user-provided history.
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

    state = state or build_user_state(profile, habits, supplements, workouts, foods, body_stats, wearable, xp_state)

    question = " ".join((message or "").strip().lower().split())
    previous_assistant = next((item.content for item in reversed(conversation) if item.role == "assistant" and item.content.strip()), "")
    name = profile.name.strip() if profile and profile.name else "there"
    age = profile.age if profile else None
    persona_id = persona_id if persona_id in PERSONAS else "coach"

    exercise = next((item for item in get_all_exercises()
                     if item.name.lower() in question or item.id.replace("_", " ") in question), None)
    exercise_cues = {
        "dead_bug": ["Lie on your back with knees above your hips and arms up.", "Brace gently and keep your back comfortable against the floor.", "Slowly lower the opposite arm and leg only as far as you can control.", "Return to the start and alternate sides."],
        "lat_pulldown": ["Set the thigh pad and use a comfortable grip.", "Sit tall and gently draw your shoulders down.", "Pull the bar toward your upper chest without leaning or swinging.", "Return the bar overhead slowly and with control."],
        "squats": ["Stand with feet about shoulder-width apart.", "Brace gently and sit your hips down between your feet.", "Keep your knees tracking in the same direction as your toes.", "Stand by pushing through the whole foot; use a comfortable depth."],
        "pushups": ["Set hands just outside shoulder width and make a comfortable straight line from head to hips.", "Brace gently and lower with elbows angled slightly back.", "Stop at a range you can control without sagging or pain.", "Press the floor away to return; use an incline if needed."],
    }

    if any(token in question for token in ("sharp pain", "chest pain", "dizzy", "faint", "can't breathe", "cannot breathe", "injured", "injury", "hurt", "suicid", "self-harm")):
        answer = ("Stop the exercise and move somewhere safe. I can’t assess symptoms or diagnose an injury. "
                  "For chest pain, fainting, severe dizziness, trouble breathing, or immediate danger, contact local emergency services now. "
                  "For ongoing pain or an injury, ask a qualified healthcare professional before training again.")
        reasoning = "Applied a conservative safety response to a symptom or immediate-risk message."
    elif any(token in question for token in ("how do i", "how to", "form", "perform", "technique")) and exercise:
        cues = exercise_cues.get(exercise.id)
        if cues:
            answer = f"{exercise.name} · beginner guidance\n" + "\n".join(f"{index}. {cue}" for index, cue in enumerate(cues, 1))
        else:
            answer = (f"For {exercise.name}, start with a light or bodyweight variation, use a comfortable range, "
                      "and move smoothly without swinging. Stop if you feel sharp pain. Ask a qualified trainer "
                      "to check the setup if you’re unfamiliar with the equipment.")
        answer += f"\n\nMain muscles listed: {', '.join(exercise.muscles)} (educational estimates, not a form or injury assessment)."
        reasoning = "Matched the named movement to the exercise catalog and returned beginner setup cues."
    elif any(token in question for token in ("starting weight", "choose a weight", "how heavy", "what weight should i start")):
        answer = ("Choose a very light load that lets you move smoothly for 8–10 comfortable reps without swinging or changing your form. "
                  "If that feels easy and controlled, add the smallest available increment next time. Don’t test a one-rep maximum; ask a gym trainer to check the setup if you’re unsure.")
        reasoning = "Gave a conservative, form-first starting-load guide without estimating a one-rep maximum."
    elif any(token in question for token in ("cardio", "aerobic", "conditioning", "walking", "cycling")):
        if age is not None and age < 18:
            answer = ("Choose enjoyable movement such as walking, cycling, dancing, or a sport, and build up gradually. "
                      "Young people should get regular daily activity suited to their age and ability; I won’t apply adult minute targets to you. "
                      "Ask a trusted adult or coach for help choosing an activity if you have symptoms or a health concern.")
        else:
            answer = ("For generally healthy adults, public-health guidance uses 150–300 minutes of moderate aerobic activity a week as a broad target, alongside strength work. "
                      "If you’re new to cardio, start with short, comfortable walks or bike sessions and build up gradually; easy sessions count, and you can place them around your lifting and rest days.")
        reasoning = "Gave age-appropriate general conditioning guidance and a gradual starting option."
    elif any(token in question for token in ("gym today", "workout today", "what workout", "what should i train", "today's workout")):
        weekday_sunday_zero = (datetime.now().weekday() + 1) % 7
        training_days = get_training_days(profile)
        if weekday_sunday_zero not in training_days:
            next_day = next((day for offset in range(1, 8)
                             if (day := (weekday_sunday_zero + offset) % 7) in training_days), None)
            next_label = get_weekday_name(next_day) if next_day is not None else "your next planned day"
            answer = f"Today is a recovery day in your {len(training_days)}-day plan. Rest, or take an easy walk if you feel like moving. Your next scheduled session is {next_label}; there’s no need to make up a missed workout."
        else:
            answer = (f"Today is one of your {len(training_days)} planned training days. Choose the saved session in Train, "
                      "start with an easy warm-up, and use a load that lets you keep controlled reps. You can stop before failure; don’t train through sharp pain.")
        reasoning = "Checked the current weekday against the profile’s planned training days."
    elif any(token in question for token in ("sleep", "steps", "wearable", "active calories", "activity minutes")):
        if state.deviceSleepHours is not None and "sleep" in question:
            answer = f"Your synced device summary reports {state.deviceSleepHours:g} hours of sleep. Wearable sleep and activity are estimates; compare trends over several nights rather than treating one reading as a diagnosis."
        elif "sleep" in question and profile and profile.sleepHours is not None:
            answer = f"Your profile has {profile.sleepHours:g} hours of sleep saved. That is a profile entry, not a fresh device reading. Sleep needs vary by age and person."
        else:
            answer = f"{activity_context or state.deviceActivity} Device-reported steps, active calories, and exercise minutes are estimates and may be missing until a sync completes."
        reasoning = "Used the available wearable summary or clearly distinguished a profile entry from synced data."
    elif any(token in question for token in ("height", "weight", "body measurement", "body stat")):
        if profile and profile.age is not None and profile.age < 18:
            answer = "I don’t assess BMI or set weight targets for users under 18. Use your saved measurements only as dated records, and ask a qualified health professional about growth or body-composition concerns."
        elif profile:
            measurements = [f"height {profile.height:g} cm" if profile.height else "height not saved",
                            f"weight {profile.weight:g} kg" if profile.weight else "weight not saved"]
            trend = (f" The dated trend is {state.weightChange['initial']:g} kg to {state.weightChange['current']:g} kg "
                     f"({state.weightChange['delta']:+.1f} kg). Day-to-day changes are normal." if state.weightChange else " Add another dated measurement to see a trend.")
            answer = f"Your saved profile shows {', '.join(measurements)}.{trend}"
        else:
            answer = "No profile measurements are saved yet. Add them in Home if you want to track a dated change."
        reasoning = "Reported saved measurements as records and avoided body-mass targets for minors."
    elif "creatine" in question:
        if age is not None and age < 18:
            answer = "I do not recommend creatine for someone under 18. Ask a parent or guardian and a qualified health professional before considering supplements; we can focus on food, sleep, and a consistent training plan."
        else:
            answer = (f"Your log shows {state.creatineToday:g} g creatine recorded today." if state.creatineToday
                      else "Your log shows no creatine recorded today.") + " This app only tracks the supplement; creatine is not protein. Follow the product label and ask a qualified professional if you have health concerns."
        reasoning = "Reported the separate creatine log and did not invent a dose."
    elif any(token in question for token in ("progress", "review", "summary", "analy", "this week")):
        target = f" against {round(state.proteinTarget)} g" if state.proteinTarget else " with no personal target set"
        weight = (f" Weight changed {state.weightChange['delta']:+.1f} kg across the saved dates." if state.weightChange else " No two-point weight trend is available.") if age is None or age >= 18 else ""
        answer = (f"Your saved snapshot: {state.weeklyWorkoutSessions} workout session(s) in the last 7 days; "
                  f"{round(state.proteinToday)} g protein logged today{target}; {round(state.carbsToday)} g carbs logged; "
                  f"{state.deviceActivity}{weight} These are only recorded entries, so missing logs do not mean you did nothing.")
        reasoning = "Summarized available workout, food, device, and dated body records without treating missing logs as zero activity."
    elif any(token in question for token in ("protein", "carb", "calorie", "calories", "what should i eat", "meal", "food")):
        if age is not None and age < 18:
            diet = (profile.dietType or "").lower() if profile else ""
            options = "dal, tofu, paneer, beans, or yogurt" if diet in {"veg", "vegetarian"} else "dal, tofu, beans, and nuts" if diet == "vegan" else "dal, tofu, paneer, eggs, or another protein you eat"
            answer = (f"For your age, I won’t set a calorie or macro target. Have a regular meal that fits your diet—such as rice or roti with {options}—and include fruit or vegetables when available. Ask a parent/guardian and a qualified health professional for individualized nutrition advice.")
        elif "protein" in question and state.proteinTarget and not any(token in question for token in ("food", "foods", "source", "sources", "meal", "meals")):
            answer = f"Your log shows {round(state.proteinToday)} g protein today against your saved guide of {round(state.proteinTarget)} g. Treat the guide as optional, not a pass/fail score. Protein from a shake counts by the label’s protein grams; creatine does not count as protein."
        else:
            diet = (profile.dietType or "").lower() if profile else ""
            options = "dal, tofu, soy chunks, paneer, yogurt, eggs, or meat/fish if you eat them" if diet in {"nonveg", "omnivore", "non-vegetarian"} else "dal, tofu, soy chunks, paneer, and yogurt" if diet in {"veg", "vegetarian"} else "dal, tofu, soy chunks, beans, and nuts"
            answer = f"Keep it simple: pair rice, roti, bread, or oats with a protein you enjoy, such as {options}. Choose a portion that feels comfortable, and use your food label or recipe for more accurate logged values."
        reasoning = "Used age-appropriate nutrition guidance and the saved diet preference; no calorie estimate was invented."
    elif question in {"more", "why", "why?", "explain", "tell me more", "what about that?"} and previous_assistant:
        answer = f"A little more on that: {previous_assistant[:500]}\n\nKeep the next step comfortable and specific to your schedule. Which part would you like me to expand?"
        reasoning = "Treated this as a follow-up and used the preceding assistant response as context."
    elif question in {"hi", "hey", "hello", "hey buddy", "good morning", "good evening"}:
        answer = f"Hey {name}! I can help with your training, exercise setup, food, recovery, habits, or saved progress. What are you working on?"
        reasoning = "Recognized a greeting and offered relevant coaching topics."
    else:
        workouts = f"{state.weeklyWorkoutSessions} workout sessions logged in the last week"
        protein = f"{round(state.proteinToday)} g protein logged today"
        answer = (f"I can help with training, exercise technique, food, recovery, or your progress. Your current snapshot is {workouts} and {protein}. "
                  "Tell me the exercise or goal you’re asking about and what equipment or food preference applies.")
        reasoning = "Returned an honest context-aware clarification instead of inventing a specific answer."

    return {"response": answer, "reasoning": reasoning, "action": None, "payload": None, "confidence": 0.75}


def validate_coach_response(response: str, profile: Optional[UserProfile] = None) -> Dict[str, Any]:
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
