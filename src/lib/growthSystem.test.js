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
    it("exports only app data, preserves unrelated origin data, and rejects invalid backups", () => {
        localStorage.setItem("ld_habits_v2", "[]");
        localStorage.setItem("training_days_v1", "[1,3,5]");
        localStorage.setItem("on_device_model_path_v1", "device-model");
        localStorage.setItem("other_app_token", "keep-me");
        const backup = createLocalBackup();
        expect(backup.entries.other_app_token).toBeUndefined();
        expect(backup.entries.training_days_v1).toBe("[1,3,5]");
        localStorage.setItem("ld_habits_v2", "changed");
        restoreLocalBackup(backup);
        expect(localStorage.getItem("ld_habits_v2")).toBe("[]");
        expect(localStorage.getItem("other_app_token")).toBe("keep-me");
        expect(localStorage.getItem("on_device_model_path_v1")).toBe("device-model");
        expect(() => restoreLocalBackup({})).toThrow(/compatible/);
        expect(() => restoreLocalBackup({ ...backup, entries: { unrelated: "value" } })).toThrow(/invalid data entry/);
        expect(() => restoreLocalBackup({ ...backup, entries: { "ld_test": "x".repeat(10 * 1024 * 1024 + 1) } })).toThrow(/too large/);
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
