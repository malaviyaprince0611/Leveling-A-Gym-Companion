import { runPythonCore } from "@/lib/pythonRuntime";

/** All user-facing target calculations are owned by the offline Python policy engine. */
export function getCalorieGoalBlockReason(profile, goalMode) {
    return runPythonCore("calorieBlockReason", { profile, goalMode });
}
/** A transparent, broad adult estimate. Training experience is not used as a proxy for daily activity. */
export function getDailyCalorieGoal(profile, goalMode) {
    return runPythonCore("calorieGoal", { profile, goalMode });
}
export function getCalorieProgress(consumed, target) {
    return runPythonCore("calorieProgress", { consumed, target });
}
export function getProteinGoal(profile) {
    return runPythonCore("proteinGoal", { profile });
}
