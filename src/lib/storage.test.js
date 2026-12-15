import { beforeEach, describe, expect, it } from "vitest";
import { chatDB } from "@/lib/localDatabase";
import { usageAnalytics } from "@/lib/usageAnalytics";
describe("local chat storage", () => {
    beforeEach(() => localStorage.clear());
    it("keeps persona histories separate and clears only the selected persona", () => {
        const quickBuddy = [{ id: "q1", role: "user", content: "Hello", timestamp: new Date().toISOString() }];
        const bulkCoach = [{ id: "b1", role: "assistant", content: "Lift", timestamp: new Date().toISOString() }];
        chatDB.saveMessages("quick-buddy", quickBuddy);
        chatDB.saveMessages("bulk-coach", bulkCoach);
        chatDB.clear("quick-buddy");
        expect(chatDB.getMessages("quick-buddy")).toEqual([]);
        expect(chatDB.getMessages("bulk-coach")).toEqual(bulkCoach);
        expect(chatDB.getLastMessage("bulk-coach")?.content).toBe("Lift");
    });
});
describe("usage analytics storage", () => {
    beforeEach(() => {
        localStorage.clear();
        usageAnalytics.clear();
    });
    it("records action metadata and returns recent events", () => {
        usageAnalytics.track("chat", "chat_message", { persona: "diet-coach", intent: "nutrition" });
        const [event] = usageAnalytics.getRecent(1);
        expect(event).toMatchObject({ screen: "chat", action: "chat_message", meta: { persona: "diet-coach", intent: "nutrition" } });
        expect(event.id).toBeTruthy();
        expect(event.ts).toBeTypeOf("number");
    });
    it("caps stored events at the configured maximum", () => {
        for (let i = 0; i < 510; i += 1)
            usageAnalytics.track("test", `action-${i}`);
        expect(usageAnalytics.getAll()).toHaveLength(500);
        expect(usageAnalytics.getAll()[0].action).toBe("action-10");
        expect(usageAnalytics.getAll()[499].action).toBe("action-509");
    });
});
