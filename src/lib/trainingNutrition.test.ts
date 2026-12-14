import { beforeEach, describe, expect, it } from "vitest";
import { getProteinGoal } from "@/lib/calorieGoals";
import { getSupplementTotals, supplementDB, type StoredSupplement } from "@/lib/localDatabase";
import type { UserProfile } from "@/contexts/AuthContext";

const profile: UserProfile = {
  name: "Alex", age: 28, gender: "Other", height: 175, weight: 80,
  goal: "Maintain", goalMode: "maintain", activityLevel: "Beginner", dietType: "veg",
  proteinGoal: 0, carbsGoal: 0,
};

describe("shared training nutrition data", () => {
  beforeEach(() => localStorage.clear());

  it("uses the same broad adult protein estimate as the plan goal and respects a saved goal", () => {
    expect(getProteinGoal(profile)).toBe(112);
    expect(getProteinGoal({ ...profile, goalMode: "loss" })).toBe(144);
    expect(getProteinGoal({ ...profile, proteinGoal: 125 })).toBe(125);
    expect(getProteinGoal({ ...profile, age: 16 })).toBeNull();
  });

  it("migrates legacy Train entries and shares them with Fuel by id", () => {
    const legacy: StoredSupplement = { id: "old-entry", name: "creatine", dosage: "1 scoop", time: "08:00", taken: true, date: "2026-12-06", category: "creatine" };
    localStorage.setItem("supplements_v2", JSON.stringify([legacy]));
    expect(supplementDB.getAll()).toHaveLength(1);
    supplementDB.add({ id: "protein-entry", name: "Protein supplement", dosage: "24 g protein", proteinGrams: 24, time: "09:00", taken: true, date: "2026-12-06", category: "protein" });
    expect(supplementDB.getAll().map(item => item.id)).toEqual(["old-entry", "protein-entry"]);
  });

  it("counts product-label protein only in protein totals and keeps creatine separate", () => {
    supplementDB.save([
      { id: "p1", name: "Protein", dosage: "24 g protein", proteinGrams: 24, time: "09:00", taken: true, date: "2026-12-06", category: "protein" },
      { id: "c1", name: "Creatine", dosage: "5 g creatine", creatineGrams: 5, time: "09:05", taken: true, date: "2026-12-06", category: "creatine" },
      { id: "p2", name: "Protein", dosage: "20 g protein", proteinGrams: 20, time: "10:00", taken: false, date: "2026-12-06", category: "protein" },
    ]);
    expect(getSupplementTotals("2026-12-06")).toEqual({ proteinGrams: 24, creatineGrams: 5 });
    expect(getSupplementTotals("2026-12-07")).toEqual({ proteinGrams: 0, creatineGrams: 0 });
  });
});
