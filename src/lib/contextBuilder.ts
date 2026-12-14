import { getAgeBand } from "@/lib/growthTypes";
import { getFoodsForDiet, getLocalDateKey, getNutritionEntries } from "@/lib/foodDatabase";
import { exerciseDatabase } from "@/lib/exerciseDatabase";
import { getWorkoutHistory, getWeeklyStats } from "@/lib/workoutUtils";
import { getTodayActivity } from "@/lib/activityHealth";
import { chatDB, bodyStatsHistoryDB, getQuestPeriod, growthDB, habitDB, supplementDB } from "@/lib/localDatabase";
import { getPersona } from "@/lib/aiPersonas";
import type { CoachRequest, AgeBand, GrowthDomain } from "@/lib/growthTypes";
import type { UserProfile } from "@/contexts/AuthContext";
import { getTrainingDays, getTrainingMode, WEEKDAYS } from "@/lib/trainingSchedule";
import { getDailyCalorieGoal, getProteinGoal } from "@/lib/calorieGoals";
import { getScheduledWorkout } from "@/lib/trainingProgram";
import { questTemplates } from "@/lib/growthTemplates";

/**
 * Builds a comprehensive context object for coach requests, gathering relevant
 * app data sources: profile, training, fuel, activity, and preferences.
 *
 * This is used by the on-device coach and offline coach to ground responses
 * in the user's saved data while respecting diet preferences and privacy.
 */
export interface BuiltCoachContext {
  profileContext: UserProfile | null;
  ageBand: AgeBand;
  activityContext: string;
  recentWorkouts: string;
  nutritionSummary: string;
  bodyStats: string;
  preferences: string;
  growthContext: string;
  recentConversation: string;
}

export const buildCoachContext = (profile: UserProfile | null = null): BuiltCoachContext => {
  const ageBand: AgeBand = profile ? getAgeBand(profile.age) : "adult";

  // --- Training: recent sessions, exercises, duration, progress ---
  const workoutHistory = getWorkoutHistory();
  const weeklyStats = getWeeklyStats();
  const recentWorkouts = workoutHistory.length > 0
    ? `Recent sessions: ${workoutHistory
        .slice(-4)
        .map(l => {
          const completed = l.exercises.filter(exercise => exercise.completed || exercise.sets.length > 0);
          const summary = completed.slice(0, 5).map(exercise => {
            const knownLoads = exercise.sets.map(set => set.weight).filter(weight => weight > 0);
            if (l.type === "Cardio") return `${exercise.name}: ${exercise.durationMinutes ?? 0} min`;
            const reps = exercise.sets.reduce((sum, set) => sum + set.reps, 0) || exercise.targetSets * exercise.targetReps;
            return `${exercise.name}: ${exercise.sets.length || exercise.targetSets} sets, ${reps} reps${knownLoads.length ? `, up to ${Math.max(...knownLoads)} kg` : ", load not recorded"}`;
          }).join(", ");
          return `${l.workoutName} (${l.duration}min; ${summary || "no completed movements"})`;
        })
        .join("; ")}`
    : "No workout history yet.";

  const progressSummary = weeklyStats.workoutsCompleted > 0
    ? `Weekly progress: ${weeklyStats.workoutsCompleted} workouts, ${weeklyStats.totalVolume.toLocaleString()}kg total volume, ${weeklyStats.xpGained} XP gained.`
    : "Start training to track progress.";

  // --- Fuel: checked food logs, serving sizes, logged nutrition ---
  const nutritionLogs = getNutritionEntries().filter(food => food.checked);
  const dietType: "veg" | "nonveg" | "vegan" = profile?.dietType || "nonveg";
  const foodsForDiet = getFoodsForDiet(dietType);

  const todayFoodLogs = nutritionLogs.filter(food => food.date === getLocalDateKey());
  const todayCalories = todayFoodLogs.reduce((sum, food) => sum + (food.calories || 0), 0);
  const todayProtein = todayFoodLogs.reduce((sum, food) => sum + (food.protein || 0), 0);
  const todaySupplements = profile && profile.age >= 18 ? supplementDB.getByDate(getLocalDateKey()).filter(item => item.taken) : [];
  const supplementProtein = todaySupplements.filter(item => item.category === "protein").reduce((sum, item) => sum + (item.proteinGrams || 0), 0);
  const creatineLogged = todaySupplements.filter(item => item.category === "creatine").reduce((sum, item) => sum + (item.creatineGrams || 0), 0);
  const calorieGoal = getDailyCalorieGoal(profile);
  const proteinGoal = getProteinGoal(profile);
  const todayFuelSummary = calorieGoal
    ? `Today's estimated intake: ${Math.round(todayCalories)} / ${calorieGoal.targetCalories} kcal (${calorieGoal.mode} goal; ${calorieGoal.label}), ${Math.round(todayProtein + supplementProtein)} g logged protein from food and product-label protein grams${proteinGoal ? ` / ${proteinGoal} g broad guide` : ""}.`
    : profile && profile.age < 18
      ? "No calorie targets are used for users under 18."
      : "Add valid adult height and weight for an optional calorie estimate.";
  const supplementSummary = profile && profile.age >= 18 ? ` Supplement tracking today: ${supplementProtein} g protein from label${creatineLogged ? `; ${creatineLogged} g creatine (recorded, not a recommendation)` : ""}.` : "";
  const loggedFoodSummary = `${todayFuelSummary}${supplementSummary} ${nutritionLogs.length > 0
    ? `Logged meals (last 7 days): ${nutritionLogs
        .slice(-7)
        .map(f => `${f.name}: ${f.protein}g protein, ${f.calories}kcal`)
        .join("; ")}`
    : "No food logs yet."}`;

  // Use the catalog only as reference grounding; do not override logged values
  const nutritionCatalogRef = `Diet-compatible catalog (${dietType}): ${foodsForDiet
    .slice(0, 5)
    .map(f => `${f.name}: ${f.serving}, ~${f.protein}g protein, ~${f.calories}kcal (app estimate)`)
    .join("; ")}`;

  // --- Activity: steps, active minutes, device-reported active calories, workouts ---
  const todayActivity = getTodayActivity();
  const activitySource = todayActivity?.source || "manual";
  const activitySummary = todayActivity
    ? `Steps: ${todayActivity.steps ?? "not recorded"} | Exercise minutes: ${todayActivity.activeMinutes ?? "not recorded"} | Device-reported active calories: ${todayActivity.activeCaloriesKcal ?? "not recorded"} kcal | Workouts today: ${todayActivity.workoutSessions ?? "not recorded"} | Sleep from last night: ${todayActivity.sleepHours ?? "not recorded"} hours | Source: ${activitySource} | Last sync: ${todayActivity.updatedAt}`
    : "No wearable data synced today.";
  const todayKey = getLocalDateKey();
  const habits = habitDB.getAll();
  const positiveHabits = habits.filter(habit => !habit.isBad && habit.tab === "Good");
  const completedHabits = positiveHabits.filter(habit => habit.completionHistory?.includes(todayKey)).length;
  const habitSummary = `Positive habits checked today: ${completedHabits}/${positiveHabits.length}; best saved streak: ${positiveHabits.reduce((best, habit) => Math.max(best, habit.streak || 0), 0)} days.`;

  // --- Body stats history ---
  const bodyStatsEntries = bodyStatsHistoryDB.getAll();
  const validHeight = profile?.height && profile.height >= 120 && profile.height <= 230 ? profile.height : null;
  const validWeight = profile?.weight && profile.weight >= 30 && profile.weight <= 350 ? profile.weight : null;
  const bmi = ageBand === "adult" && validHeight && validWeight ? (validWeight / ((validHeight / 100) ** 2)).toFixed(1) : null;
  const priorWeight = bodyStatsEntries.length > 1 ? bodyStatsEntries[bodyStatsEntries.length - 2].weight : null;
  const bodyStatsSummary = ageBand !== "adult"
    ? "Body measurements are not used in youth coaching."
    : [
        `Current profile: ${validHeight ? `${validHeight} cm` : "height not saved"}, ${validWeight ? `${validWeight} kg` : "weight not saved"}`,
        bmi ? `BMI ${bmi} (screening estimate only, not a training target)` : "BMI unavailable",
        priorWeight !== null && validWeight !== null ? `Recent change: ${priorWeight} kg to ${validWeight} kg` : "A weight trend needs at least two dated entries",
        `History: ${bodyStatsEntries.slice(-4).map(entry => `${entry.date}: ${entry.weight} kg / ${entry.height} cm`).join("; ") || "none"}`,
        "Height is a profile measurement for adults, not a daily progress target.",
      ].join(" · ");

  // --- Preferences: equipment, schedule, units, other saved settings ---
  const trainingDays = getTrainingDays(profile?.gymFrequency || (profile?.activityLevel === "Beginner" ? 3 : profile?.activityLevel === "Advanced" ? 5 : 4));
  const todaySchedule = getScheduledWorkout(trainingDays, new Date().getDay(), getTrainingMode());
  const preferencesSummary = `Training mode: ${getTrainingMode()} | Training days: ${WEEKDAYS.filter(day => trainingDays.includes(day.index)).map(day => day.name).join(", ") || "none"} | Today's program: ${todaySchedule?.focus || "rest and recovery"} | Saved user goal: ${profile?.goal || "not set"} (${profile?.goalMode || "mode not set"}) | ${habitSummary}`;

  const growthState = growthDB.getState();
  const activeGoals = growthState.goals.filter(goal => !goal.completedAt);
  const recentQuestCompletions = growthState.completions.filter(item => {
    const age = Date.now() - new Date(item.completedAt).getTime();
    return age >= 0 && age <= 7 * 86400000;
  });
  const completedQuestKeys = new Set(growthState.completions.map(item => `${item.templateId}:${item.period}`));
  const questProgress = [...new Set(questTemplates.map(template => template.domain))].map(domain => {
    const available = questTemplates.filter(template => template.domain === domain && template.ageBands.includes(ageBand));
    const completed = available.filter(template => completedQuestKeys.has(`${template.id}:${getQuestPeriod(template.cadence)}`)).length;
    return `${domain}: ${completed}/${available.length} quests this period`;
  }).join("; ");
  const growthSummary = `Active goals: ${activeGoals.length ? activeGoals.slice(0, 8).map(goal => `${goal.domain} — ${goal.title} (${goal.cadence})`).join("; ") : "none saved"}. Quest completions last 7 days: ${recentQuestCompletions.length}. Current age-appropriate progress: ${questProgress || "not available"}.`;

  // --- Conversation history (last 4 entries, 250 chars each) ---
  const conversationHistory = chatDB.getMessages("default") || [];
  const recentConversation = conversationHistory
    .slice(-4)
    .map(item => `${item.role}: ${item.content.slice(0, 250)}`)
    .join("\n");

  const profileContext: UserProfile | null = profile ? { ...profile } : null;
  return {
    profileContext,
    ageBand,
    activityContext: activitySummary,
    recentWorkouts,
    nutritionSummary: loggedFoodSummary,
    bodyStats: bodyStatsSummary,
    preferences: preferencesSummary,
    growthContext: growthSummary,
    recentConversation,
  };
};

/**
 * Extracts a simplified context payload for the CoachRequest, pulling only
 * the fields relevant to grounded coaching answers.
 */
export const getCoachPayload = (profile: UserProfile | null = null): Partial<CoachRequest> => {
  const ctx = buildCoachContext(profile);

  return {
    ageBand: ctx.ageBand,
    profileContext: ctx.profileContext,
    activityContext: ctx.activityContext,
    recentWorkouts: ctx.recentWorkouts,
    nutritionSummary: ctx.nutritionSummary,
    bodyStats: ctx.bodyStats,
    preferences: ctx.preferences,
    growthContext: ctx.growthContext,
    recentConversation: ctx.recentConversation,
    locale: "en",
    personaId: "default",
    workoutMode: getTrainingMode(),
    message: "",
    conversation: [],
  };
};

/**
 * Grounds the coach prompt with diet-compatible food catalog and beginner
 * exercise catalog, prepended to the LLM prompt.
 */
export const buildGroundedPrompt = (
  message: string,
  ageBand: AgeBand,
  profileContext: UserProfile | null,
  activityContext: string
): string => {
  const dietType: "veg" | "nonveg" | "vegan" = profileContext?.dietType || "nonveg";
  const allFoodsForDiet = getFoodsForDiet(dietType);
  const foodCatalog = allFoodsForDiet
    .filter(food => food.protein >= 5)
    .slice(0, 7)
    .map(food => `${food.name}: ${food.serving}, ~${food.protein}g protein, ~${food.calories} kcal (app estimate)`).join("; ");

  const beginnerExercises = exerciseDatabase
    .filter(item => item.difficulty === "beginner")
    .slice(0, 7);
  const exerciseCatalog = beginnerExercises.map(item => `${item.name} (${item.equipment}; targets ${item.muscles.filter(m => m.level === "primary").map(m => m.name).join(", ")})`).join("; ");

  const prompt = [
    "You are a careful, practical beginner gym and nutrition coach. Work offline. Use short, clear answers. Do not diagnose, prescribe supplements, or create weight-loss/calorie restriction plans for minors. Respect the saved diet preference. Never treat estimated exercise calories as food allowance. The user's weight goal determines whether the food tracker shows a gradual-gain, maintenance, or modest-loss estimate; clearly label it as a broad estimate, never a prescription. Ground food names, servings, and nutrition numbers only in the food catalog below; label its numbers as app estimates. Ground exercise names and target muscles only in the exercise catalog. If data is missing, say so.",
    `Age band: ${ageBand}. Saved profile: ${profileContext ? `age: ${profileContext.age}, activityLevel: ${profileContext.activityLevel}, goal: ${profileContext.goal}, dietType: ${profileContext.dietType}, height: ${profileContext.height}cm, weight: ${profileContext.weight}kg` : null}.`,
    `Saved activity context: ${activityContext}`,
    `Diet-compatible food catalog (${dietType}): ${foodCatalog}`,
    `Beginner exercise catalog: ${exerciseCatalog}`,
    `User message: ${message.slice(0, 900)}`,
    "Coach:",
  ].join("\n\n");

  return prompt.slice(0, 6000);
};
