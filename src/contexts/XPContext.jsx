import { createContext, useContext, useEffect, useState } from "react";
import { runPythonCore, runPythonDatabase } from "@/lib/pythonRuntime";

const XPContext = createContext(null);
const dateKey = () => {
    const today = new Date();
    return runPythonCore("localDateKey", { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() });
};

/** Python owns progression state, rewards, streaks and level calculations. */
export const XPProvider = ({ children }) => {
    const [state, setState] = useState(() => runPythonDatabase("xpState", "get"));
    const notify = (amount, type) => window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent("xp_change", { detail: { amount, type } }));
    }, 50);
    const apply = (eventType, values = {}) => {
        const result = runPythonDatabase("xpState", "apply", {
            eventType, timestamp: Date.now(), ...values,
        });
        setState(result.state);
        if (result.levelUp) window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent("levelup", { detail: { level: result.state.level } }));
        }, 100);
        const amount = result.state.events?.at(-1)?.xp || 0;
        notify(amount, eventType);
        return result.state;
    };

    useEffect(() => {
        const result = runPythonDatabase("xpState", "dailyLogin", { today: dateKey(), timestamp: Date.now() });
        setState(result.state);
        if (result.levelUp) window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent("levelup", { detail: { level: result.state.level } }));
        }, 100);
        if (result.loggedIn) notify(10, "daily_login");
    }, []);

    const addXP = (amount, type = "unknown") => apply("add", { amount, eventType: type });
    const completeHabit = streakDays => apply("habit_complete", { streakDays });
    const completeWorkout = (sets, reps, difficulty) => apply("workout_complete", { sets, reps, difficulty });
    const completeMission = () => apply("mission_complete");
    const missHabit = () => state;
    const penalizeBadHabit = habitName => apply("bad_habit", { habitName });
    const completePerfectDay = () => apply("perfect_day");
    const progress = runPythonCore("xpLevelProgress", { level: state.level, currentXP: state.currentXP });

    return <XPContext.Provider value={{ ...state, addXP, completeHabit, completeWorkout, completeMission,
        missHabit, completePerfectDay, penalizeBadHabit, ...progress }}>
      {children}
    </XPContext.Provider>;
};

export const useXP = () => {
    const ctx = useContext(XPContext);
    if (!ctx) throw new Error("useXP must be used within XPProvider");
    return ctx;
};
