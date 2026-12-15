import { beforeEach, describe, expect, it } from "vitest";
import { growthDB, getQuestPeriod, createLocalBackup, restoreLocalBackup, wearableDB } from "@/lib/localDatabase";
import { questTemplates } from "@/lib/growthTemplates";
import { getAgeBand } from "@/lib/growthTypes";
describe("offline growth system", () => {
    beforeEach(() => localStorage.clear());
    it("offers quests across all six growth domains and saves one completion per period", () => {
        expect(new Set(questTemplates.map(quest => quest.domain)).size).toBe(6);
        const quest = questTemplates.find(item => item.domain === "study-career");
        const date = new Date(2026, 9, 27, 12);
        expect(growthDB.completeQuest(quest, date)).toBe(true);
        expect(growthDB.completeQuest(quest, date)).toBe(false);
        expect(growthDB.isQuestComplete(quest, date)).toBe(true);
    });
    it("uses local calendar keys and Monday based weekly periods", () => {
        expect(getQuestPeriod("daily", new Date(2026, 9, 27))).toBe("2026-10-27");
        expect(getQuestPeriod("weekly", new Date(2026, 9, 27))).toBe("week-2026-10-26");
    });
    it("exports and restores browser-local data and rejects unrelated files", () => {
        localStorage.setItem("habits_v2", "[]");
        const backup = createLocalBackup();
        localStorage.setItem("test", "changed");
        restoreLocalBackup(backup);
        expect(localStorage.getItem("test")).toBeNull();
        expect(localStorage.getItem("habits_v2")).toBe("[]");
        expect(() => restoreLocalBackup({})).toThrow(/compatible/);
    });
    it("maps ages into family friendly experience bands", () => {
        expect([8, 15, 22].map(getAgeBand)).toEqual(["child", "teen", "adult"]);
    });
    it("saves manual wearable snapshots by local date", () => {
        wearableDB.save({ date: "2026-10-27", steps: 4200, activeMinutes: 30, source: "manual", updatedAt: "2026-10-27T12:00:00.000Z" });
        expect(wearableDB.getForDate("2026-10-27")?.steps).toBe(4200);
        wearableDB.save({ date: "2026-10-27", steps: 5000, source: "manual", updatedAt: "2026-10-27T13:00:00.000Z" });
        expect(wearableDB.getAll()).toHaveLength(1);
        expect(wearableDB.getForDate("2026-10-27")?.steps).toBe(5000);
    });
});
