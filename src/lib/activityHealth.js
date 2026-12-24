import { Capacitor } from "@capacitor/core";
import { Health } from "@capgo/capacitor-health";
import { wearableDB, wearableConnectionDB } from "@/lib/localDatabase";
import { runPythonCore } from "@/lib/pythonRuntime";
import { getLocalDateKey } from "@/lib/foodDatabase";
export const localDateKey = getLocalDateKey;
export const getTodayActivity = () => wearableDB.getForDate(localDateKey());
export const connectHealthData = async () => {
    const available = await Health.isAvailable();
    if (!available.available)
        throw new Error(available.reason || "Device health data is unavailable.");
    const platform = Capacitor.getPlatform() === "ios" ? "ios" : "android";
    // Health Connect has no exerciseTime aggregate; on Android use workout session durations.
    const readTypes = platform === "ios" ? ["steps", "calories", "exerciseTime", "workouts", "sleep"] : ["steps", "calories", "workouts", "sleep"];
    const authorization = await Health.requestAuthorization({ read: readTypes, write: [] });
    if (authorization.readAuthorized.length === 0)
        throw new Error("No activity permissions were granted. You can allow them later in device settings.");
    const today = localDateKey();
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    const dateRange = { startDate: startDate.toISOString(), endDate: endDate.toISOString(), bucket: "day", aggregation: "sum" };
    const granted = new Set(authorization.readAuthorized);
    const query = async (dataType) => {
        if (!granted.has(dataType))
            return undefined;
        try {
            const result = await Health.queryAggregated({ ...dateRange, dataType });
            return runPythonCore("healthData", { action: "sumSamples", samples: result.samples });
        }
        catch {
            return undefined;
        }
    };
    const [steps, activeCaloriesKcal, iosExerciseMinutes] = await Promise.all([
        query("steps"), query("calories"), query("exerciseTime"),
    ]);
    let sleepHours;
    if (granted.has("sleep")) {
        try {
            const nightStart = new Date(startDate);
            nightStart.setDate(nightStart.getDate() - 1);
            nightStart.setHours(18, 0, 0, 0);
            const sleepEnd = new Date();
            sleepEnd.setHours(12, 0, 0, 0);
            const samples = (await Health.readSamples({ dataType: "sleep", startDate: nightStart.toISOString(), endDate: sleepEnd.toISOString(), limit: 500 })).samples;
            sleepHours = runPythonCore("healthData", {
                action: "sleepDuration", samples,
                nightStart: nightStart.toISOString(), sleepEnd: sleepEnd.toISOString(),
            }) ?? undefined;
        }
        catch {
            // Sleep access is optional; keep steps, activity, and workout sync working if unavailable.
        }
    }
    let workoutSessions;
    let workoutMinutes;
    if (granted.has("workouts")) {
        try {
            const workouts = (await Health.queryWorkouts({ startDate: startDate.toISOString(), endDate: endDate.toISOString(), limit: 100 })).workouts;
            const summary = runPythonCore("healthData", { action: "workoutSummary", workouts });
            workoutSessions = summary.sessions;
            workoutMinutes = summary.minutes;
        }
        catch {
            workoutSessions = undefined;
        }
    }
    const stats = runPythonCore("healthData", {
        date: today,
        steps,
        activeCaloriesKcal,
        activeMinutes: iosExerciseMinutes ?? workoutMinutes,
        sleepHours,
        workoutSessions,
        source: platform === "ios" ? "healthkit" : "health-connect",
        updatedAt: new Date().toISOString(),
        action: "wearableStats",
    });
    wearableDB.save(stats);
    wearableConnectionDB.save({ platform, connectedAt: wearableConnectionDB.get()?.connectedAt || new Date().toISOString(), lastSyncAt: stats.updatedAt });
    return stats;
};
export const getEstimatedWorkoutCalories = (durationMinutes, weightKg, age) => {
    return runPythonCore("estimateWorkoutCalories", { durationMinutes, weightKg, age: age ?? 18 });
};
