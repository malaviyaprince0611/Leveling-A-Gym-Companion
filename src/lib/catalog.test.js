import { describe, expect, it } from "vitest";
import { getFoodsForDiet, detectNutrition, isFoodAllowedForDiet } from "@/lib/foodDatabase";
import { exerciseDatabase, getExerciseInfo, getExercisesByCategory } from "@/lib/exerciseDatabase";
import { mealTemplates, workoutTemplates } from "@/lib/growthTemplates";
describe("food and movement catalogs", () => {
    it("has broad catalog coverage with serving basis and diet compatibility", () => {
        expect(getFoodsForDiet().length).toBeGreaterThanOrEqual(100);
        expect(mealTemplates.length).toBeGreaterThanOrEqual(14);
        expect(getFoodsForDiet("vegan").every(food => food.diet.includes("vegan"))).toBe(true);
        expect(getFoodsForDiet("veg").some(food => food.name.toLowerCase().includes("egg"))).toBe(false);
        expect(getFoodsForDiet("vegan").some(food => food.name.toLowerCase().includes("paneer"))).toBe(false);
        expect(getFoodsForDiet("nonveg").some(food => food.name === "paneer")).toBe(true);
        expect(getFoodsForDiet("nonveg").some(food => food.name === "chicken")).toBe(true);
        expect(isFoodAllowedForDiet("egg", "veg")).toBe(false);
        expect(isFoodAllowedForDiet("egg", "nonveg")).toBe(true);
        expect(isFoodAllowedForDiet("tofu", "vegan")).toBe(true);
        expect(getFoodsForDiet("vegan").every(food => food.servingBasis.length > 0)).toBe(true);
    });
    it("calculates standard serving estimates and converts imperial quantities", () => {
        expect(detectNutrition("egg", "2 pieces").protein).toBeCloseTo(12.6, 0);
        expect(detectNutrition("paneer", "100 g").protein).toBeCloseTo(18.9, 0);
        expect(detectNutrition("paneer", "3.5 oz").protein).toBeGreaterThan(15);
        const tofu = getFoodsForDiet("vegan").find(food => food.name === "tofu");
        expect(tofu?.serving).toBe("100 g");
        expect(detectNutrition("tofu", "100 g").calories).toBe(144);
    });
    it("maps exercise movement and muscles and provides twelve workout templates", () => {
        expect(exerciseDatabase.length).toBeGreaterThanOrEqual(40);
        expect(workoutTemplates.length).toBeGreaterThanOrEqual(12);
        expect(new Set(workoutTemplates.map(template => template.id)).size).toBe(workoutTemplates.length);
        expect(workoutTemplates.flatMap(template => template.exercises.map(item => item.name)).filter(name => !getExerciseInfo(name))).toEqual([]);
        const squat = getExerciseInfo("Goblet Squat");
        expect(squat?.animation).toBe("squat");
        expect(squat?.muscles.some(muscle => muscle.level === "primary")).toBe(true);
        expect(getExercisesByCategory("legs").every(exercise => exercise.category === "legs")).toBe(true);
        expect(new Set(exerciseDatabase.map(exercise => exercise.name.toLowerCase())).size).toBe(exerciseDatabase.length);
    });
});
