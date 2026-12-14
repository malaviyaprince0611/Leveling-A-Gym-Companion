// Workout history and AI analysis utilities for the Gym system
import { getTrainingDays } from "@/lib/trainingSchedule";

export interface SetLog {
  reps: number;
  weight: number; // kg
}

export interface ExerciseLog {
  name: string;
  sets: SetLog[];
  targetSets: number;
  targetReps: number;
  restTime: number;
  /** Cardio duration is stored separately so minutes can never be treated as reps or lifting volume. */
  durationMinutes?: number;
  /** Whether the user marked this exercise complete in the simplified workout flow. */
  completed?: boolean;
}

export interface WorkoutLog {
  id: string;
  workoutName: string;
  date: string; // ISO string
  type?: "Strength" | "Cardio" | "Hybrid";
  exercises: ExerciseLog[];
  duration: number; // minutes
  xpEarned: number;
}

export interface WeeklyStats {
  workoutsCompleted: number;
  totalSets: number;
  totalVolume: number; // kg
  xpGained: number;
  avgWorkoutDuration: number;
  consistency: number; // percentage
  strongestLift: { name: string; weight: number } | null;
}

// Get workout history from localStorage
export function getWorkoutHistory(): WorkoutLog[] {
  try {
    const saved = localStorage.getItem("workout_history");
    const history: WorkoutLog[] = saved ? JSON.parse(saved) : [];
    return history.filter(log => log && Number.isFinite(Date.parse(log.date)))
      .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  } catch { return []; }
}

export function saveWorkoutLog(log: WorkoutLog) {
  const history = getWorkoutHistory();
  const next = [...history.filter(existing => existing.id !== log.id), log]
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  localStorage.setItem("workout_history", JSON.stringify(next));
}

// Get previous performance for an exercise
export function getPreviousPerformance(exerciseName: string): ExerciseLog | null {
  const history = getWorkoutHistory();
  for (let i = history.length - 1; i >= 0; i--) {
    const ex = history[i].exercises.find(
      e => e.name.toLowerCase() === exerciseName.toLowerCase()
    );
    if (ex && ex.sets.length > 0) return ex;
  }
  return null;
}

// Calculate weekly stats
export function getWeeklyStats(): WeeklyStats {
  const history = getWorkoutHistory();
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  const weekLogs = history.filter(l => {
    const loggedAt = new Date(l.date);
    return loggedAt >= weekAgo && loggedAt <= now;
  });
  
  let totalSets = 0;
  let totalVolume = 0;
  let totalXP = 0;
  let totalDuration = 0;
  let strongestLift: { name: string; weight: number } | null = null;
  
  for (const log of weekLogs) {
    totalXP += log.xpEarned;
    totalDuration += log.duration;
    for (const ex of log.exercises) {
      totalSets += ex.sets.length;
      for (const s of ex.sets) {
        const volume = s.weight * s.reps;
        totalVolume += volume;
        if (!strongestLift || s.weight > strongestLift.weight) {
          strongestLift = { name: ex.name, weight: s.weight };
        }
      }
    }
  }
  
  return {
    workoutsCompleted: weekLogs.length,
    totalSets,
    totalVolume: Math.round(totalVolume),
    xpGained: totalXP,
    avgWorkoutDuration: weekLogs.length > 0 ? Math.round(totalDuration / weekLogs.length) : 0,
    consistency: Math.round((weekLogs.length / 7) * 100),
    strongestLift,
  };
}

// Get strength progress for an exercise (compare last 2 sessions)
export function getStrengthProgress(exerciseName: string): { change: number; direction: "up" | "down" | "same" } {
  const history = getWorkoutHistory();
  const sessions: ExerciseLog[] = [];
  
  for (let i = history.length - 1; i >= 0 && sessions.length < 2; i--) {
    const ex = history[i].exercises.find(
      e => e.name.toLowerCase() === exerciseName.toLowerCase()
    );
    if (ex && ex.sets.length > 0) sessions.push(ex);
  }
  
  if (sessions.length < 2) return { change: 0, direction: "same" };

  const latestLoads = sessions[0].sets.map(s => s.weight).filter(weight => Number.isFinite(weight) && weight > 0);
  const previousLoads = sessions[1].sets.map(s => s.weight).filter(weight => Number.isFinite(weight) && weight > 0);
  if (latestLoads.length === 0 || previousLoads.length === 0) return { change: 0, direction: "same" };
  const latestMax = Math.max(...latestLoads);
  const prevMax = Math.max(...previousLoads);
  const change = latestMax - prevMax;
  
  return {
    change: Math.abs(change),
    direction: change > 0 ? "up" : change < 0 ? "down" : "same",
  };
}

// AI workout analysis based on real data
export function getAIWorkoutAnalysis(history: WorkoutLog[]): string[] {
  const insights: string[] = [];
  if (history.length === 0) {
    return ["Start your first workout to get personalized insights"];
  }
  
  const weekStats = getWeeklyStats();
  
  // Compare logged sessions to the user's chosen schedule instead of assuming
  // that five sessions is always better or prescribing a fixed weekly target.
  const plannedDays = getTrainingDays().length;
  if (plannedDays === 0) {
    insights.push("Your schedule is set to rest all week. Choose a training day whenever you want to restart.");
  } else if (weekStats.workoutsCompleted >= plannedDays) {
    insights.push(`You completed your ${plannedDays}-day weekly training schedule. Keep recovery days in the plan.`);
  } else {
    insights.push(`${weekStats.workoutsCompleted} of ${plannedDays} planned sessions logged this week. A missed day is okay; continue with the next scheduled session.`);
  }
  
  // Overtraining detection
  const last3Days = history.filter(l => {
    const d = new Date(l.date);
    return d >= new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) && d <= new Date();
  });
  if (last3Days.length >= 3) {
    insights.push("You logged 3 sessions in 3 days. Take a rest day if you feel run down, or avoid repeating the same hard muscle groups back-to-back.");
  }
  
  // Rep drop detection (last workout)
  const lastLog = history[history.length - 1];
  if (lastLog) {
    for (const ex of lastLog.exercises) {
      if (ex.sets.length >= 3) {
        const firstReps = ex.sets[0].reps;
        const lastReps = ex.sets[ex.sets.length - 1].reps;
        if (lastReps < firstReps * 0.6) {
          insights.push(`📉 Reps dropped on ${ex.name} — consider reducing weight`);
        }
      }
    }
  }
  
  // Volume tracking
  if (weekStats.totalVolume > 0) {
    insights.push(`📊 Weekly volume: ${weekStats.totalVolume.toLocaleString()}kg — ${weekStats.totalVolume > 5000 ? "solid work" : "room to grow"}`);
  }
  
  // Strength progress
  if (lastLog) {
    for (const ex of lastLog.exercises) {
      const progress = getStrengthProgress(ex.name);
      if (progress.direction === "up" && progress.change > 0) {
        insights.push(`🔥 +${progress.change}kg on ${ex.name} — strength increasing!`);
        break;
      }
    }
  }
  
  return insights.length > 0 ? insights : ["Keep training consistently for personalized insights"];
}

// Meal suggestions based on nutrition gaps
export function getMealSuggestions(
  currentProtein: number,
  targetProtein: number,
  currentCarbs: number,
  targetCarbs: number,
  dietType?: string
): string[] {
  const suggestions: string[] = [];
  const proteinGap = targetProtein - currentProtein;
  const carbsGap = targetCarbs - currentCarbs;
  
  if (proteinGap > 30) {
    if (dietType === "vegan") {
      suggestions.push(`About ${proteinGap}g protein left. Try tofu (150g ≈ 26g protein), soy chunks (40g dry ≈ 21g), or lentils with rice.`);
    } else if (dietType === "veg") {
      suggestions.push(`About ${proteinGap}g protein left. Try paneer (100g ≈ 19g protein), Greek yogurt (200g ≈ 20g), or soy chunks (40g dry ≈ 21g).`);
    } else {
      suggestions.push(`About ${proteinGap}g protein left. Try chicken breast (100g ≈ 31g protein), eggs (3 large ≈ 19g), or Greek yogurt (200g ≈ 20g).`);
    }
  } else if (proteinGap > 10) {
    if (dietType === "vegan") {
      suggestions.push(`Nearly there: about ${proteinGap}g protein left. A 100g tofu serving provides roughly 17g; pair it with a carb source if you need energy.`);
    } else if (dietType === "veg") {
      suggestions.push(`Nearly there: about ${proteinGap}g protein left. Try 100g paneer (about 19g) or 200g Greek yogurt (about 20g).`);
    } else {
      suggestions.push(`Nearly there: about ${proteinGap}g protein left. Try 2 eggs (about 13g) or 100g chicken breast (about 31g).`);
    }
  }
  
  if (carbsGap > 50) {
    suggestions.push(`Need ~${carbsGap}g carbs → add rice, oats, or sweet potato`);
  }
  
  if (proteinGap <= 0 && carbsGap <= 0) {
    suggestions.push("🎯 Daily nutrition targets met — great job!");
  }
  
  return suggestions;
}

// Recovery score (0-100)
export function getRecoveryScore(): { score: number; status: string; suggestion: string } {
  const history = getWorkoutHistory();
  const now = Date.now();
  
  const last48h = history.filter(l => now - new Date(l.date).getTime() < 48 * 60 * 60 * 1000);
  const last24h = history.filter(l => now - new Date(l.date).getTime() < 24 * 60 * 60 * 1000);
  
  let score = 100;
  if (last24h.length >= 1) score -= 30;
  if (last24h.length >= 2) score -= 25;
  if (last48h.length >= 3) score -= 20;
  
  // Volume penalty
  const recentVolume = last48h.reduce((a, l) => {
    return a + l.exercises.reduce((b, e) => b + e.sets.reduce((c, s) => c + s.weight * s.reps, 0), 0);
  }, 0);
  if (recentVolume > 10000) score -= 15;
  
  score = Math.max(0, Math.min(100, score));
  
  if (score >= 80) return { score, status: "Fully Recovered", suggestion: "Ready for high-intensity training" };
  if (score >= 50) return { score, status: "Moderate", suggestion: "Light workout recommended" };
  return { score, status: "Low Recovery", suggestion: "Rest day strongly recommended" };
}
