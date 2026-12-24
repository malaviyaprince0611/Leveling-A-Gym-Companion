import { runPythonCore, runPythonDatabase } from "@/lib/pythonRuntime";
export const TRAINING_FOCUS_KEY = "training_focus_by_day_v1";
export const getTrainingFocusMap = () => runPythonDatabase("trainingSchedule", "getFocusMap");
export const saveTrainingFocus = (day, focus) => runPythonDatabase("trainingSchedule", "saveFocus", { day, focus });
/** Assigns a sensible sequence to selected training days; all unselected days are recovery days. */
export function getScheduledWorkout(trainingDays, weekday, mode) {
    const focusMap = getTrainingFocusMap();
    return runPythonCore("scheduledWorkout", { trainingDays, weekday, mode, override: focusMap[weekday] });
}
export function getTemplateForScheduledWorkout(schedule, templates, mode) {
    return runPythonCore("templateForSchedule", { schedule, templates, mode }) || undefined;
}
export function getNextTrainingDay(trainingDays, today) {
    return runPythonCore("nextTrainingDay", { days: trainingDays, today }) ?? undefined;
}
export function getScheduleDayLabel(trainingDays, day, mode) {
    const workout = getScheduledWorkout(trainingDays, day, mode);
    return workout ? workout.focus : "Rest & recovery";
}
