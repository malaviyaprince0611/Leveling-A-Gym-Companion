import { Capacitor } from "@capacitor/core";
import { Health } from "@capgo/capacitor-health";
import { wearableDB, wearableConnectionDB } from "@/lib/localDatabase";
export const localDateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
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
            return (await Health.queryAggregated({ ...dateRange, dataType })).samples.reduce((sum, item) => sum + (Number.isFinite(item.value) ? item.value : 0), 0);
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
            const intervals = samples.flatMap(sample => {
                const parts = sample.stages?.length
                    ? sample.stages.filter(stage => !["awake", "inBed"].includes(stage.stage)).map(stage => ({ startDate: stage.startDate, endDate: stage.endDate }))
                    : sample.sleepState && ["awake", "inBed"].includes(sample.sleepState)
                        ? []
                        : [{ startDate: sample.startDate, endDate: sample.endDate }];
                return parts.map(part => ({ start: Math.max(nightStart.getTime(), Date.parse(part.startDate)), end: Math.min(sleepEnd.getTime(), Date.parse(part.endDate)) }))
                    .filter(part => Number.isFinite(part.start) && Number.isFinite(part.end) && part.end > part.start);
            }).sort((a, b) => a.start - b.start);
            // Merge overlaps because Apple Health / Health Connect can contain duplicate intervals from multiple devices.
            let minutes = 0;
            let intervalStart = 0;
            let intervalEnd = 0;
            for (const interval of intervals) {
                if (!intervalEnd || interval.start > intervalEnd) {
                    if (intervalEnd)
                        minutes += (intervalEnd - intervalStart) / 60000;
                    intervalStart = interval.start;
                    intervalEnd = interval.end;
                }
                else
                    intervalEnd = Math.max(intervalEnd, interval.end);
            }
            if (intervalEnd)
                minutes += (intervalEnd - intervalStart) / 60000;
            if (minutes >= 60 && minutes <= 16 * 60)
                sleepHours = Math.round(minutes / 60 * 10) / 10;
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
            workoutSessions = workouts.length;
            workoutMinutes = workouts.reduce((sum, workout) => sum + Math.max(0, workout.duration), 0) / 60;
        }
        catch {
            workoutSessions = undefined;
        }
    }
    const stats = {
        date: today,
        ...(steps !== undefined ? { steps: Math.round(steps) } : {}),
        ...(activeCaloriesKcal !== undefined ? { activeCaloriesKcal: Math.round(activeCaloriesKcal) } : {}),
        ...((iosExerciseMinutes ?? workoutMinutes) !== undefined ? { activeMinutes: Math.round((iosExerciseMinutes ?? workoutMinutes)) } : {}),
        ...(sleepHours !== undefined ? { sleepHours } : {}),
        ...(workoutSessions !== undefined ? { workoutSessions } : {}),
        source: platform === "ios" ? "healthkit" : "health-connect",
        updatedAt: new Date().toISOString(),
    };
    wearableDB.save(stats);
    wearableConnectionDB.save({ platform, connectedAt: wearableConnectionDB.get()?.connectedAt || new Date().toISOString(), lastSyncAt: stats.updatedAt });
    return stats;
};
export const getEstimatedWorkoutCalories = (durationMinutes, weightKg, age) => {
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || !weightKg || weightKg <= 0 || (age ?? 18) < 18)
        return null;
    // Broad 3.5–6 MET range for a mixed beginner resistance session, explicitly an estimate.
    const low = Math.round(3.5 * 3.5 * weightKg / 200 * durationMinutes);
    const high = Math.round(6 * 3.5 * weightKg / 200 * durationMinutes);
    return { low, high };
};
