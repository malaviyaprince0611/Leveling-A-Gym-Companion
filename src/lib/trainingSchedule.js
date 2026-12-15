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
const defaultDaysByFrequency = {
    1: [3],
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 6],
    5: [1, 2, 4, 5, 6],
    6: [1, 2, 3, 5, 6, 0],
};
export const getDefaultTrainingDays = (frequency = 3) => {
    const days = Math.max(1, Math.min(6, Math.round(frequency || 3)));
    return [...defaultDaysByFrequency[days]];
};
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
        const selected = new Set(parsed.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6));
        return WEEKDAYS.filter(day => selected.has(day.index)).map(day => day.index).slice(0, 6);
    }
    catch {
        return getDefaultTrainingDays(frequency);
    }
};
export const saveTrainingDays = (days) => {
    const safeDays = [...new Set(days.filter(day => Number.isInteger(day) && day >= 0 && day <= 6))]
        .sort((a, b) => WEEKDAYS.findIndex(day => day.index === a) - WEEKDAYS.findIndex(day => day.index === b))
        .slice(0, 6);
    if (typeof window !== "undefined")
        window.localStorage.setItem(TRAINING_DAYS_KEY, JSON.stringify(safeDays));
    return safeDays;
};
export const getTrainingMode = () => typeof window !== "undefined" && window.localStorage.getItem("workout_mode") === "home" ? "home" : "gym";
export const getWeekdayName = (dayIndex) => WEEKDAYS.find(day => day.index === dayIndex)?.name || "Today";
