import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

interface XPEvent {
  type: string;
  xp: number;
  timestamp: number;
}

interface XPState {
  totalXP: number;
  currentXP: number;
  level: number;
  streak: number;
  lastLoginDate: string;
  habitsCompleted: number;
  workoutsCompleted: number;
  missionsCompleted: number;
  perfectDays: number;
  events: XPEvent[];
  dailyXPGained: number;
  dailyXPLost: number;
}

interface XPContextType extends XPState {
  addXP: (amount: number, type: string) => void;
  completeHabit: (streakDays: number) => void;
  completeWorkout: (sets: number, reps: number, difficulty: number) => void;
  completeMission: () => void;
  missHabit: () => void;
  completePerfectDay: () => void;
  penalizeBadHabit: (habitName: string) => void;
  requiredXP: number;
  xpProgress: number;
  xpToNextLevel: number;
}

const defaultState: XPState = {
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

const XPContext = createContext<XPContextType | null>(null);

const getRequiredXP = (level: number) => 100 * level;

// Penalty map for bad habits
const badHabitPenalties: Record<string, number> = {
  smoking: -40,
  "too much coffee": -15,
  doomscrolling: -25,
  "late sleep": -20,
  "junk food": -20,
  alcohol: -30,
};

const getBadHabitPenalty = (name: string): number => {
  const lower = name.toLowerCase();
  for (const [key, val] of Object.entries(badHabitPenalties)) {
    if (lower.includes(key)) return val;
  }
  return -10; // default penalty
};

export const XPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<XPState>(() => {
    try {
      const saved = localStorage.getItem("xp_state_v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        // Reset daily counters if new day
        const today = new Date().toDateString();
        if (parsed.lastLoginDate !== today) {
          parsed.dailyXPGained = 0;
          parsed.dailyXPLost = 0;
        }
        return { ...defaultState, ...parsed };
      }
    } catch {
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
        const updated = { ...prev, lastLoginDate: today, dailyXPGained: 0, dailyXPLost: 0 };
        return processXP(updated, 10, "daily_login");
      });
    }
  }, [state.lastLoginDate]);

  const dispatchXPNotification = (amount: number, type: string) => {
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent("xp_change", { detail: { amount, type } }));
    }, 50);
  };

  const processXP = (s: XPState, amount: number, type: string): XPState => {
    let newCurrentXP = s.currentXP + amount;
    let newLevel = s.level;
    const newTotalXP = s.totalXP + Math.max(0, amount);

    // Track daily gains/losses
    let dailyXPGained = s.dailyXPGained;
    let dailyXPLost = s.dailyXPLost;
    if (amount > 0) dailyXPGained += amount;
    if (amount < 0) dailyXPLost += Math.abs(amount);

    // Level up loop
    let required = getRequiredXP(newLevel);
    const startLevel = newLevel;
    while (newCurrentXP >= required) {
      newCurrentXP -= required;
      newLevel += 1;
      required = getRequiredXP(newLevel);
    }

    // Dispatch level-up event
    if (newLevel > startLevel) {
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("levelup", { detail: { level: newLevel } }));
      }, 100);
    }

    // Handle negative XP
    if (newCurrentXP < 0) newCurrentXP = 0;

    return {
      ...s,
      totalXP: newTotalXP,
      currentXP: newCurrentXP,
      level: newLevel,
      dailyXPGained,
      dailyXPLost,
      events: [...s.events.slice(-49), { type, xp: amount, timestamp: Date.now() }],
    };
  };

  const addXP = useCallback((amount: number, type: string) => {
    setState(prev => processXP(prev, amount, type));
    dispatchXPNotification(amount, type);
  }, []);

  const completeHabit = useCallback((streakDays: number) => {
    setState(prev => {
      let xp = 20;
      xp += 5 * streakDays;
      if (streakDays > 0 && streakDays % 7 === 0) xp += 50;
      const updated = { ...prev, habitsCompleted: prev.habitsCompleted + 1 };
      dispatchXPNotification(xp, "habit_complete");
      return processXP(updated, xp, "habit_complete");
    });
  }, []);

  const completeWorkout = useCallback((sets: number, reps: number, difficulty: number) => {
    setState(prev => {
      const xp = Math.round((sets * reps * difficulty) / 2);
      const clampedXP = Math.max(50, Math.min(150, xp));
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

  const penalizeBadHabit = useCallback((habitName: string) => {
    const penalty = getBadHabitPenalty(habitName);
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

  const requiredXP = getRequiredXP(state.level);
  const xpProgress = state.currentXP / requiredXP;
  const xpToNextLevel = requiredXP - state.currentXP;

  return (
    <XPContext.Provider
      value={{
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
      }}
    >
      {children}
    </XPContext.Provider>
  );
};

export const useXP = () => {
  const ctx = useContext(XPContext);
  if (!ctx) throw new Error("useXP must be used within XPProvider");
  return ctx;
};
