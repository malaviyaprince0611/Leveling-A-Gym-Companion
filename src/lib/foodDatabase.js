import { runPythonCore } from "@/lib/pythonRuntime";

/** Nutrition catalog and estimates are owned by Python; this module is a UI adapter. */
export function getLocalDateKey(date = new Date()) {
    return runPythonCore("localDateKey", { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() });
}

export const normalizeFoodEntries = (entries, today = getLocalDateKey()) => runPythonCore("normalizeFoodEntries", { entries, today });
export const getNutritionEntries = () => runPythonCore("nutritionEntries");
export const detectNutrition = (foodName, quantity) => runPythonCore("detectFoodNutrition", { name: foodName, quantity });
export const isFoodCompatibleWithDiet = (foodDiets, dietType) => runPythonCore("foodCompatible", { foodDiets, dietType });
export const isFoodAllowedForDiet = (foodName, dietType) => runPythonCore("foodAllowed", { foodName, dietType });
export const getFoodsForDiet = dietType => runPythonCore("foodsForDiet", { dietType });
export const getFoodCatalog = () => runPythonCore("foodCatalog");
export const getNutritionAdvice = (currentProtein, targetProtein, currentCarbs, targetCarbs, dietType) => runPythonCore("nutritionAdvice", { currentProtein, targetProtein, currentCarbs, targetCarbs, dietType });
export const calculateProteinTarget = (weight, level) => runPythonCore("calculateProteinTarget", { weight, level });
