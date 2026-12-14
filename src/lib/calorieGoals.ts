import type { UserProfile } from "@/contexts/AuthContext";

export type CalorieGoalMode = "gain" | "maintain" | "loss";

export interface DailyCalorieGoal {
  maintenanceCalories: number;
  targetCalories: number;
  mode: CalorieGoalMode;
  label: string;
  adjustment: number;
}

/** Avoid app-generated macro targets when the adult BMI screening value is low. */
export function getCalorieGoalBlockReason(profile: UserProfile | null | undefined, goalMode?: CalorieGoalMode): string | null {
  if (!profile || profile.age < 18 || profile.weight < 30 || profile.weight > 350 || profile.height < 120 || profile.height > 230) return null;
  const mode: CalorieGoalMode = goalMode ||
    (/fat loss|weight loss|lose weight|cut/.test(profile.goal?.toLowerCase() || "") ? "loss" :
     /build muscle|muscle gain|gain weight|weight gain|bulk/.test(profile.goal?.toLowerCase() || "") ? "gain" :
     "maintain");
  const bmi = profile.weight / ((profile.height / 100) ** 2);
  return bmi < 18.5
    ? `${mode === "loss" ? "Weight-loss" : "Personalized"} calorie targets are hidden because your saved measurements fall below the standard adult BMI screening range. Please discuss nutrition goals with a qualified health professional.`
    : null;
}

/** A transparent, broad adult estimate. Training experience is not used as a proxy for daily activity. */
export function getDailyCalorieGoal(profile: UserProfile | null | undefined, goalMode?: CalorieGoalMode): DailyCalorieGoal | null {
  if (!profile || profile.age < 18 || profile.weight < 30 || profile.weight > 350 || profile.height < 120 || profile.height > 230) return null;

  const base = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age;
  // Mifflin-St Jeor: only apply sex adjustment when gender is explicitly set
  const sexAdjustment = profile.gender === "Female" ? -161 : profile.gender === "Male" ? 5 : 0;
  const maintenanceCalories = Math.round((base + sexAdjustment) * 1.4);

  // Use provided goalMode, fall back to parsing profile.goal
  const mode: CalorieGoalMode = goalMode ||
    (/fat loss|weight loss|lose weight|cut/.test(profile?.goal?.toLowerCase() || "") ? "loss" :
     /build muscle|muscle gain|gain weight|weight gain|bulk/.test(profile?.goal?.toLowerCase() || "") ? "gain" :
     "maintain");

  if (getCalorieGoalBlockReason(profile, mode)) return null;

  const adjustment = mode === "gain" ? 200 : mode === "loss" ? -250 : 0;
  const label = mode === "gain"
    ? "gradual gain estimate"
    : mode === "loss"
      ? "modest loss estimate"
      : "maintenance estimate";

  return { maintenanceCalories, targetCalories: maintenanceCalories + adjustment, mode, label, adjustment };
}

export function getCalorieProgress(consumed: number, target: number) {
  const safeConsumed = Math.max(0, Number.isFinite(consumed) ? consumed : 0);
  const safeTarget = Math.max(1, Number.isFinite(target) ? target : 1);
  return {
    percent: Math.min(100, Math.round(safeConsumed / safeTarget * 100)),
    remaining: Math.max(0, safeTarget - safeConsumed),
    over: Math.max(0, safeConsumed - safeTarget),
  };
}

export function getProteinGoal(profile: UserProfile | null | undefined): number | null {
  if (!profile || profile.age < 18 || profile.weight < 30 || profile.weight > 350) return null;
  if (getCalorieGoalBlockReason(profile)) return null;
  if (profile.proteinGoal >= 30 && profile.proteinGoal <= 300) return profile.proteinGoal;
  // Broad adult estimate within the 1.4–2.0 g/kg range used for active adults.
  // Goal-based settings align this number with the plan engine; user-entered goals win.
  const level: "Beginner" | "Intermediate" | "Advanced" = profile.activityLevel || "Intermediate";
  const goal = profile.goalMode || (/fat loss|weight loss|lose weight|cut/.test(profile.goal?.toLowerCase() || "") ? "loss" : /build muscle|muscle gain|gain weight|weight gain|bulk/.test(profile.goal?.toLowerCase() || "") ? "gain" : "maintain");
  const multipliers = { Beginner: 1.4, Intermediate: 1.6, Advanced: 1.8 };
  const multiplier = goal === "loss" ? 1.8 : goal === "gain" ? 1.6 : multipliers[level];
  return Math.round(Math.min(profile.weight * multiplier, 180));
}
