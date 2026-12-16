// JavaScript collects browser-owned state; Python formats and analyzes the coach context.
import { getFoodsForDiet, getLocalDateKey, getNutritionEntries } from "@/lib/foodDatabase";
import { exerciseDatabase } from "@/lib/exerciseDatabase";
import { getWorkoutHistory, getWeeklyStats } from "@/lib/workoutUtils";
import { getTodayActivity } from "@/lib/activityHealth";
import { chatDB, bodyStatsHistoryDB, growthDB, habitDB, supplementDB } from "@/lib/localDatabase";
import { getTrainingDays, getTrainingMode } from "@/lib/trainingSchedule";
import { getScheduledWorkout } from "@/lib/trainingProgram";
import { questTemplates } from "@/lib/growthTemplates";
import { runPythonCore } from "@/lib/pythonRuntime";

export const buildCoachContext = (profile = null) => {
    const now = new Date();
    const today = getLocalDateKey(now);
    const trainingDays = getTrainingDays(profile?.gymFrequency || (profile?.activityLevel === "Beginner" ? 3 : profile?.activityLevel === "Advanced" ? 5 : 4));
    const trainingMode = getTrainingMode();
    return runPythonCore("buildCoachContext", {
        profile,
        today,
        now: now.toISOString(),
        workouts: getWorkoutHistory(),
        weeklyStats: getWeeklyStats(),
        foods: getNutritionEntries(),
        foodCatalogEntries: getFoodsForDiet(profile?.dietType || "nonveg"),
        supplements: supplementDB.getAll(),
        wearable: getTodayActivity(),
        habits: habitDB.getAll(),
        bodyStats: bodyStatsHistoryDB.getAll(),
        trainingDays,
        trainingMode,
        todaySchedule: getScheduledWorkout(trainingDays, now.getDay(), trainingMode),
        growth: growthDB.getState(),
        questTemplates,
        conversation: chatDB.getMessages("default") || [],
    });
};

/** Build the small context envelope consumed by the Python and local-model coaches. */
export const getCoachPayload = (profile = null) => ({
    ...buildCoachContext(profile),
    locale: "en",
    personaId: "default",
    workoutMode: getTrainingMode(),
    message: "",
    conversation: [],
});

/** Catalogs are data; Python composes the policy-grounded prompt. */
export const buildGroundedPrompt = (message, ageBand, profileContext, activityContext) =>
    runPythonCore("buildGroundedPrompt", {
        message,
        ageBand,
        profile: profileContext,
        activityContext,
        foods: getFoodsForDiet(profileContext?.dietType || "nonveg"),
        exercises: exerciseDatabase,
    });
