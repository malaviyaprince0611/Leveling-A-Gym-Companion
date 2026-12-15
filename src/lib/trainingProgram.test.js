import { describe, expect, it } from "vitest";
import { getNextTrainingDay, getScheduledWorkout, getTemplateForScheduledWorkout, saveTrainingFocus } from "@/lib/trainingProgram";
import { workoutTemplates } from "@/lib/growthTemplates";
describe("scheduled training program", () => {
    it("uses full-body rotation for up to three weekly sessions and leaves other days as recovery", () => {
        const days = [1, 3, 5];
        expect(getScheduledWorkout(days, 1, "gym")?.focus).toBe("Full body A");
        expect(getScheduledWorkout(days, 3, "gym")?.focus).toBe("Full body B");
        const finalSession = getScheduledWorkout(days, 5, "gym");
        expect(finalSession?.focus).toBe("Full body C");
        expect(getTemplateForScheduledWorkout(finalSession, workoutTemplates, "gym")?.id).toBe("gym-full-c");
        expect(getScheduledWorkout(days, 2, "gym")).toBeNull();
    });
    it("maps four selected days to upper/lower sessions with shoulders included", () => {
        const days = [1, 2, 4, 6];
        expect(getScheduledWorkout(days, 1, "gym")?.focus).toContain("chest, back & shoulders");
        expect(getScheduledWorkout(days, 2, "gym")?.templateId).toBe("gym-lower");
        expect(getScheduledWorkout(days, 4, "gym")?.templateId).toBe("gym-upper-b");
        expect(getScheduledWorkout(days, 6, "gym")?.templateId).toBe("gym-lower-b");
    });
    it("uses push, pull, legs and lighter recovery-friendly work for five or six days", () => {
        expect(getScheduledWorkout([1, 2, 3, 4, 5], 1, "gym")?.focus).toContain("Push");
        expect(getScheduledWorkout([1, 2, 3, 4, 5], 3, "gym")?.focus).toContain("Legs");
        expect(getScheduledWorkout([1, 2, 3, 4, 5], 5, "gym")?.templateId).toBe("gym-conditioning");
        expect(getScheduledWorkout([1, 2, 3, 4, 5, 6], 6, "home")?.templateId).toBe("home-conditioning");
    });
    it("chooses equipment-matched templates and finds the next scheduled day without overriding rest", () => {
        const scheduled = getScheduledWorkout([2, 5], 5, "home");
        expect(getTemplateForScheduledWorkout(scheduled, workoutTemplates, "home")?.mode).toBe("home");
        expect(getNextTrainingDay([2, 5], 5)).toBe(2);
        expect(getNextTrainingDay([], 5)).toBeUndefined();
    });
    it("keeps an explicit shoulder session available in both workout modes", () => {
        expect(workoutTemplates.find(plan => plan.id === "gym-shoulder-basics")?.focus).toBe("Shoulders");
        expect(workoutTemplates.find(plan => plan.id === "home-upper-b")?.name).toMatch(/shoulder/i);
    });
    it("honors a user's weekday focus and explicit recovery day", () => {
        localStorage.removeItem("training_focus_by_day_v1");
        saveTrainingFocus(2, "conditioning");
        saveTrainingFocus(3, "rest");
        expect(getScheduledWorkout([1, 2, 4], 2, "gym")?.templateId).toBe("gym-conditioning");
        expect(getScheduledWorkout([1, 2, 4], 2, "gym")?.focus).toContain("Conditioning");
        expect(getScheduledWorkout([1, 2, 3, 4], 3, "gym")).toBeNull();
        localStorage.removeItem("training_focus_by_day_v1");
    });
});
