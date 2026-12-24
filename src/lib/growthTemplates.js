import { runPythonCore } from "@/lib/pythonRuntime";

// Growth quests, goals, meal examples, and workout plans are Python-owned data.
const catalogs = runPythonCore("appCatalogs");
export const growthDomains = catalogs.growthDomains;
export const questTemplates = catalogs.questTemplates;
export const goalTemplates = catalogs.goalTemplates;
export const workoutTemplates = catalogs.workoutTemplates;
export const mealTemplates = catalogs.mealTemplates;
