import type { WorkoutTemplate } from "@/lib/growthTemplates";
import { WEEKDAYS } from "@/lib/trainingSchedule";

export interface ScheduledWorkout {
  isTrainingDay: boolean;
  sessionNumber: number;
  focus: string;
  templateId: string;
}
export type TrainingFocus = "auto" | "rest" | "mobility" | "conditioning" | "legs" | "shoulders" | "push" | "pull" | "upper" | "full";
export const TRAINING_FOCUS_KEY = "training_focus_by_day_v1";
export function getTrainingFocusMap(): Record<number, TrainingFocus> {
  try { return JSON.parse(localStorage.getItem(TRAINING_FOCUS_KEY) || "{}") as Record<number, TrainingFocus>; } catch { return {}; }
}
export function saveTrainingFocus(day: number, focus: TrainingFocus) {
  const map = getTrainingFocusMap();
  if (focus === "auto") delete map[day]; else map[day] = focus;
  localStorage.setItem(TRAINING_FOCUS_KEY, JSON.stringify(map));
  return map;
}

/** Assigns a sensible sequence to selected training days; all unselected days are recovery days. */
export function getScheduledWorkout(
  trainingDays: number[],
  weekday: number,
  mode: "home" | "gym",
): ScheduledWorkout | null {
  const focusMap = getTrainingFocusMap();
  const override = focusMap[weekday];
  if (override === "rest") return null;
  const orderedDays = WEEKDAYS.filter(day => trainingDays.includes(day.index)).map(day => day.index);
  const sessionNumber = orderedDays.findIndex(day => day === weekday);
  if (override && override !== "auto" && !trainingDays.includes(weekday)) return null;
  if (sessionNumber < 0) return null;

  const ids = mode === "home" ? {
    fullA: "home-full-beginner", fullB: "home-full-beginner-b", fullC: "home-full-beginner-c", upperA: "home-upper-a", lowerA: "home-lower-a",
    upperB: "home-upper-b", lowerB: "home-lower-b", push: "home-push", pull: "home-pull", legs: "home-legs", conditioning: "home-conditioning",
  } : {
    fullA: "gym-full-a", fullB: "gym-full-b", fullC: "gym-full-c", upperA: "gym-upper", lowerA: "gym-lower",
    upperB: "gym-upper-b", lowerB: "gym-lower-b", push: "gym-push", pull: "gym-pull", legs: "gym-legs", conditioning: "gym-conditioning",
  };
  if (override && override !== "auto") {
    const overrideInfo: Record<Exclude<TrainingFocus, "auto" | "rest">, { focus: string; id: string }> = {
      mobility: { focus: "Mobility & recovery", id: ids.conditioning },
      conditioning: { focus: "Conditioning & mobility", id: ids.conditioning },
      legs: { focus: "Legs · quads, hips & calves", id: ids.legs },
      shoulders: { focus: "Shoulders & arms", id: ids.upperB },
      push: { focus: "Push · chest, shoulders & triceps", id: ids.push },
      pull: { focus: "Pull · back & biceps", id: ids.pull },
      upper: { focus: "Upper body", id: ids.upperA },
      full: { focus: "Full body", id: ids.fullA },
    };
    const item = overrideInfo[override];
    return { isTrainingDay: true, sessionNumber, focus: item.focus, templateId: item.id };
  }
  let sessions: Array<{ focus: string; id: string }>;
  if (orderedDays.length <= 3) {
    sessions = [
      { focus: "Full body A", id: ids.fullA },
      { focus: "Full body B", id: ids.fullB },
      { focus: "Full body C", id: ids.fullC },
    ];
  } else if (orderedDays.length === 4) {
    sessions = [
      { focus: "Upper body A · chest, back & shoulders", id: ids.upperA },
      { focus: "Lower body A · legs & hips", id: ids.lowerA },
      { focus: "Upper body B · shoulders & arms", id: ids.upperB },
      { focus: "Lower body B · legs & posterior chain", id: ids.lowerB },
    ];
  } else {
    sessions = orderedDays.length === 5 ? [
      { focus: "Push · chest, shoulders & triceps", id: ids.push },
      { focus: "Pull · back & biceps", id: ids.pull },
      { focus: "Legs · quads, hips & calves", id: ids.legs },
      { focus: "Upper body · lighter technique", id: ids.upperB },
      { focus: "Conditioning & mobility", id: ids.conditioning },
    ] : [
      { focus: "Push · chest, shoulders & triceps", id: ids.push },
      { focus: "Pull · back & biceps", id: ids.pull },
      { focus: "Legs · quads, hips & calves", id: ids.legs },
      { focus: "Push · lighter technique", id: ids.push },
      { focus: "Pull · lighter technique", id: ids.pull },
      { focus: "Conditioning & mobility", id: ids.conditioning },
    ];
  }

  const session = sessions[sessionNumber];
  if (!session) return null;
  return { isTrainingDay: true, sessionNumber, focus: session.focus, templateId: session.id };
}

export function getTemplateForScheduledWorkout(
  schedule: ScheduledWorkout | null,
  templates: WorkoutTemplate[],
  mode: "home" | "gym",
): WorkoutTemplate | undefined {
  if (!schedule) return undefined;
  return templates.find(template => template.id === schedule.templateId && template.mode === mode)
    || templates.find(template => template.mode === mode && template.level === "Beginner" && template.focus.toLowerCase().includes("full body"));
}

export function getNextTrainingDay(trainingDays: number[], today: number): number | undefined {
  return Array.from({ length: 7 }, (_, offset) => (today + offset + 1) % 7)
    .find(day => trainingDays.includes(day));
}

export function getScheduleDayLabel(trainingDays: number[], day: number, mode: "home" | "gym"): string {
  const workout = getScheduledWorkout(trainingDays, day, mode);
  return workout ? workout.focus : "Rest & recovery";
}
