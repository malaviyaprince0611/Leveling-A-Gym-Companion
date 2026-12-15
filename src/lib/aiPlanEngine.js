import { habitDB, supplementDB, bodyStatsHistoryDB, growthDB } from "@/lib/localDatabase";
import { getLocalDateKey, getNutritionEntries } from "@/lib/foodDatabase";
import { getAgeBand } from "@/lib/growthTypes";
import { exerciseDatabase } from "@/lib/exerciseDatabase";
import { getWorkoutHistory } from "@/lib/workoutUtils";
import { getTrainingDays, getTrainingMode, getWeekdayName } from "@/lib/trainingSchedule";
import { getScheduledWorkout, getTemplateForScheduledWorkout } from "@/lib/trainingProgram";
import { workoutTemplates } from "@/lib/growthTemplates";
import { getCalorieGoalBlockReason, getDailyCalorieGoal, getProteinGoal } from "@/lib/calorieGoals";
import { getTodayActivity } from "@/lib/activityHealth";
import { getPersona } from "@/lib/aiPersonas";
import { usageAnalytics } from "@/lib/usageAnalytics";
function getUserState(profile) {
    const now = new Date();
    const today = getLocalDateKey(now);
    const hour = now.getHours();
    const habits = habitDB.getAll();
    const goodHabits = habits.filter(h => !h.isBad && h.tab === "Good");
    const badHabits = habits.filter(h => h.isBad && h.tab === "Bad");
    const completedGood = goodHabits.filter(h => h.completionHistory?.includes(today)).length;
    let badHabitSlipsToday = 0;
    try {
        const rewardState = JSON.parse(localStorage.getItem("daily_habit_rewards") || "null");
        if (rewardState?.date === today && Array.isArray(rewardState.bad))
            badHabitSlipsToday = rewardState.bad.length;
    }
    catch {
        // Habit completion analysis remains available if reward history is unreadable.
    }
    const maxStreak = goodHabits.reduce((max, h) => Math.max(max, h.streak || 0), 0);
    let xpState = {};
    try {
        xpState = JSON.parse(localStorage.getItem("xp_state_v2") || "{}");
    }
    catch {
        // XP data is optional; coach responses use the remaining saved activity.
    }
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const recentLogs = getWorkoutHistory().filter(log => {
        const date = new Date(log.date);
        return Number.isFinite(date.getTime()) && date >= weekAgo && date <= now;
    });
    // Weekly volume from workout logs
    let weeklyVolume = 0;
    recentLogs.forEach(log => {
        log.exercises?.forEach(ex => {
            ex.sets?.forEach(s => {
                weeklyVolume += (s.weight || 0) * (s.reps || 0);
            });
        });
    });
    const latestLog = [...recentLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    const foods = getNutritionEntries().filter(food => food.date === getLocalDateKey());
    const eatenToday = foods.filter(food => food.checked);
    const foodProteinToday = eatenToday.reduce((sum, food) => sum + (food.protein || 0), 0);
    const trackedSupplements = profile && profile.age >= 18 ? supplementDB.getByDate(today).filter(item => item.taken) : [];
    const supplementProteinToday = trackedSupplements.filter(item => item.category === "protein")
        .reduce((sum, item) => sum + (item.proteinGrams || 0), 0);
    const creatineToday = trackedSupplements.filter(item => item.category === "creatine")
        .reduce((sum, item) => sum + (item.creatineGrams || 0), 0);
    const proteinToday = foodProteinToday + supplementProteinToday;
    const carbsToday = eatenToday.reduce((sum, food) => sum + (food.carbs || 0), 0);
    const caloriesToday = eatenToday.reduce((sum, food) => sum + (food.calories || 0), 0);
    const fatToday = eatenToday.reduce((sum, food) => sum + (food.fat || 0), 0);
    const consistency = goodHabits.length > 0 ? Math.round((completedGood / goodHabits.length) * 100) : 0;
    const timeOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "night";
    const dayOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][now.getDay()];
    // Body stats history
    const bodyStatsEntries = bodyStatsHistoryDB.getAll();
    const firstStat = bodyStatsEntries[0] || null;
    const latestStat = bodyStatsEntries[bodyStatsEntries.length - 1] || null;
    const validFirstStat = firstStat && firstStat.weight >= 30 && firstStat.weight <= 350 ? firstStat : null;
    const validLatestStat = latestStat && latestStat.weight >= 30 && latestStat.weight <= 350 ? latestStat : null;
    const weightChange = validFirstStat && validLatestStat && bodyStatsEntries.length > 1
        ? { initial: validFirstStat.weight, current: validLatestStat.weight, delta: validLatestStat.weight - validFirstStat.weight, initialDate: validFirstStat.date, currentDate: validLatestStat.date }
        : null;
    const wearable = getTodayActivity();
    const deviceActivity = wearable
        ? `Steps: ${wearable.steps ?? "not synced"}; exercise minutes: ${wearable.activeMinutes ?? "not synced"}; device-reported active calories: ${wearable.activeCaloriesKcal ?? "not synced"} kcal; workouts: ${wearable.workoutSessions ?? "not synced"}; last night's sleep: ${wearable.sleepHours ?? "not synced"} h (${wearable.source}, synced ${wearable.updatedAt}).`
        : "No wearable summary synced today.";
    return {
        completedGoodHabits: completedGood,
        totalGoodHabits: goodHabits.length,
        badHabitSlipsToday,
        totalBadHabits: badHabits.length,
        streak: maxStreak,
        todayXP: xpState.dailyXPGained || 0,
        totalXP: xpState.totalXP || 0,
        recentWorkouts: recentLogs.length,
        targetWorkoutDays: getTrainingDays(profile?.gymFrequency || (profile?.activityLevel === "Beginner" ? 3 : profile?.activityLevel === "Advanced" ? 5 : 4)).length,
        latestWorkout: latestLog ? (() => {
            const completed = latestLog.exercises.filter(exercise => exercise.completed || exercise.sets.length > 0);
            return { name: completed.map(exercise => exercise.name).filter(Boolean).slice(0, 3).join(", ") || "Workout session", date: latestLog.date, exerciseCount: completed.length };
        })() : null,
        proteinToday,
        proteinTarget: getProteinGoal(profile) || 0,
        creatineToday,
        carbsToday,
        carbsTarget: profile?.carbsGoal && profile.carbsGoal >= 50 && profile.carbsGoal <= 700 ? profile.carbsGoal : 250,
        caloriesToday,
        fatToday,
        mealsToday: new Set(eatenToday.map(food => food.meal || "Unassigned meal")).size,
        consistencyScore: consistency,
        timeOfDay,
        dayOfWeek,
        weeklyVolume,
        weeklyWorkoutSessions: recentLogs.length,
        weightChange,
        deviceSleepHours: wearable?.sleepHours,
        deviceActivity,
    };
}
function buildComprehensiveAnalysis(profile, state, plan, activityContext = "") {
    const validHeight = profile?.height && profile.height >= 120 && profile.height <= 230 ? profile.height : null;
    const validWeight = profile?.weight && profile.weight >= 30 && profile.weight <= 350 ? profile.weight : null;
    const bmi = validHeight && validWeight ? (validWeight / ((validHeight / 100) ** 2)).toFixed(1) : null;
    const profileSummary = profile
        ? `${profile.age} years · ${profile.gender || "gender not set"} · ${profile.goal || "goal not set"} · ${profile.activityLevel} · ${profile.dietType}${profile.bodyType ? ` · self-selected body type: ${profile.bodyType}` : ""}`
        : "No completed profile is saved yet.";
    const bodySummary = [
        `Height: ${validHeight ? `${validHeight} cm` : "not set or outside the accepted range"}`,
        `Weight: ${validWeight ? `${validWeight} kg` : "not set or outside the accepted range"}`,
        bmi ? `BMI: ${bmi} (screening estimate only)` : "BMI: unavailable until height and weight are valid",
    ].join(" · ");
    const weightTrend = state.weightChange
        ? `Recorded weight trend: ${state.weightChange.initial} kg on ${state.weightChange.initialDate} → ${state.weightChange.current} kg on ${state.weightChange.currentDate} (${state.weightChange.delta > 0 ? "+" : ""}${state.weightChange.delta.toFixed(1)} kg). This compares dated entries; single-day fluctuations are normal.`
        : "No valid two-point weight history is available yet.";
    const heightTrend = validHeight
        ? `Saved height: ${validHeight} cm; for adults this is a profile measurement, not a daily progress target.`
        : "Height is not saved; body-mass estimates will not be guessed.";
    const latestWorkout = state.latestWorkout
        ? `Latest logged session: ${state.latestWorkout.name}, ${new Date(state.latestWorkout.date).toLocaleDateString()}, ${state.latestWorkout.exerciseCount} exercises.`
        : "No workout session is logged in the last seven days.";
    const trainingVolume = state.weeklyVolume > 0
        ? `${Math.round(state.weeklyVolume).toLocaleString()} kg weighted volume`
        : "no weighted volume recorded (bodyweight sets are not included)";
    const nutritionTarget = plan?.nutritionAvailable
        ? `Tracker goals: ${state.proteinTarget} g protein and ${state.carbsTarget} g carbs. Broad calorie estimate: ${plan.dailyCalories} kcal; estimated fat target: ${plan.fatTarget} g. Logged intake so far: ${Math.round(state.caloriesToday)} kcal (${Math.max(0, plan.dailyCalories - state.caloriesToday)} kcal to estimate${state.caloriesToday > plan.dailyCalories ? `; ${Math.round(state.caloriesToday - plan.dailyCalories)} kcal over` : ""}).`
        : plan ? "No calorie or macro estimate is shown because adult height and weight are not both saved."
            : "Nutrition targets are unavailable until a profile is complete.";
    const sleepAndWater = [
        state.deviceSleepHours == null && profile?.sleepHours ? `Profile sleep entry: ${profile.sleepHours} h` : null,
        profile?.waterIntake ? `Profile water entry: ${profile.waterIntake} L/day` : "Water: not recorded",
    ].filter(Boolean).join(" · ") || "No recovery values saved.";
    const growth = growthDB.getState();
    const activeGoals = growth.goals.filter(goal => !goal.completedAt);
    const recentQuestCount = growth.completions.filter(item => {
        const age = Date.now() - new Date(item.completedAt).getTime();
        return age >= 0 && age <= 7 * 86400000;
    }).length;
    const todayPlan = getScheduledWorkout(getTrainingDays(profile?.gymFrequency || (profile?.activityLevel === "Beginner" ? 3 : profile?.activityLevel === "Advanced" ? 5 : 4)), new Date().getDay(), getTrainingMode());
    const habitSummary = state.totalGoodHabits
        ? `${state.completedGoodHabits}/${state.totalGoodHabits} good habits complete (${state.consistencyScore}%). Best saved habit streak: ${state.streak} days.`
        : "No good habits are configured, so there is no habit-completion score yet.";
    const goalsSummary = activeGoals.length
        ? activeGoals.slice(0, 5).map(goal => `${goal.domain}: ${goal.title}`).join("; ")
        : "No active goals saved.";
    const nextSteps = [];
    if (state.totalGoodHabits === 0)
        nextSteps.push("Add a small set of good habits you can realistically repeat.");
    else if (state.completedGoodHabits < state.totalGoodHabits)
        nextSteps.push(`Your tracker has ${state.totalGoodHabits - state.completedGoodHabits} unchecked habit${state.totalGoodHabits - state.completedGoodHabits === 1 ? "" : "s"}; adjust or skip them if today no longer allows it.`);
    else
        nextSteps.push("All good habits are checked off today; keep tomorrow's plan manageable.");
    if (todayPlan)
        nextSteps.push(`Today's saved schedule is ${todayPlan.focus}; use that plan if your energy and recovery feel okay.`);
    else
        nextSteps.push("Today is a saved rest day; you don't need to make up a missed session.");
    nextSteps.push(`Your profile is set for ${state.targetWorkoutDays} training days per week; ${state.recentWorkouts} sessions are in the last-7-day log. Use the saved day-by-day schedule to decide what remains.`);
    const proteinGap = Math.max(0, state.proteinTarget - state.proteinToday);
    if (state.mealsToday === 0)
        nextSteps.push("No food is logged today, so I can’t assess today’s intake. Log a real portion before using the macro totals.");
    else if (state.proteinTarget > 0 && proteinGap > 0)
        nextSteps.push(`Your logged foods are about ${proteinGap} g below the broad protein guide. Add a portion that fits your diet and appetite if you want.`);
    else if (state.proteinTarget > 0)
        nextSteps.push("Your logged protein has reached the app's broad guide for today.");
    else
        nextSteps.push("Protein is tracked from food labels, but there is no adult protein target set for this profile.");
    const loggedSleep = state.deviceSleepHours ?? profile?.sleepHours;
    if (loggedSleep && loggedSleep < 7)
        nextSteps.push("Your saved sleep entry is under 7 hours; consider whether a more consistent sleep window is realistic. Sleep needs vary by age and person.");
    return `📋 **Your saved-data review**\n\n` +
        `**Profile:** ${profileSummary}\n` +
        `**Body stats:** ${bodySummary}\n` +
        `${weightTrend}\n${heightTrend}\n` +
        `**Habits today:** ${habitSummary} Bad-habit slips logged today: ${state.badHabitSlipsToday}/${state.totalBadHabits} tracked.\n` +
        `**Training, last 7 days:** ${state.recentWorkouts}/${state.targetWorkoutDays} sessions · ${trainingVolume}. ${latestWorkout}\n` +
        `**Today's schedule:** ${todayPlan?.focus || "Rest & recovery"}.\n` +
        `**Nutrition today:** ${state.mealsToday} meal group${state.mealsToday === 1 ? "" : "s"} logged · ${Math.round(state.caloriesToday)} kcal · ${Math.round(state.proteinToday)} g protein from food and product labels · ${Math.round(state.carbsToday)} g carbs · ${Math.round(state.fatToday)} g fat${state.creatineToday ? ` · ${state.creatineToday} g creatine logged (tracking only)` : ""}.\n` +
        `**Targets:** ${nutritionTarget}\n` +
        `**Wearable / recovery:** ${state.deviceActivity} ${sleepAndWater}\n` +
        `**Growth:** ${goalsSummary} · ${recentQuestCount} quests completed in the last 7 days.\n` +
        `${activityContext ? `**Current app context:** ${activityContext.slice(0, 450)}\n` : ""}` +
        `**XP:** ${state.todayXP} gained today · ${state.totalXP} earned overall.\n\n` +
        `**Next steps**\n${nextSteps.map(step => `• ${step}`).join("\n")}\n\n` +
        `This review uses saved app entries; it can't see unlogged meals or medical records. Wearable values may be missing if a sync did not happen, and calorie/macro numbers are estimates.`;
}
// ─── Randomized Template Picker ───────────────────────
function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
function pickN(arr, n) {
    const shuffled = [...arr].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, n);
}
// ─── Dynamic Response Fragments ───────────────────────
// ─── Smart AI Response Generator ──────────────────────
export function getAIResponse(message, profile, personaId, conversation = [], activityContext = "") {
    const persona = getPersona(personaId);
    // Quick Buddy shares the same context-aware planner and safety rules as the
    // specialist coaches so its workout schedule and saved rest days cannot drift.
    if (persona.bias === "general")
        return getCoreAIResponse(message, profile, conversation, persona.bias, activityContext);
    const lower = message.toLowerCase().trim();
    const previousUserMessage = [...conversation].reverse().find(item => item.role === "user")?.content;
    // Persona biasing — steer ambiguous/related prompts toward the persona's specialty
    let routedMsg = message;
    const isAmbiguous = lower.length === 0 || /^(hi|hello|hey|yo|sup|help|advice|tip|tips)\b/i.test(lower);
    if (isAmbiguous) {
        if (persona.bias === "bulk")
            routedMsg = "muscle gain bulk plan";
        else if (persona.bias === "cut")
            routedMsg = "fat loss cut plan";
        else if (persona.bias === "diet")
            routedMsg = "what should i eat meal plan";
        else if (persona.bias === "study")
            routedMsg = "study focus plan";
        else if (persona.bias === "money")
            routedMsg = "money habits savings plan";
        else if (persona.bias === "relationships")
            routedMsg = "relationship communication";
        else if (persona.bias === "mindset")
            routedMsg = "mindset reflection";
    }
    else {
        if (persona.bias === "bulk" && /eat|food|meal|protein|diet/i.test(lower))
            routedMsg = message + " for muscle gain";
        if (persona.bias === "cut" && /eat|food|meal|workout|exercise/i.test(lower))
            routedMsg = message + " for fat loss";
        if (persona.bias === "diet" && /workout|train|gym/i.test(lower))
            routedMsg = "nutrition for " + message;
    }
    const shortFollowUp = /^(more|more options|another|another one|why|how|how so|what about that|tell me more|explain|give me another)[?!.\s]*$/i.test(lower);
    const contextualMessage = shortFollowUp && previousUserMessage ? `${previousUserMessage}. Follow-up: ${message}` : routedMsg;
    const core = getCoreAIResponse(contextualMessage, profile, conversation, persona.bias, activityContext);
    return core;
}
function getCoreAIResponse(message, profile, conversation = [], personaBias = "general", activityContext = "") {
    const msg = message.toLowerCase().trim();
    const state = getUserState(profile);
    const plan = profile ? generatePersonalizedPlan(profile) : null;
    const ageBand = getAgeBand(profile?.age || 18);
    if (/\b(analy[sz]e|analysis|overall|full report|all my data|everything about me|how am i doing|my progress|review my|check my data)\b/.test(msg)) {
        if (profile && ageBand !== "adult") {
            return `**Your progress check-in**\n\nYou've completed ${state.completedGoodHabits} good habits today, logged ${state.weeklyWorkoutSessions} workouts this week, and have a ${state.streak}-day habit streak. Your ${state.consistencyScore}% consistency score is a snapshot of routines, not a judgment.\n\nTry one next step: choose a small quest, take a rest break, or ask someone you trust for support. I keep this youth check-in focused on routines and effort, not body stats.`;
        }
        return buildComprehensiveAnalysis(profile, state, plan, activityContext);
    }
    const savedGoals = growthDB.getState().goals.filter(goal => !goal.completedAt);
    const goalsForPersona = savedGoals.filter(goal => personaBias === "study" ? goal.domain === "study-career" :
        personaBias === "money" ? goal.domain === "money" :
            personaBias === "relationships" ? goal.domain === "relationships" :
                personaBias === "mindset" ? goal.domain === "mindset" : true);
    if (profile && ageBand !== "adult" && /suicid|self.?harm|kill myself|hurt myself|not safe|being abused/i.test(msg)) {
        return "I'm glad you told me. I’m an offline coach, not emergency or counseling support. Please tell a trusted adult near you right now. If you may be in immediate danger, contact local emergency services or a local crisis service with a trusted adult. You deserve real help and do not have to handle this alone.";
    }
    if (profile && ageBand !== "adult" && /lose weight|fat loss|weight loss|calorie deficit|cutting|body fat/i.test(msg)) {
        return "For growing bodies, I won't make a weight-loss or calorie-restriction plan. Focus on regular meals, enjoyable movement, sleep, and how you feel. Please discuss body or weight concerns with a parent/guardian and a qualified health professional.";
    }
    // Answer named movement form questions from the exercise catalog instead of returning today's plan.
    const normalizedExerciseQuestion = ` ${msg.replace(/[^a-z0-9]+/g, " ").trim()} `;
    const techniqueIntent = /\b(how|form|technique|perform|use|setup|set up|muscles?|target|works?|steps?)\b/.test(msg);
    if (techniqueIntent) {
        const matchedExercise = [...exerciseDatabase]
            .sort((a, b) => b.name.length - a.name.length)
            .find(exercise => {
            const normalizedName = exercise.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
            const singularName = normalizedName.replace(/s$/, "");
            return normalizedExerciseQuestion.includes(` ${normalizedName} `) || normalizedExerciseQuestion.includes(` ${singularName} `);
        });
        if (matchedExercise) {
            const primary = matchedExercise.muscles.filter(muscle => muscle.level === "primary").map(muscle => muscle.name);
            const secondary = matchedExercise.muscles.filter(muscle => muscle.level === "secondary").map(muscle => muscle.name);
            const supporting = matchedExercise.muscles.filter(muscle => muscle.level === "tertiary").map(muscle => muscle.name);
            return `**${matchedExercise.name}** · ${matchedExercise.difficulty} · ${matchedExercise.equipment}\n\n**Steps:**\n${matchedExercise.instructions.map((step, index) => `${index + 1}. ${step}`).join("\n")}\n\n**Muscles listed:** ${primary.length ? `primary: ${primary.join(", ")}` : "primary not listed"}${secondary.length ? ` · also works: ${secondary.join(", ")}` : ""}${supporting.length ? ` · supporting: ${supporting.join(", ")}` : ""}. Muscle roles are educational estimates. Use a comfortable range and controlled movement; reduce the load if your form changes, and stop if you feel sharp pain.`;
        }
    }
    if (/starting weight|choose (?:a )?weight|how heavy|what weight should i start/i.test(msg)) {
        return `**Choosing a starting load**\n\nUse a light load that lets you complete about 8–10 smooth reps without swinging or changing your form. Finish feeling that you could still do a few more controlled reps. If you cannot control the movement, reduce the load; if it feels easy and stays controlled across your sets, try the smallest increase next time. Do not test a one-rep maximum as a beginner. Ask a gym trainer to check an unfamiliar machine setup, and stop if you feel sharp pain.`;
    }
    if (/\bcardio\b|conditioning|aerobic activity|how much (?:walking|cycling|running)/i.test(msg)) {
        if (ageBand !== "adult") {
            return "Choose enjoyable, age-appropriate movement that fits your energy and schedule. Build gradually and take rest when you need it; I won't apply adult activity targets to a growing user. If you have a health concern or symptoms, talk with a parent/guardian and a qualified professional.";
        }
        const savedToday = getScheduledWorkout(getTrainingDays(profile?.gymFrequency || (profile?.activityLevel === "Beginner" ? 3 : profile?.activityLevel === "Advanced" ? 5 : 4)), new Date().getDay(), getTrainingMode());
        return `For generally healthy adults, public-health guidance is 150–300 minutes of moderate aerobic activity per week, plus strength work on at least 2 days. If you're starting below that, begin with short, comfortable walks or cycling and build up gradually; you don't need to do it all in one session. ${savedToday ? "Your saved plan has training today, so keep cardio easy if it follows strength work." : "Your saved plan marks today as a recovery day; an easy walk is optional, and you don't need to turn rest into a hard session."} Wearable calorie-burn figures are estimates, not an exact target.`;
    }
    // ─── Feeling/Emotion responses ─────────────────────
    if (msg.match(/lazy|tired|unmotivated|don't feel|can't|no energy|exhausted|demotivated/)) {
        const today = getScheduledWorkout(getTrainingDays(profile?.gymFrequency || (profile?.activityLevel === "Beginner" ? 3 : profile?.activityLevel === "Advanced" ? 5 : 4)), new Date().getDay(), getTrainingMode());
        if (!today)
            return "You don't have to push through low energy. Your saved schedule makes today a rest day, so recovery is a sensible choice. If this tiredness is unusual or comes with symptoms, pause training and get appropriate support.";
        const completedToday = state.completedGoodHabits;
        return `Sorry you're feeling low on energy. ${completedToday ? `You've already checked off ${completedToday} habit${completedToday === 1 ? "" : "s"} today. ` : ""}Your saved plan is ${today.focus}. If you feel well enough, try a gentle warm-up and reassess after five minutes; it's okay to shorten or skip the session. Stop if you feel dizzy, unwell, or in pain.`;
    }
    // ─── Completed everything ──────────────────────────
    if (msg.match(/completed|done everything|finished|crushed it|smashed|all done|100%/)) {
        if (state.totalGoodHabits === 0)
            return "Nice work finishing what you planned. You don't have any good habits set in the tracker, so I can't score habit completion. Follow your next scheduled session or take your planned rest.";
        const nextStep = getScheduledWorkout(getTrainingDays(profile?.gymFrequency || (profile?.activityLevel === "Beginner" ? 3 : profile?.activityLevel === "Advanced" ? 5 : 4)), new Date().getDay(), getTrainingMode());
        return state.completedGoodHabits >= state.totalGoodHabits
            ? `Nice work: all ${state.totalGoodHabits} tracked habits are checked off today. ${nextStep ? `Your saved workout focus is ${nextStep.focus}.` : "Today is a scheduled rest day; no make-up workout is needed."} You can stop here and recover.`
            : `Well done completing what you finished. Your tracker shows ${state.completedGoodHabits} of ${state.totalGoodHabits} habits today; anything unchecked can wait or be adjusted. ${nextStep ? `Today's saved training focus is ${nextStep.focus}.` : "Today is a planned rest day."}`;
    }
    // ─── How am I doing / Progress ─────────────────────
    if (msg.match(/\bhow am i\b|\bprogress\b|\bdoing\b|\bstatus\b|\bstats\b|\bmy score\b|\bperformance\b|\banaly[sz]e\b/)) {
        const weightInfo = ageBand === "adult" && state.weightChange
            ? `\n**Body Progress:** ${state.weightChange.initial}kg (${state.weightChange.initialDate}) → ${state.weightChange.current}kg (${state.weightChange.currentDate}), ${state.weightChange.delta > 0 ? "+" : ""}${state.weightChange.delta.toFixed(1)}kg`
            : "";
        const volumeInfo = state.weeklyVolume > 0 ? `\n**Weekly Volume:** ${Math.round(state.weeklyVolume).toLocaleString()}kg lifted` : "";
        const habitLine = state.totalGoodHabits
            ? `${state.completedGoodHabits}/${state.totalGoodHabits} completed; ${state.streak}-day best saved streak`
            : "No good habits set up yet";
        const todayPlan = getScheduledWorkout(getTrainingDays(profile?.gymFrequency || (profile?.activityLevel === "Beginner" ? 3 : profile?.activityLevel === "Advanced" ? 5 : 4)), new Date().getDay(), getTrainingMode());
        const fuelLine = state.mealsToday
            ? `${Math.round(state.caloriesToday)} kcal, ${Math.round(state.proteinToday)} g protein, ${Math.round(state.carbsToday)} g carbs logged${plan?.nutritionAvailable ? ` · app guide ${plan.proteinTarget} g protein / ${plan.carbTarget} g carbs` : " · no adult macro guide set"}`
            : "No meal groups are logged today, so intake can't be assessed yet";
        const activeGoals = growthDB.getState().goals.filter(goal => !goal.completedAt).slice(0, 3);
        const goalLine = activeGoals.length ? activeGoals.map(goal => goal.title).join("; ") : "No active Growth goals saved";
        const nextStep = todayPlan
            ? `Today's saved focus is ${todayPlan.focus}; choose it only if you feel recovered.`
            : "Today is a planned rest day; no make-up workout is needed.";
        return `**Your saved progress**\n\n` +
            `**Habits:** ${habitLine}\n` +
            `**Training:** ${state.recentWorkouts} sessions in the last 7 days${volumeInfo}\n` +
            `**Fuel today:** ${fuelLine}${state.creatineToday ? ` · ${state.creatineToday} g creatine recorded separately` : ""}\n` +
            `**Wearable:** ${state.deviceActivity}\n` +
            `**Growth goals:** ${goalLine}\n` +
            `**Next:** ${nextStep}` + weightInfo +
            `\n\nThis is based only on saved entries. Your wearable may not have synced, and food/macro totals are estimates.`;
    }
    // ─── Protein / Nutrition ───────────────────────────
    if (msg.match(/creatine/)) {
        if (!profile || profile.age < 18)
            return "I do not recommend or track performance supplements for youth or profiles without an adult age confirmation. This app will not suggest creatine doses or a schedule. A parent/guardian and qualified health professional can help with questions.";
        return `${state.creatineToday > 0 ? `Your log shows ${state.creatineToday} g creatine recorded today.` : "There is no creatine entry logged today."} This feature only records the amount you entered; it doesn't recommend starting, changing, timing, or cycling a supplement. Creatine can affect scale weight through water retention. Ask a qualified health professional before using it, especially if you have a health condition or take medication.`;
    }
    if (msg.match(/protein|diet|eat|food|nutrition|meal|breakfast|lunch|dinner|snack|vegetarian|vegan|\bveg\b|hungry|calorie/)) {
        if (!plan)
            return "Complete your profile first so I can give personalized nutrition advice!";
        const dietLabel = profile?.dietType === "veg" ? "vegetarian" : profile?.dietType === "vegan" ? "vegan" : "non-veg";
        if (profile && profile.age < 18) {
            const foodsByDiet = { veg: "dal, paneer, tofu, yogurt, or beans", vegan: "dal, tofu, beans, soya chunks, or nuts", nonveg: "dal, yogurt, eggs, fish, or chicken" };
            return `I’ve logged ${Math.round(state.proteinToday)} g protein from today’s food entries. I don’t set calorie, weight, or protein targets or recommend supplements for teens. Keep regular meals and choose familiar ${dietLabel} foods such as ${foodsByDiet[profile.dietType]}. A parent/guardian or qualified health professional can help with personal nutrition questions.`;
        }
        if (!plan.nutritionAvailable)
            return `I can see ${Math.round(state.proteinToday)} g protein in today's food log. ${getCalorieGoalBlockReason(profile) || "I don't have enough valid adult profile measurements for an optional target."} Keep eating regular meals that fit your ${dietLabel} preference; I won't guess a target.`;
        const proteinGap = state.proteinTarget - state.proteinToday;
        const mealIdeas = {
            veg: ["Paneer 100g (about 19g protein)", "Greek yogurt 200g (about 20g)", "Soy chunks 40g dry, then cooked (about 21g)", "Cooked dal 200g (about 15g)", "Tofu 150g (about 25g)", "Roasted chana 50g (about 10g)", "Milk 250ml (about 8g)", "Whey protein 1 scoop (about 24g)"],
            vegan: ["Tofu 150g (about 25g protein)", "Soy chunks 40g dry, then cooked (about 21g)", "Cooked lentils 200g (about 18g)", "Chickpeas 200g (about 18g)", "Edamame 150g (about 17g)", "Pea/soy protein 1 scoop (about 20–25g)", "Sattu 50g mixed with water (about 11g)"],
            nonveg: ["Cooked chicken breast 100g (about 31g protein)", "3 large eggs (about 19g)", "Tuna 100g (about 29g)", "Fish 150g (about 30g)", "Greek yogurt 200g (about 20g)"],
        };
        const options = mealIdeas[profile?.dietType || "nonveg"];
        const lastAssistantReply = [...conversation].reverse().find(item => item.role === "assistant")?.content.toLowerCase() || "";
        const isAskingForMore = /follow-up:\s*(more|another|tell me more|give me another)/i.test(message);
        const freshOptions = isAskingForMore ? options.filter(food => !lastAssistantReply.includes(food.split(" (")[0].toLowerCase())) : options;
        const foods = pickN(freshOptions.length ? freshOptions : options, 3);
        if (ageBand !== "adult") {
            return `🍽️ **Balanced ${dietLabel} meal ideas**\n\n` +
                `• ${foods.join("\n• ")}\n\n` +
                `For growing bodies, keep meals regular and varied; I won't set calorie limits or body-weight targets. Portions and nutrition vary by recipe—ask a trusted adult or qualified professional for individual needs.`;
        }
        if (!plan.nutritionAvailable) {
            return `🍽️ **Balanced ${dietLabel} meal ideas**\n\n` +
                `• ${foods.join("\n• ")}\n\n` +
                `${getCalorieGoalBlockReason(profile) || "Your workout plan is ready, but I won't invent calorie or macro targets without valid adult height and weight."} Portions and nutrition vary by brand and recipe; use food labels or the saved serving entries for logged amounts.`;
        }
        return `🍽️ **Your ${dietLabel} Nutrition Plan**\n\n` +
            `📊 **Targets:** ${plan.dailyCalories} kcal | ${plan.proteinTarget}g P | ${plan.carbTarget}g C | ${plan.fatTarget}g F\n\n` +
            `${proteinGap > 0 ? `You've logged about ${state.proteinToday} g so far, around ${proteinGap} g below the app's broad guide. That's a reference, not a required minimum for every day.\n\n` : `Your logged protein is at or above the app's broad guide today (${state.proteinToday} g).\n\n`}` +
            `**${state.timeOfDay === "morning" ? "Breakfast" : state.timeOfDay === "afternoon" ? "Lunch" : "Dinner"} ideas for you:**\n` +
            foods.map(f => `• ${f}`).join("\n") +
            `\n\n💡 ${pick(plan.nutritionTips)}\n\nPortion estimates are approximate; check your food label or logged recipe for exact nutrition.`;
    }
    // ─── Workout ───────────────────────────────────────
    if (msg.match(/workout|exercise|train|gym|lift|what should i do|chest|back|legs|arms|shoulder|remaining|week|schedule|routine|rest day/)) {
        if (!plan)
            return "Set up your profile first so I can create your workout plan!";
        const asksForWeek = /week|weekly|7.?day|schedule|routine/.test(msg);
        if (asksForWeek) {
            return `**Your ${getTrainingMode() === "home" ? "home" : "gym"} training week**\n\n` +
                plan.workoutPlan.map(day => `• **${day.day}:** ${day.focus}${day.exercises.length ? ` — ${day.exercises.join(", ")}` : ""}`).join("\n") +
                `\n\nThat is ${plan.workoutDays} planned training day${plan.workoutDays === 1 ? "" : "s"}, not seven different workouts. Your unselected days are recovery days. You can still take an easy walk if it feels comfortable; you do not need to make up a missed session.`;
        }
        const todayIdx = new Date().getDay();
        const todayWorkout = plan.workoutPlan[todayIdx];
        const remaining = plan.workoutDays - state.recentWorkouts;
        const volumeStr = state.weeklyVolume > 0 ? `\n🏋️ **Volume this week:** ${Math.round(state.weeklyVolume).toLocaleString()}kg total` : "";
        if (todayWorkout.focus === "Rest & recovery") {
            return `**Today · ${todayWorkout.day}: Rest & recovery**\n\nYour saved weekly schedule marks today as a planned rest day. Rest is part of the plan. If you want to move, choose an easy walk or gentle mobility and stop if anything hurts. You do not need to train seven days or make up a missed day.\n\nThis week: ${state.recentWorkouts}/${plan.workoutDays} planned sessions logged.`;
        }
        return `💪 **Today's Workout — ${todayWorkout.focus}** (${todayWorkout.day})\n\n` +
            todayWorkout.exercises.map(e => `• ${e}`).join("\n") +
            `\n\n📊 **This week:** ${state.recentWorkouts} sessions completed` +
            volumeStr +
            `\n🎯 **Plan:** ${plan.workoutDays} training day${plan.workoutDays === 1 ? "" : "s"}/week · ${getTrainingMode() === "home" ? "home-friendly" : "gym-friendly"} options\n\n` +
            `Start with controlled, comfortable reps and rest when needed. If you have sharp pain, stop. ${remaining <= 0 ? "You have reached this week’s planned sessions; take recovery time." : `There ${remaining === 1 ? "is" : "are"} ${remaining} planned session${remaining === 1 ? "" : "s"} left this week, if recovery and schedule allow.`}` +
            `${/In-progress session:/i.test(activityContext) ? `\n\n${activityContext.match(/In-progress session:[^\n]+/i)?.[0]}` : ""}`;
    }
    // ─── Weight / Fat loss ─────────────────────────────
    if (msg.match(/lose weight|fat loss|cut|slim|burn fat|lean|shred/)) {
        if (!plan?.nutritionAvailable) {
            return `I can help you build strength and keep a steady routine, but I won't set a weight-loss calorie target. ${getCalorieGoalBlockReason(profile) || "I need valid adult measurements before estimating one."} For now, follow your selected ${plan?.workoutDays || 0}-day schedule, include comfortable movement, and eat regular balanced meals that fit your diet.`;
        }
        const cal = plan.dailyCalories;
        return `🔥 **Fat Loss Blueprint for You**\n\n` +
            `Broad starting estimate: **${cal} kcal/day**. This is not a prescription; review your trend over several weeks and seek qualified advice if you have health concerns.\n\n` +
            `**Priority stack:**\n` +
            `1. Follow your ${plan.workoutDays}-day strength schedule and keep recovery days.\n` +
            `2. Choose regular meals with protein, vegetables or fruit, and satisfying portions.\n` +
            `3. Add walking or other enjoyable movement gradually if it fits your week.\n` +
            `4. Use dated measurements and habits as context, not a daily pass/fail score.\n\n` +
            `${state.recentWorkouts > 0 ? `Your log has ${state.recentWorkouts} sessions in the last 7 days.` : "No workouts are logged in the last 7 days yet."} This estimate is optional; use how you feel and longer-term trends, not one day's number, to review it.`;
    }
    // ─── Muscle gain ───────────────────────────────────
    if (msg.match(/muscle|bulk|gain|grow|mass|bigger|stronger|strength/)) {
        return `💪 **Muscle Building Plan**\n\n` +
            `${plan?.nutritionAvailable ? `Broad maintenance/growth estimate: **${plan.dailyCalories} kcal/day** and about ${plan.proteinTarget} g protein. Treat these as estimates, not prescriptions.\n\n` : `${plan?.summary || "I won't guess a calorie or protein target without valid adult height and weight."}\n\n`}` +
            `**A steady approach:**\n` +
            `1. Record the load and reps you actually complete.\n` +
            `2. Add a small amount only when your current reps feel controlled.\n` +
            `3. Follow the selected weekly schedule and leave room for recovery.\n` +
            `4. Eat regular meals with protein sources that match your diet.\n` +
            `5. Review several weeks of workouts and body measurements, not one day.`;
    }
    // ─── Body type ─────────────────────────────────────
    if (msg.match(/body type|ectomorph|mesomorph|endomorph|somatotype/)) {
        return "Body-type labels such as ectomorph, mesomorph, and endomorph are not reliable ways to predict metabolism or prescribe a workout. This app does not use that self-selected label to choose your training. Your plan uses experience, available equipment, selected training days, completed exercises, and your stated goal.";
    }
    // ─── Habits ────────────────────────────────────────
    if (msg.match(/habit|routine|discipline|motivation|consistency|streak/)) {
        const habits = habitDB.getAll().filter(h => !h.isBad && h.tab === "Good");
        const topHabits = habits.filter(h => (h.streak || 0) > 0).sort((a, b) => (b.streak || 0) - (a.streak || 0)).slice(0, 3);
        if (!habits.length)
            return "There are no positive habits in your tracker yet, so I can't assess a streak or completion rate. If you want, add one small routine you can realistically repeat; workouts and rest days are tracked separately.";
        const completedLine = state.completedGoodHabits === habits.length
            ? `All ${habits.length} are checked off today.`
            : `${state.completedGoodHabits} of ${habits.length} are checked off today.`;
        const streakLine = topHabits.length
            ? ` Your longest saved streaks are ${topHabits.map(h => `${h.name} (${h.streak} days)`).join(", ")}.`
            : " No habit has a saved streak yet.";
        return `**Habit check-in**\n\n${completedLine}${streakLine}\n\nKeep the list manageable and attach one routine to something you already do. Skipping a day doesn't erase progress; adjust the routine if it no longer fits.`;
    }
    // ─── Sleep / Recovery ──────────────────────────────
    if (msg.match(/sleep|rest|recovery|tired|fatigue|overtraining/)) {
        const sleepHours = state.deviceSleepHours ?? profile?.sleepHours;
        const sleepValue = sleepHours == null ? "Not synced or entered" : `${sleepHours} h`;
        const sleepNote = sleepHours == null
            ? "No sleep duration is saved or synced, so I can't assess last night."
            : ageBand === "adult"
                ? sleepHours < 7 ? "That is a short night for many adults, though one night alone says little." : "That duration is logged; how rested you feel matters too."
                : "Sleep needs change with age; if tiredness is frequent, discuss it with a trusted adult or qualified professional.";
        return `**Sleep and recovery**\n\n` +
            `Last night / saved sleep: **${sleepValue}**\n` +
            `${sleepNote}\n\n` +
            `If you feel run down, choose the recovery option in today's saved schedule instead of forcing a hard session. A regular wind-down can help when practical; stop training and seek appropriate help for concerning symptoms.`;
    }
    // ─── Whole-life growth domains ───────────────────────
    if (msg.match(/study|exam|homework|focus|procrast|career|skill|learning|learn|interview|project|work task/)) {
        const goalContext = goalsForPersona.length ? `\n\n**Your active focus:** ${goalsForPersona.slice(0, 3).map(goal => goal.title).join(" · ")}.` : "";
        const advice = ageBand === "child"
            ? "Pick one school task, ask a trusted adult if you are stuck, and try a short 10–15 minute focus block followed by a break."
            : ageBand === "teen"
                ? "Choose the next visible step, put your phone aside for one 20-minute focus block, then take a short break. Keep school, rest, and activities balanced."
                : "Choose one outcome, break it into a 20-minute next action, and decide when you will do it. Put distracting tabs away until the timer ends.";
        return `📚 **One useful next step**\n\n${advice}${goalContext}\n\nIf you tell me the task, deadline, and time you have, I can help break it into a simple plan. I can support learning routines; your teacher, mentor, or career adviser can help with decisions that need personal context.`;
    }
    if (msg.match(/money|budget|saving|save|spend|allowance|needs and wants|impulse purchase/)) {
        if (ageBand === "child")
            return "💎 **Money basics**\n\nTry sorting a pretend purchase into a need or a want. If you receive allowance, ask a parent/guardian to help you choose a small saving goal and track it together. I don't handle real payments or ask for account details.";
        if (ageBand === "teen")
            return "💎 **A simple money habit**\n\n1. Write down money received and spent.\n2. Pause before non-essential purchases.\n3. Choose a small saving goal with a trusted adult.\n\nI can help you plan a basic budget, but I don't provide investment, credit, tax, or debt advice.";
        const moneyGoal = goalsForPersona.length ? `\n\n**Your active money intention:** ${goalsForPersona[0].title}.` : "";
        return `💎 **A simple weekly money check-in**\n\n1. Note income and essential costs.\n2. Choose one realistic saving amount.\n3. Set a flexible limit for optional spending.\n4. Review without judging yourself and adjust next week.\n\nI won't recommend investments or financial products.${moneyGoal}`;
    }
    if (msg.match(/relationship|friend|family|listen|communication|conflict|lonely|connect|boundary|appreciat/)) {
        const safetyLine = ageBand === "child" || ageBand === "teen" ? " If you feel unsafe or pressured, talk with a trusted adult." : " If a relationship feels unsafe, seek help from someone you trust or a qualified local service.";
        return `🤝 **A caring next step**\n\nTry: **“I want to understand. Can you tell me more?”** Then listen without planning your reply. If you need to share your view, use “I felt…” and make one clear request. You can care about someone and still set a respectful boundary.${safetyLine}`;
    }
    if (msg.match(/mindset|overwhelmed|confidence|journal|reflect|stress|anxious|anxiety|mistake|self.?worth|rest without guilt/)) {
        return `🧠 **A gentle reset**\n\nName one thing you can influence in the next ten minutes. Take a few slow breaths, write one honest sentence about what is happening, then choose one tiny next step—or choose rest.${goalsForPersona.length ? `\n\n**Your current intention:** ${goalsForPersona[0].title}.` : ""}\n\nI can offer reflection prompts and routines, but I'm not a therapist or crisis service. If you feel unsafe or this feels too heavy to manage alone, reach out to someone you trust or a qualified professional.`;
    }
    // ─── Water / Hydration ─────────────────────────────
    if (msg.match(/water|hydration|drink|thirsty|dehydrated/)) {
        return `💧 **Hydration check-in**\n\n` +
            `Saved intake: **${profile?.waterIntake ? `${profile.waterIntake} L/day` : "not recorded"}**. Needs vary with weather, food, activity, and health, so I won't assign a universal target. Drink to thirst during normal training, and follow qualified medical advice if you have a fluid restriction or health condition. Keep water accessible and take comfortable sips; you don't need a fixed pre- or post-workout amount.`;
    }
    // ─── Supplements ───────────────────────────────────
    if (msg.match(/supplement|creatine|whey|bcaa|vitamin|pre.?workout|protein powder/)) {
        if (!profile || profile.age < 18)
            return "I won't recommend performance supplements for youth or profiles without an adult age confirmation. This app has no supplement dose or stack recommendations. For personal questions, talk with a parent/guardian and a qualified health professional.";
        return `Supplements are optional. This app only tracks amounts you enter from a product label; it does not recommend products, doses, timing, or cycles. Protein-label grams count toward the protein tracker, while creatine is tracked separately and never counts as protein. Today's logged creatine: ${state.creatineToday} g. Ask a qualified health professional before using a supplement, especially if you have a health condition or take medication.`;
    }
    // ─── Plan ──────────────────────────────────────────
    if (msg.match(/plan|program|schedule|guide|routine|what should i follow/)) {
        if (!plan)
            return "Complete your profile setup first, and I'll create your personalized plan!";
        return `📋 **Your ${profile?.goal} Plan** (${state.dayOfWeek})\n\n${plan.summary}\n\n` +
            `${plan.nutritionAvailable ? `**Broad daily estimate:** ${plan.dailyCalories} kcal | P: ${plan.proteinTarget}g | C: ${plan.carbTarget}g | F: ${plan.fatTarget}g\n\n` : `**Nutrition targets:** Not estimated. ${plan.summary}\n\n`}` +
            `**Workout Split (${plan.workoutDays} days):**\n` +
            plan.workoutPlan.map(d => `• ${d.day}: ${d.focus}`).join("\n") +
            `\n\n**A useful focus this week:**\n• ${plan.weeklyMilestones[0]}\n\nUse this as a starting point and keep the scheduled rest days.`;
    }
    // ─── Greeting ──────────────────────────────────────
    if (msg.match(/^(?:hi|hello|hey(?:\s+buddy)?|yo|sup|what's up|howdy|greetings|good morning|good afternoon|good evening)[\s!?.]*$/) || msg === "") {
        const snapshot = [
            state.totalGoodHabits > 0 ? `• Habits: ${state.completedGoodHabits}/${state.totalGoodHabits} completed` : "",
            state.streak > 0 ? `• Habit streak: ${state.streak} days` : "",
            `• Workouts logged this week: ${state.recentWorkouts}`,
            state.proteinTarget > 0 ? `• Protein logged: ${state.proteinToday}/${state.proteinTarget} g` : state.proteinToday > 0 ? `• Protein logged: ${state.proteinToday} g (no target saved)` : "",
        ].filter(Boolean);
        return `Hi! I'm here to help with your training, exercise form, food logs, or progress.\n\n${snapshot.length ? `**Your snapshot:**\n${snapshot.join("\n")}\n\n` : ""}What are you working on today?`;
    }
    // ─── Thank you / Positive ──────────────────────────
    if (msg.match(/thank|thanks|appreciate|helpful|awesome|great|perfect|love/)) {
        return "You're welcome. If you want, we can use your saved workout, food log, or schedule to plan the next step.";
    }
    // ─── Default — Context-aware catch-all ─────────────
    const userQuestion = message.split(/\. Follow-up:/i)[0].trim();
    const priorAssistantReply = [...conversation].reverse().find(item => item.role === "assistant")?.content;
    const recentContext = priorAssistantReply ? `\n\nFor context, my last suggestion was: “${priorAssistantReply.slice(0, 180)}${priorAssistantReply.length > 180 ? "…" : ""}”` : "";
    return `I want to answer **“${userQuestion}”** properly, but I couldn't match it to one of my offline coaching topics yet.${recentContext}\n\nI can help with meals and vegetarian/vegan protein, calories and macros, workouts, habits, progress, sleep, hydration, and supplements. Add a little context—your goal, the exercise or food, and what you want to know—and I’ll use your saved profile and activity to make the answer specific. If you meant a follow-up, tell me which part to expand.`;
}
// ─── Plan Generation (unchanged logic) ────────────────
export function generatePersonalizedPlan(profile) {
    const { weight, height, age, goal, activityLevel, gymFrequency } = profile;
    const defaultFrequency = gymFrequency || (activityLevel === "Beginner" ? 3 : activityLevel === "Intermediate" ? 4 : 5);
    const selectedTrainingDays = getTrainingDays(defaultFrequency);
    const workoutDays = selectedTrainingDays.length;
    const workoutPlan = generateScheduledWorkoutSplit(selectedTrainingDays, activityLevel, getTrainingMode());
    const habitSuggestions = generateHabitSuggestions(profile);
    const weeklyMilestones = generateMilestones(goal, activityLevel);
    const validAdultMeasurements = age >= 18 && weight >= 30 && weight <= 350 && height >= 120 && height <= 230;
    if (!validAdultMeasurements) {
        return {
            summary: age < 18
                ? "Your workout plan uses your experience, selected schedule, and home/gym setup. Calorie and body-weight targets are not provided for growing users."
                : "Your workout plan uses your experience, selected schedule, and home/gym setup. Add current height and weight if you want a broad adult nutrition estimate; the coach will not guess them.",
            nutritionAvailable: false,
            dailyCalories: 0,
            proteinTarget: 0,
            carbTarget: 0,
            fatTarget: 0,
            workoutDays,
            workoutPlan,
            nutritionTips: [],
            habitSuggestions,
            weeklyMilestones,
        };
    }
    const calorieGoal = getDailyCalorieGoal(profile);
    if (!calorieGoal)
        return {
            summary: getCalorieGoalBlockReason(profile) || "Add valid adult height and weight to see an optional broad calorie estimate.", nutritionAvailable: false,
            dailyCalories: 0, proteinTarget: 0, carbTarget: 0, fatTarget: 0, workoutDays, workoutPlan,
            nutritionTips: [], habitSuggestions, weeklyMilestones,
        };
    let summary;
    const dailyCalories = calorieGoal.targetCalories;
    if (calorieGoal.mode === "loss") {
        summary = `This modest loss estimate is a broad adult starting point based on saved measurements. It is not a prescription; assess trends over several weeks rather than reacting to one weigh-in.`;
    }
    else if (calorieGoal.mode === "gain") {
        summary = `This gradual-gain estimate is a broad adult starting point based on saved measurements. Pair it with progressive training and assess trends over several weeks; it is not a prescription.`;
    }
    else {
        summary = `This broad maintenance estimate is based on saved adult measurements. It can support general fitness, strength, or training for fun; it is not a prescription.`;
    }
    const proteinTarget = getProteinGoal(profile) || 0;
    const fatTarget = Math.round(dailyCalories * 0.25 / 9);
    const carbTarget = Math.max(0, Math.round((dailyCalories - proteinTarget * 4 - fatTarget * 9) / 4));
    const nutritionTips = generateNutritionTips(profile, proteinTarget, carbTarget, dailyCalories);
    return { summary, nutritionAvailable: true, dailyCalories, proteinTarget, carbTarget, fatTarget, workoutDays, workoutPlan, nutritionTips, habitSuggestions, weeklyMilestones };
}
function generateWorkoutSplit(trainingDays, level, mode) {
    const beginner = level === "Beginner";
    const sets = beginner ? 2 : 3;
    const reps = beginner ? "8–12" : "6–12";
    const allowed = exerciseDatabase.filter(exercise => (mode === "home" ? exercise.equipment === "bodyweight" || exercise.equipment === "none" : true) &&
        (level === "Beginner" ? exercise.difficulty === "beginner" : level === "Advanced" || exercise.difficulty !== "advanced"));
    const choose = (categories, variation) => {
        const selected = new Set();
        const names = [];
        categories.forEach((category, position) => {
            const options = allowed.filter(exercise => exercise.category === category);
            if (!options.length)
                return;
            const option = options[(variation + position) % options.length];
            if (selected.has(option.name))
                return;
            selected.add(option.name);
            names.push(`${option.name} ${sets}×${reps}`);
        });
        return names;
    };
    const count = trainingDays.length;
    const sessions = count <= 3
        ? [
            { focus: "Full body A", categories: ["legs", "chest", "back", "core"] },
            { focus: "Full body B", categories: ["legs", "back", "shoulders", "core"] },
            { focus: "Full body A · variation", categories: ["legs", "chest", "back", "core"] },
        ]
        : count === 4
            ? [
                { focus: "Upper body A · chest, back & shoulders", categories: ["chest", "back", "shoulders", "arms"] },
                { focus: "Lower body A · legs & hips", categories: ["legs", "core"] },
                { focus: "Upper body B · shoulder & arm emphasis", categories: ["shoulders", "back", "chest", "arms"] },
                { focus: "Lower body B · legs & posterior chain", categories: ["legs", "back", "core"] },
            ]
            : count === 5
                ? [
                    { focus: "Push · chest, shoulders & triceps", categories: ["chest", "shoulders", "arms"] },
                    { focus: "Pull · back & biceps", categories: ["back", "shoulders", "arms"] },
                    { focus: "Legs · quads, hips & calves", categories: ["legs", "core"] },
                    { focus: "Upper body · lighter technique", categories: ["chest", "back", "shoulders"] },
                    { focus: "Conditioning & mobility", categories: ["cardio", "core"] },
                ]
                : [
                    { focus: "Push · chest, shoulders & triceps", categories: ["chest", "shoulders", "arms"] },
                    { focus: "Pull · back & biceps", categories: ["back", "shoulders", "arms"] },
                    { focus: "Legs · quads, hips & calves", categories: ["legs", "core"] },
                    { focus: "Push · lighter technique", categories: ["chest", "shoulders", "arms"] },
                    { focus: "Pull · lighter technique", categories: ["back", "shoulders", "arms"] },
                    { focus: "Conditioning & mobility", categories: ["cardio", "core"] },
                ];
    const plan = Array.from({ length: 7 }, (_, dayIndex) => ({
        day: getWeekdayName(dayIndex),
        focus: "Rest & recovery",
        exercises: [],
    }));
    trainingDays.forEach((dayIndex, sessionIndex) => {
        const session = sessions[Math.min(sessionIndex, sessions.length - 1)];
        plan[dayIndex] = {
            day: getWeekdayName(dayIndex),
            focus: session.focus,
            exercises: choose(session.categories, sessionIndex),
        };
    });
    return plan;
}
/** Keep coach plans aligned with the exact weekday focus and template shown in Train. */
function generateScheduledWorkoutSplit(trainingDays, level, mode) {
    const generated = generateWorkoutSplit(trainingDays, level, mode);
    let savedWorkouts = [];
    try {
        const raw = localStorage.getItem("gym_workouts");
        if (raw)
            savedWorkouts = JSON.parse(raw);
    }
    catch {
        // A damaged optional custom-workout list should not stop the coach from replying.
    }
    return generated.map((dayPlan, weekday) => {
        const schedule = getScheduledWorkout(trainingDays, weekday, mode);
        if (!schedule)
            return { ...dayPlan, focus: "Rest & recovery", exercises: [] };
        const template = getTemplateForScheduledWorkout(schedule, workoutTemplates, mode);
        if (!template)
            return { ...dayPlan, focus: schedule.focus };
        const custom = savedWorkouts.find(workout => workout.id === `template-${schedule.templateId}` && workout.mode === mode);
        const exercises = custom?.exercises?.length ? custom.exercises : template.exercises;
        const isCardio = custom?.type === "Cardio" || template.type === "Cardio";
        return {
            day: dayPlan.day,
            focus: schedule.focus,
            exercises: exercises.map(exercise => exercise.durationMinutes != null || isCardio
                ? `${exercise.name} ${exercise.sets}×${exercise.durationMinutes ?? exercise.reps} min`
                : `${exercise.name} ${exercise.sets}×${exercise.reps || 10} reps`),
        };
    });
}
function generateNutritionTips(profile, protein, carbs, calories) {
    const tips = [];
    const { dietType, dailyProteinIntake, waterIntake } = profile;
    if (dailyProteinIntake && dailyProteinIntake < protein) {
        tips.push(`You're eating ${dailyProteinIntake}g protein but need ${protein}g. Increase by ${protein - dailyProteinIntake}g daily.`);
    }
    if (dietType === "veg") {
        tips.push("Focus on paneer (25g/100g), Greek yogurt, lentils, and soy chunks for protein.");
    }
    else if (dietType === "vegan") {
        tips.push("Get protein from tofu, tempeh, soy chunks, lentils, and quinoa.");
    }
    else {
        tips.push("Chicken breast (31g/100g), eggs (6g each), and fish are your best protein sources.");
    }
    if (waterIntake)
        tips.push(`Your profile says about ${waterIntake} L/day. Water needs vary with heat, activity, and health; use thirst and qualified guidance if you have fluid restrictions.`);
    tips.push(`Daily target: ${calories} kcal = ${protein}g protein + ${carbs}g carbs + calculated fats.`);
    return tips;
}
function generateHabitSuggestions(profile) {
    const habits = [];
    const { goal, sleepHours, waterIntake } = profile;
    habits.push("🏋️ Follow a workout plan that fits your schedule and recovery");
    habits.push("🍳 Keep a few regular meals or snacks easy to reach");
    if (sleepHours && sleepHours < 7) {
        habits.push(`😴 Your profile lists ${sleepHours}h of sleep. A consistent wind-down can help; sleep needs vary by age and person.`);
    }
    else {
        habits.push("😴 Keep a consistent sleep routine when possible; sleep needs vary by age and person");
    }
    if (goal?.toLowerCase().includes("loss")) {
        habits.push("🚶 Add comfortable daily movement gradually, if it fits your life");
        habits.push("🥗 Build meals around familiar foods and portions you can sustain");
    }
    else if (goal?.toLowerCase().includes("gain") || goal?.toLowerCase().includes("build muscle")) {
        habits.push("🍌 If you want gradual gain, add a manageable snack or slightly larger portion to regular meals");
        habits.push("📈 Compare body-weight averages across several weeks, not day-to-day changes");
    }
    if (waterIntake) {
        habits.push(`💧 Your profile currently lists about ${waterIntake} L/day; needs vary with activity, climate, and health`);
    }
    return habits;
}
function generateMilestones(goal, level) {
    if (goal?.toLowerCase().includes("loss")) {
        return [
            "Keep the saved training schedule and recovery days realistic.",
            "Build enjoyable movement gradually, based on how your week feels.",
            "Keep regular meals and use portions that feel satisfying.",
            "Review longer-term trends with a qualified professional if you have health concerns.",
        ];
    }
    if (goal?.toLowerCase().includes("gain")) {
        return [
            "Record the sets and reps you complete on your scheduled training days.",
            "Only add a rep or the smallest load increase when your current work feels controlled.",
            "Include familiar protein foods that fit your diet and appetite.",
            "Review several weeks of training and measurements rather than one weigh-in.",
        ];
    }
    return [
        `${level === "Beginner" ? "Start with" : "Follow"} the training days saved in your schedule and keep its rest days.`,
        "Record completed exercises and loads so the next session can use real progress.",
        "Log food only when useful; totals are estimates and don't need to be perfect.",
        "Review how the routine feels before changing volume or targets.",
    ];
}
export function getInsightFromUsage(profile) {
    const events = usageAnalytics.getRecent(7);
    const state = getUserState(profile);
    const insights = [];
    // Screen visit counts
    const screenCounts = {};
    const actionCounts = {};
    const personaChats = {};
    const hourBuckets = new Array(24).fill(0);
    events.forEach((e) => {
        screenCounts[e.screen] = (screenCounts[e.screen] || 0) + 1;
        actionCounts[e.action] = (actionCounts[e.action] || 0) + 1;
        if (e.action === "chat_message" && e.meta?.persona) {
            const p = String(e.meta.persona);
            personaChats[p] = (personaChats[p] || 0) + 1;
        }
        hourBuckets[new Date(e.ts).getHours()]++;
    });
    const gymVisits = screenCounts["gym"] || 0;
    const workoutLogs = actionCounts["workout_logged"] || 0;
    if (gymVisits >= 5 && workoutLogs === 0) {
        insights.push({
            text: `You opened Train ${gymVisits} times this week, but no workout is saved in the activity log. If you did train, check whether the session was saved; a planned rest day is fine.`,
            tone: "info",
        });
    }
    else if (workoutLogs > 0) {
        insights.push({
            text: `${workoutLogs} workout${workoutLogs === 1 ? " is" : "s are"} saved this week. Use your schedule and recovery to decide what comes next.`,
            tone: "positive",
        });
    }
    const topPersona = Object.entries(personaChats).sort((a, b) => b[1] - a[1])[0];
    if (topPersona && topPersona[1] >= 3) {
        const name = topPersona[0].replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        insights.push({
            text: `You opened ${name} ${topPersona[1]} times this week. If a suggestion was useful, you can keep it as a goal in Growth.`,
            tone: "info",
        });
    }
    // Active time of day
    const peakHour = hourBuckets.indexOf(Math.max(...hourBuckets));
    if (events.length >= 10) {
        const slot = peakHour < 12 ? "mornings" : peakHour < 17 ? "afternoons" : peakHour < 21 ? "evenings" : "late nights";
        insights.push({
            text: `Your app activity is highest in the ${slot}. If reminders help, that may be a convenient time for them.`,
            tone: "info",
        });
    }
    // Real data-driven fallback
    if (state.proteinTarget > 0 && state.proteinToday < state.proteinTarget * 0.5) {
        insights.push({
            text: `Your food and label logs show ${state.proteinToday} g protein so far against the app's broad ${state.proteinTarget} g guide. The log may be incomplete; use this as context, not a requirement.`,
            tone: "info",
        });
    }
    if (state.streak >= 3) {
        insights.push({
            text: `Your longest saved habit streak is ${state.streak} days. A missed day doesn't erase the work you've already done.`,
            tone: "positive",
        });
    }
    if (insights.length === 0) {
        insights.push({
            text: "Start tracking habits, workouts, and meals — I'll surface real insights here.",
            tone: "info",
        });
    }
    return insights.slice(0, 4);
}
