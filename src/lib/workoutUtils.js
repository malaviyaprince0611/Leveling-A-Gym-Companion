// Storage remains browser-owned; workout calculations and recommendations run in Python.
import { workoutLogDB } from "@/lib/localDatabase";
import { runPythonCore } from "@/lib/pythonRuntime";
import { getTrainingDays } from "@/lib/trainingSchedule";

export function getWorkoutHistory() {
    return runPythonCore("workoutHistory", { history: workoutLogDB.getAll() });
}

export function saveWorkoutLog(log) {
    const history = runPythonCore("saveWorkoutLog", { history: getWorkoutHistory(), log });
    workoutLogDB.save(history);
}

export function getPreviousPerformance(exerciseName) {
    return runPythonCore("previousPerformance", { history: getWorkoutHistory(), exerciseName });
}

export function getWeeklyStats() {
    return runPythonCore("weeklyWorkoutStats", { history: getWorkoutHistory(), now: new Date().toISOString() });
}

export function getStrengthProgress(exerciseName) {
    return runPythonCore("strengthProgress", { history: getWorkoutHistory(), exerciseName });
}

export function getAIWorkoutAnalysis(history) {
    return runPythonCore("workoutAnalysis", {
        history: history || getWorkoutHistory(),
        plannedDays: getTrainingDays().length,
        now: new Date().toISOString(),
    });
}

export function getMealSuggestions(currentProtein, targetProtein, currentCarbs, targetCarbs, dietType) {
    return runPythonCore("mealSuggestions", { currentProtein, targetProtein, currentCarbs, targetCarbs, dietType });
}

export function getRecoveryScore() {
    return runPythonCore("recoveryScore", { history: getWorkoutHistory(), now: new Date().toISOString() });
}
