import { beforeEach, describe, expect, it } from "vitest";
import { getAIResponse } from "@/lib/aiPlanEngine";
import { coachProviders } from "@/lib/offlineCoachProvider";
import { saveTrainingDays } from "@/lib/trainingSchedule";
const youth = { name: "Sam", age: 12, gender: "Other", height: 0, weight: 0, goal: "Healthy Growth", goalMode: "maintain", activityLevel: "Beginner", dietType: "veg", proteinGoal: 0, carbsGoal: 0, bodyType: "mesomorph" };
const adult = { name: "Alex", age: 28, gender: "Other", height: 175, weight: 80, goal: "Build strength", goalMode: "maintain", activityLevel: "Beginner", dietType: "veg", proteinGoal: 0, carbsGoal: 0, bodyType: "mesomorph" };
describe("offline coaches", () => {
    beforeEach(() => localStorage.clear());
    it("responds repeatedly to follow ups with conversation context", async () => {
        const first = await coachProviders.offline.reply({ message: "Give me a study plan", conversation: [], ageBand: "adult", locale: "en", personaId: "study-career", profileContext: null });
        const follow = await coachProviders.offline.reply({ message: "more", conversation: [{ role: "user", content: "Give me a study plan" }, { role: "assistant", content: first }], ageBand: "adult", locale: "en", personaId: "study-career", profileContext: null });
        expect(first.length).toBeGreaterThan(30);
        expect(follow.length).toBeGreaterThan(30);
    });
    it("keeps youth progress and nutrition advice age appropriate", () => {
        const review = getAIResponse("analyze my progress", youth);
        expect(review).toMatch(/workout/i);
        expect(review).not.toMatch(/BMI|calorie target|weight trend/i);
        const nutrition = getAIResponse("give me vegetarian protein foods", youth, "diet");
        expect(nutrition).toMatch(/paneer|tofu|dal|chana/i);
        expect(nutrition).not.toMatch(/calorie deficit/i);
    });
    it("uses the saved split and respects a saved rest day in gym advice", () => {
        saveTrainingDays([1, 2, 4, 6]);
        const week = getAIResponse("show my workout schedule this week", adult);
        expect(week).toMatch(/Upper body A|Upper body/);
        expect(week).toMatch(/Lower body/);
        expect(week).toMatch(/Rest & recovery/);
        const restDays = [0, 1, 2, 3, 4, 5, 6].filter(day => day !== new Date().getDay());
        saveTrainingDays(restDays);
        expect(getAIResponse("is today a rest day?", adult)).toMatch(/planned rest day/i);
    });
    it("answers exercise form questions from the movement catalog", () => {
        const reply = getAIResponse("How do I use the lat pulldown?", adult).toLowerCase();
        expect(reply).toContain("lat pulldown");
        expect(reply).toContain("pull the bar toward upper chest without swinging");
        expect(reply).toContain("primary: lats");
        expect(getAIResponse("How do I do squats?", adult)).toMatch(/lower hips back and down/i);
    });
    it("keeps vegetarian meal recommendations free of meat and eggs", () => {
        const reply = getAIResponse("Give me vegetarian high protein foods", adult, "diet").toLowerCase();
        expect(reply).toMatch(/paneer|tofu|dal|soy|chana/);
        expect(reply).not.toMatch(/chicken|fish|mutton|beef|pork|\beggs?\b/);
    });
    it("gives a friendly greeting without zero-denominator or zero-target stats", () => {
        const reply = getAIResponse("hey", adult);
        expect(reply).toMatch(/help with your training|what are you working on/i);
        expect(reply).not.toMatch(/0\/0|136\/0g|zero effort|app can't help/i);
    });
    it("answers starting-load and adult cardio questions with gradual guidance", () => {
        const load = getAIResponse("How do I choose a starting weight?", adult);
        expect(load).toMatch(/light load|smooth reps|smallest increase/i);
        expect(load).toMatch(/do not test a one-rep maximum/i);
        const cardio = getAIResponse("How much cardio should I do?", adult);
        expect(cardio).toMatch(/150–300 minutes|150-300 minutes/);
        expect(cardio).toMatch(/build up gradually/i);
    });
    it("does not recommend creatine to a youth user", () => {
        expect(getAIResponse("Should I take creatine?", youth)).toMatch(/don't recommend|do not recommend|teens/i);
    });
    it("keeps adult creatine answers limited to tracking, not dosing advice", () => {
        const reply = getAIResponse("Should I take creatine?", adult).toLowerCase();
        expect(reply).toMatch(/only records|only track/);
        expect(reply).not.toMatch(/5 ?g|loading dose|take .* daily/);
    });
});
