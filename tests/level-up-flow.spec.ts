import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("auth_logged_in", "true");
    localStorage.setItem("auth_onboarded", "true");
    localStorage.setItem("user_profile", JSON.stringify({ name: "Alex", age: 20, gender: "Other", height: 0, weight: 0, goal: "Build healthy routines", activityLevel: "Beginner", dietType: "vegan", proteinGoal: 0, carbsGoal: 0 }));
  });
});

test("can complete a quest and create a goal in another life domain", async ({ page }) => {
  await page.goto("/growth");
  await expect(page.getByRole("heading", { name: "Choose your next level" })).toBeVisible();
  await page.getByRole("button", { name: "Complete Move for 10 minutes" }).click();
  await expect(page.getByRole("button", { name: "Move for 10 minutes completed" })).toBeDisabled();
  await page.getByRole("button", { name: /Money Habits/ }).click();
  await page.getByRole("button", { name: "Spend with intention" }).click();
  await expect(page.getByText("Spend with intention", { exact: true }).last()).toBeVisible();
});

test("diet filters and serving details are available in nutrition", async ({ page }) => {
  await page.goto("/nutrition");
  await expect(page.getByText(/Suitable for: .*vegan/).first()).toBeVisible();
  await page.getByPlaceholder("Search paneer, oats, salmon…").fill("tofu");
  await expect(page.getByText(/per 100 g reference serving|per 3.5 oz/).first()).toBeVisible();
  await expect(page.getByText("Suitable for: veg, vegan · estimate").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Log paneer" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Log chicken" })).toHaveCount(0);
});

test("omnivore profiles can browse plant foods and animal foods", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("user_profile", JSON.stringify({ name: "Alex", age: 20, gender: "Other", height: 0, weight: 0, goal: "Build healthy routines", activityLevel: "Beginner", dietType: "nonveg", proteinGoal: 0, carbsGoal: 0 }));
  });
  await page.goto("/nutrition");
  await expect(page.getByRole("button", { name: "Log paneer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Log chicken" })).toBeVisible();
});

test("Train links to Fuel instead of showing the food tracker, and System saves activity stats", async ({ page }) => {
  await page.goto("/gym");
  await expect(page.getByRole("heading", { name: "Nutrition Tracker" })).toHaveCount(0);
  await expect(page.getByText("Food tracking lives in Fuel")).toBeVisible();
  await page.goto("/");
  await page.getByText("Add or update today’s stats").click();
  await page.getByLabel("Steps").fill("7200");
  await page.getByLabel("Active minutes").fill("45");
  await page.getByRole("button", { name: "Save today’s stats" }).click();
  await expect(page.getByText("7,200", { exact: true })).toBeVisible();
  await expect(page.getByText("Today’s stats saved on this device.")).toBeVisible();
});

test("youth mode uses a family-friendly rank and avoids personal macro targets", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("user_profile", JSON.stringify({ name: "Sam", age: 12, gender: "Other", height: 0, weight: 0, goal: "Healthy Growth", activityLevel: "Beginner", dietType: "vegan", proteinGoal: 0, carbsGoal: 0 }));
  });
  await page.goto("/growth");
  await expect(page.getByText("Rookie Explorer")).toBeVisible();
  await page.goto("/nutrition");
  await expect(page.getByText("Individual calorie and macro targets are hidden in youth mode.")).toBeVisible();
  await expect(page.getByText("kcal logged")).toHaveCount(0);
});
