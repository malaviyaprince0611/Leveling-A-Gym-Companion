import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { runPythonCore } from "@/lib/pythonRuntime";
const defaultState = {
    totalXP: 0,
    currentXP: 0,
    level: 1,
    streak: 0,
    lastLoginDate: "",
    habitsCompleted: 0,
    workoutsCompleted: 0,
    missionsCompleted: 0,
    perfectDays: 0,
    events: [],
    dailyXPGained: 0,
    dailyXPLost: 0,
};
const XPContext = createContext(null);
const getXPProgress = state => runPythonCore("xpLevelProgress", { level: state.level, currentXP: state.currentXP });
export const XPProvider = ({ children }) => {
    const [state, setState] = useState(() => {
        try {
            const saved = localStorage.getItem("xp_state_v2");
            if (saved) {
                const parsed = JSON.parse(saved);
                return { ...defaultState, ...parsed };
            }
        }
        catch {
            // Start with a fresh progression state if saved data is unreadable.
        }
        return defaultState;
    });
    useEffect(() => {
        localStorage.setItem("xp_state_v2", JSON.stringify(state));
    }, [state]);
    // Daily login XP
    useEffect(() => {
        const today = new Date().toDateString();
        if (state.lastLoginDate !== today) {
            setState(prev => {
                const result = runPythonCore("beginDailyLogin", { state: prev, today, timestamp: Date.now() });
                if (result.levelUp) {
                    setTimeout(() => window.dispatchEvent(new CustomEvent("levelup", { detail: { level: result.state.level } })), 100);
                }
                return result.state;
            });
        }
    }, [state.lastLoginDate]);
    const dispatchXPNotification = (amount, type) => {
        setTimeout(() => {
            window.dispatchEvent(new CustomEvent("xp_change", { detail: { amount, type } }));
        }, 50);
    };
    const processXP = (s, amount, type) => {
        const result = runPythonCore("processXP", { state: s, amount, eventType: type, timestamp: Date.now() });
        if (result.levelUp) {
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent("levelup", { detail: { level: result.state.level } }));
            }, 100);
        }
        return result.state;
    };
    const addXP = useCallback((amount, type) => {
        setState(prev => processXP(prev, amount, type));
        dispatchXPNotification(amount, type);
    }, []);
    const completeHabit = useCallback((streakDays) => {
        setState(prev => {
            const xp = runPythonCore("habitXPReward", { streakDays });
            const updated = { ...prev, habitsCompleted: prev.habitsCompleted + 1 };
            dispatchXPNotification(xp, "habit_complete");
            return processXP(updated, xp, "habit_complete");
        });
    }, []);
    const completeWorkout = useCallback((sets, reps, difficulty) => {
        setState(prev => {
            const clampedXP = runPythonCore("workoutXPReward", { sets, reps, difficulty });
            const updated = { ...prev, workoutsCompleted: prev.workoutsCompleted + 1 };
            dispatchXPNotification(clampedXP, "workout_complete");
            return processXP(updated, clampedXP, "workout_complete");
        });
    }, []);
    const completeMission = useCallback(() => {
        setState(prev => {
            const updated = { ...prev, missionsCompleted: prev.missionsCompleted + 1 };
            dispatchXPNotification(100, "mission_complete");
            return processXP(updated, 100, "mission_complete");
        });
    }, []);
    const missHabit = useCallback(() => {
        setState(prev => processXP(prev, -5, "habit_missed"));
        dispatchXPNotification(-5, "habit_missed");
    }, []);
    const penalizeBadHabit = useCallback((habitName) => {
        const penalty = runPythonCore("badHabitPenalty", { name: habitName });
        setState(prev => processXP(prev, penalty, "bad_habit"));
        dispatchXPNotification(penalty, "bad_habit");
    }, []);
    const completePerfectDay = useCallback(() => {
        setState(prev => {
            const updated = { ...prev, perfectDays: prev.perfectDays + 1 };
            dispatchXPNotification(100, "perfect_day");
            return processXP(updated, 100, "perfect_day");
        });
    }, []);
    const { requiredXP, xpProgress, xpToNextLevel } = getXPProgress(state);
    return (<XPContext.Provider value={{
            ...state,
            addXP,
            completeHabit,
            completeWorkout,
            completeMission,
            missHabit,
            completePerfectDay,
            penalizeBadHabit,
            requiredXP,
            xpProgress,
            xpToNextLevel,
        }}>
      {children}
    </XPContext.Provider>);
};
export const useXP = () => {
    const ctx = useContext(XPContext);
    if (!ctx)
        throw new Error("useXP must be used within XPProvider");
    return ctx;
};
