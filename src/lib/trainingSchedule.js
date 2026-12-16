import { runPythonCore } from "@/lib/pythonRuntime";

export const TRAINING_DAYS_KEY = "training_days_v1";
export const WEEKDAYS = [
    { index: 1, short: "Mon", name: "Monday" },
    { index: 2, short: "Tue", name: "Tuesday" },
    { index: 3, short: "Wed", name: "Wednesday" },
    { index: 4, short: "Thu", name: "Thursday" },
    { index: 5, short: "Fri", name: "Friday" },
    { index: 6, short: "Sat", name: "Saturday" },
    { index: 0, short: "Sun", name: "Sunday" },
];
export const getDefaultTrainingDays = (frequency = 3) => runPythonCore("defaultTrainingDays", { frequency });
export const getTrainingDays = (frequency = 3) => {
    if (typeof window === "undefined")
        return getDefaultTrainingDays(frequency);
    try {
        const stored = window.localStorage.getItem(TRAINING_DAYS_KEY);
        if (stored === null)
            return getDefaultTrainingDays(frequency);
        const parsed = JSON.parse(stored);
        if (!Array.isArray(parsed))
            return getDefaultTrainingDays(frequency);
        return runPythonCore("trainingDays", { days: parsed, maximum: 6 });
    }
    catch {
        return getDefaultTrainingDays(frequency);
    }
};
export const saveTrainingDays = (days) => {
    const safeDays = runPythonCore("trainingDays", { days, maximum: 6 });
    if (typeof window !== "undefined")
        window.localStorage.setItem(TRAINING_DAYS_KEY, JSON.stringify(safeDays));
    return safeDays;
};
export const getTrainingMode = () => typeof window !== "undefined" && window.localStorage.getItem("workout_mode") === "home" ? "home" : "gym";
export const getWeekdayName = (dayIndex) => WEEKDAYS.find(day => day.index === dayIndex)?.name || "Today";
