// Auto-detection food nutrition database
// Values per standard serving or per 100g
import { nutritionDB } from "@/lib/localDatabase";

export interface FoodEntry {
  name: string;
  quantity: string;
  protein: number; // grams
  carbs: number; // grams
  checked: boolean;
  id: string;
  manualOverride?: boolean;
  calories?: number;
  fat?: number;
  date?: string;
  meal?: "Breakfast" | "Lunch" | "Dinner" | "Snack";
}

interface FoodNutrition {
  protein: number; // per unit/100g
  carbs: number;
  calories: number;
  fat: number;
  unit: string; // "piece", "100g", "cup", "glass"
  gramsPerUnit?: number;
  category: "protein-rich" | "carb-rich" | "balanced" | "other";
  diet: ("veg" | "nonveg" | "vegan")[];
}

const foodDB: Record<string, FoodNutrition> = {
  // Non-veg proteins
  egg: { protein: 6.3, carbs: 0.4, calories: 72, fat: 4.8, unit: "piece", gramsPerUnit: 50, category: "protein-rich", diet: ["nonveg"] },
  eggs: { protein: 6.3, carbs: 0.4, calories: 72, fat: 4.8, unit: "piece", gramsPerUnit: 50, category: "protein-rich", diet: ["nonveg"] },
  "egg white": { protein: 3.6, carbs: 0.2, calories: 17, fat: 0, unit: "piece", gramsPerUnit: 33, category: "protein-rich", diet: ["nonveg"] },
  chicken: { protein: 27, carbs: 0, calories: 165, fat: 3.6, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  "chicken breast": { protein: 31, carbs: 0, calories: 165, fat: 3.6, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  fish: { protein: 20, carbs: 0, calories: 125, fat: 4, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  salmon: { protein: 25, carbs: 0, calories: 208, fat: 13, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  tuna: { protein: 29, carbs: 0, calories: 132, fat: 1, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  shrimp: { protein: 24, carbs: 0, calories: 99, fat: 0.3, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  mutton: { protein: 25, carbs: 0, calories: 294, fat: 21, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  turkey: { protein: 29, carbs: 0, calories: 135, fat: 1.5, unit: "100g", category: "protein-rich", diet: ["nonveg"] },

  // Veg proteins (expanded for Indian diet with common quantities)
  paneer: { protein: 18.9, carbs: 2.4, calories: 265, fat: 20, unit: "g", gramsPerUnit: 100, category: "protein-rich", diet: ["veg"] },
  tofu: { protein: 17, carbs: 2, calories: 144, fat: 9, unit: "g", gramsPerUnit: 100, category: "protein-rich", diet: ["veg", "vegan"] },
  "soya chunks": { protein: 52, carbs: 33, calories: 345, fat: 0.5, unit: "g", gramsPerUnit: 100, category: "protein-rich", diet: ["veg", "vegan"] },
  "sattu": { protein: 22, carbs: 58, calories: 363, fat: 7, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  chana: { protein: 8.9, carbs: 27, calories: 164, fat: 2.6, unit: "g", gramsPerUnit: 100, category: "protein-rich", diet: ["veg", "vegan"] },
  "dried chana": { protein: 18, carbs: 49, calories: 321, fat: 4, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "roasted chana": { protein: 20, carbs: 60, calories: 380, fat: 6, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "chana dal": { protein: 8.9, carbs: 27, calories: 164, fat: 2.6, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  chickpeas: { protein: 8.9, carbs: 27, calories: 164, fat: 2.6, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "moong dal": { protein: 7, carbs: 19, calories: 105, fat: 0.4, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  moongSprouts: { protein: 3.7, carbs: 5.5, calories: 38, fat: 0.3, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  akrot: { protein: 4.4, carbs: 10, calories: 57, fat: 0.4, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "kidney beans": { protein: 8.7, carbs: 22.8, calories: 127, fat: 0.5, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  rajma: { protein: 8.7, carbs: 22.8, calories: 127, fat: 0.5, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "kidney bean curry": { protein: 7, carbs: 18, calories: 120, fat: 2.5, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "green peas": { protein: 5.4, carbs: 15, calories: 84, fat: 0.4, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  peas: { protein: 5.4, carbs: 15, calories: 84, fat: 0.4, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "chickpea flour (besan)": { protein: 22, carbs: 58, calories: 387, fat: 7, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "masoor dal": { protein: 9, carbs: 20, calories: 116, fat: 0.3, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "urad dal": { protein: 24, carbs: 44, calories: 347, fat: 1.4, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "mash dal": { protein: 23, carbs: 22, calories: 341, fat: 1.5, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  soybean: { protein: 36, carbs: 30, calories: 446, fat: 20, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "tempeh": { protein: 20, carbs: 8, calories: 192, fat: 11, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "seitan": { protein: 25, carbs: 14, calories: 143, fat: 2, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "edamame": { protein: 12, carbs: 9, calories: 121, fat: 5, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "soya chunks cooked": { protein: 16, carbs: 10, calories: 110, fat: 1, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "peanut butter": { protein: 25, carbs: 20, calories: 588, fat: 50, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  almonds: { protein: 21, carbs: 22, calories: 579, fat: 50, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  peanuts: { protein: 26, carbs: 16, calories: 567, fat: 49, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },

  // Dairy
  milk: { protein: 8, carbs: 12, calories: 149, fat: 8, unit: "glass", gramsPerUnit: 250, category: "balanced", diet: ["veg"] },
  "greek yogurt": { protein: 10, carbs: 4, calories: 59, fat: 0.4, unit: "100g", category: "protein-rich", diet: ["veg"] },
  yogurt: { protein: 5, carbs: 7, calories: 61, fat: 3.3, unit: "100g", category: "balanced", diet: ["veg"] },
  curd: { protein: 5, carbs: 7, calories: 61, fat: 3.3, unit: "100g", category: "balanced", diet: ["veg"] },
  cheese: { protein: 7, carbs: 1, calories: 113, fat: 9, unit: "piece", gramsPerUnit: 28, category: "protein-rich", diet: ["veg"] },
  "whey protein": { protein: 24, carbs: 3, calories: 120, fat: 2, unit: "scoop", gramsPerUnit: 30, category: "protein-rich", diet: ["veg"] },
  "protein powder": { protein: 24, carbs: 3, calories: 120, fat: 2, unit: "scoop", gramsPerUnit: 30, category: "protein-rich", diet: ["veg"] },
  "protein shake": { protein: 30, carbs: 5, calories: 160, fat: 3, unit: "glass", gramsPerUnit: 250, category: "protein-rich", diet: ["veg"] },
  "casein protein": { protein: 26, carbs: 3, calories: 130, fat: 1, unit: "scoop", gramsPerUnit: 30, category: "protein-rich", diet: ["veg"] },
  "mass gainer": { protein: 15, carbs: 75, calories: 400, fat: 5, unit: "scoop", gramsPerUnit: 100, category: "carb-rich", diet: ["veg"] },
  "bcaa": { protein: 5, carbs: 0, calories: 20, fat: 0, unit: "scoop", gramsPerUnit: 10, category: "protein-rich", diet: ["veg", "vegan"] },
  "creatine": { protein: 0, carbs: 0, calories: 0, fat: 0, unit: "scoop", gramsPerUnit: 5, category: "other", diet: ["veg", "vegan"] },
  "pre workout": { protein: 0, carbs: 5, calories: 20, fat: 0, unit: "scoop", gramsPerUnit: 10, category: "other", diet: ["veg"] },
  "plant protein": { protein: 22, carbs: 4, calories: 120, fat: 2, unit: "scoop", gramsPerUnit: 30, category: "protein-rich", diet: ["veg", "vegan"] },
  "isolate protein": { protein: 27, carbs: 1, calories: 120, fat: 0.5, unit: "scoop", gramsPerUnit: 30, category: "protein-rich", diet: ["veg"] },

  // Carbs
  rice: { protein: 2.7, carbs: 28, calories: 130, fat: 0.3, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  "brown rice": { protein: 2.6, carbs: 23, calories: 112, fat: 0.9, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  roti: { protein: 3, carbs: 18, calories: 104, fat: 3, unit: "piece", gramsPerUnit: 40, category: "carb-rich", diet: ["veg", "vegan"] },
  chapati: { protein: 3, carbs: 18, calories: 104, fat: 3, unit: "piece", gramsPerUnit: 40, category: "carb-rich", diet: ["veg", "vegan"] },
  bread: { protein: 3, carbs: 14, calories: 75, fat: 1, unit: "slice", gramsPerUnit: 30, category: "carb-rich", diet: ["veg", "vegan"] },
  oats: { protein: 13, carbs: 68, calories: 389, fat: 7, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  quinoa: { protein: 4.4, carbs: 21.3, calories: 120, fat: 1.9, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  poha: { protein: 2.5, carbs: 23.5, calories: 110, fat: 1, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  idli: { protein: 1.8, carbs: 12, calories: 58, fat: 0.2, unit: "piece", gramsPerUnit: 39, category: "carb-rich", diet: ["veg", "vegan"] },
  dosa: { protein: 3, carbs: 23, calories: 133, fat: 3, unit: "piece", gramsPerUnit: 80, category: "carb-rich", diet: ["veg", "vegan"] },
  pasta: { protein: 5, carbs: 31, calories: 157, fat: 1, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  noodles: { protein: 5, carbs: 25, calories: 138, fat: 2, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  potato: { protein: 2, carbs: 17, calories: 77, fat: 0.1, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  "sweet potato": { protein: 2, carbs: 20, calories: 86, fat: 0.1, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  banana: { protein: 1.3, carbs: 27, calories: 105, fat: 0.4, unit: "piece", gramsPerUnit: 118, category: "carb-rich", diet: ["veg", "vegan"] },
  apple: { protein: 0.5, carbs: 25, calories: 95, fat: 0.3, unit: "piece", gramsPerUnit: 182, category: "carb-rich", diet: ["veg", "vegan"] },

  // Other
  avocado: { protein: 2, carbs: 9, calories: 160, fat: 15, unit: "piece", gramsPerUnit: 100, category: "other", diet: ["veg", "vegan"] },
  broccoli: { protein: 3, carbs: 7, calories: 34, fat: 0.4, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  spinach: { protein: 3, carbs: 4, calories: 23, fat: 0.4, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  "mixed vegetables": { protein: 3, carbs: 12, calories: 65, fat: 0.5, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  orange: { protein: 1.2, carbs: 15, calories: 62, fat: 0.2, unit: "piece", category: "carb-rich", diet: ["veg", "vegan"] },
  // Additional Indian and global foods. Values are rough reference estimates;
  // packaged foods and recipes should be logged from their own labels.
  besan: { protein: 22, carbs: 58, calories: 387, fat: 7, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "moong sprouts": { protein: 3, carbs: 6, calories: 30, fat: 0.2, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  makhana: { protein: 9.7, carbs: 76.9, calories: 347, fat: 0.1, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  ragi: { protein: 7.3, carbs: 72, calories: 336, fat: 1.3, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  bajra: { protein: 11, carbs: 67, calories: 378, fat: 5, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  jowar: { protein: 11, carbs: 72, calories: 329, fat: 3.5, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  "black beans": { protein: 8.9, carbs: 23.7, calories: 132, fat: 0.5, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "pinto beans": { protein: 9, carbs: 27, calories: 143, fat: 0.7, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "white beans": { protein: 8.2, carbs: 21.5, calories: 114, fat: 0.6, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "cottage cheese": { protein: 11, carbs: 3.4, calories: 98, fat: 4.3, unit: "100g", category: "protein-rich", diet: ["veg"] },
  skyr: { protein: 11, carbs: 4, calories: 63, fat: 0.2, unit: "100g", category: "protein-rich", diet: ["veg"] },
  kefir: { protein: 3.5, carbs: 4.8, calories: 64, fat: 3.5, unit: "glass", gramsPerUnit: 250, category: "balanced", diet: ["veg"] },
  "soy milk": { protein: 3.3, carbs: 1.5, calories: 33, fat: 1.8, unit: "glass", gramsPerUnit: 250, category: "balanced", diet: ["veg", "vegan"] },
  "low fat milk": { protein: 3.4, carbs: 5, calories: 50, fat: 1.5, unit: "glass", gramsPerUnit: 250, category: "balanced", diet: ["veg"] },
  "pumpkin seeds": { protein: 30, carbs: 11, calories: 559, fat: 49, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
  "sunflower seeds": { protein: 21, carbs: 20, calories: 584, fat: 51, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  chia: { protein: 17, carbs: 42, calories: 486, fat: 31, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  flaxseed: { protein: 18, carbs: 29, calories: 534, fat: 42, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  cashews: { protein: 18, carbs: 30, calories: 553, fat: 44, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  pistachios: { protein: 20, carbs: 28, calories: 562, fat: 45, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  walnuts: { protein: 15, carbs: 14, calories: 654, fat: 65, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "whole wheat pasta": { protein: 13, carbs: 65, calories: 350, fat: 2.5, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  barley: { protein: 12, carbs: 73, calories: 354, fat: 2.3, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  buckwheat: { protein: 13, carbs: 72, calories: 343, fat: 3.4, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  millet: { protein: 11, carbs: 73, calories: 378, fat: 4.2, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  couscous: { protein: 3.8, carbs: 23, calories: 112, fat: 0.2, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  "whole wheat bread": { protein: 4, carbs: 12, calories: 69, fat: 1, unit: "slice", gramsPerUnit: 30, category: "carb-rich", diet: ["veg", "vegan"] },
  "sweet corn": { protein: 3.4, carbs: 21, calories: 96, fat: 1.5, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  mushrooms: { protein: 3.1, carbs: 3.3, calories: 22, fat: 0.3, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  cauliflower: { protein: 1.9, carbs: 5, calories: 25, fat: 0.3, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  carrots: { protein: 0.9, carbs: 9.6, calories: 41, fat: 0.2, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  tomatoes: { protein: 0.9, carbs: 3.9, calories: 18, fat: 0.2, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  cucumber: { protein: 0.7, carbs: 3.6, calories: 15, fat: 0.1, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  strawberries: { protein: 0.7, carbs: 7.7, calories: 32, fat: 0.3, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  blueberries: { protein: 0.7, carbs: 14.5, calories: 57, fat: 0.3, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  mango: { protein: 0.8, carbs: 15, calories: 60, fat: 0.4, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  grapes: { protein: 0.7, carbs: 18, calories: 69, fat: 0.2, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  dates: { protein: 1.8, carbs: 75, calories: 282, fat: 0.2, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  "egg whites": { protein: 10.9, carbs: 0.7, calories: 52, fat: 0.2, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  "turkey breast": { protein: 29, carbs: 0, calories: 135, fat: 1.5, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  cod: { protein: 18, carbs: 0, calories: 82, fat: 0.7, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  sardines: { protein: 25, carbs: 0, calories: 208, fat: 11, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  prawns: { protein: 24, carbs: 0.2, calories: 99, fat: 0.3, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  "lean pork": { protein: 27, carbs: 0, calories: 143, fat: 5, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  "lean beef": { protein: 26, carbs: 0, calories: 217, fat: 12, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  "chicken thigh": { protein: 25, carbs: 0, calories: 177, fat: 9, unit: "100g", category: "protein-rich", diet: ["nonveg"] },
  "plain yogurt": { protein: 5, carbs: 7, calories: 61, fat: 3.3, unit: "100g", category: "balanced", diet: ["veg"] },
  "soy yogurt": { protein: 4, carbs: 2, calories: 45, fat: 2.3, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "whole grain cereal": { protein: 10, carbs: 68, calories: 350, fat: 4, unit: "100g", category: "carb-rich", diet: ["veg", "vegan"] },
  "mixed salad": { protein: 1.5, carbs: 4, calories: 25, fat: 0.2, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  "lentil soup": { protein: 6, carbs: 14, calories: 90, fat: 1.5, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "vegetable soup": { protein: 1.5, carbs: 5, calories: 35, fat: 0.5, unit: "100g", category: "other", diet: ["veg", "vegan"] },
  "peanut chikki": { protein: 15, carbs: 55, calories: 450, fat: 22, unit: "100g", category: "balanced", diet: ["veg", "vegan"] },
  "soy chunks cooked": { protein: 16, carbs: 10, calories: 110, fat: 1, unit: "100g", category: "protein-rich", diet: ["veg", "vegan"] },
};

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function normalizeFoodEntries(entries: FoodEntry[], today = getLocalDateKey()): FoodEntry[] {
  return entries.map(food => {
    const estimate = detectNutrition(food.name, food.quantity);
    return {
      ...food,
      date: food.date || today,
      ...(estimate.detected && food.calories === undefined ? { calories: estimate.calories } : {}),
      ...(estimate.detected && food.fat === undefined ? { fat: estimate.fat } : {}),
    };
  });
}

/** Read the food log used by Fuel/Gym, with a one-way fallback for older v2 records. */
export function getNutritionEntries(): FoodEntry[] {
  try {
    const saved = localStorage.getItem("nutrition_foods");
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? normalizeFoodEntries(parsed as FoodEntry[]) : [];
    }
  } catch {
    // Fall through to older local records if the newer food log is unreadable.
  }
  return nutritionDB.getAll().map(food => ({
    ...food,
    quantity: "1 serving",
  }));
}

// Parse quantity string into a multiplier
function parseQuantity(quantity: string, food: FoodNutrition): number | null {
  const q = quantity.toLowerCase().trim();
  const isPer100g = food.unit === "100g" || food.unit === "g";
  
  // Extract number
  const numMatch = q.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  const num = parseFloat(numMatch[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  
  if (isPer100g) {
    if (/\d\s*kg\b/.test(q)) return num * 10;
    if (/\d\s*(oz|ounce|ounces)\b/.test(q)) return num * 28.3495 / 100;
    if (/\d\s*(lb|lbs|pound|pounds)\b/.test(q)) return num * 453.592 / 100;
    if (/\d\s*(g|grams?)\b/.test(q)) return num / 100;
    if (/\b(cup|cups)\b/.test(q)) return num * 1.5;
    if (/\b(tbsp|tablespoon)\b/.test(q)) return num * 0.15;
    if (/\b(tsp|teaspoon)\b/.test(q)) return num * 0.05;
    if (/\b(piece|pieces|slice|slices|scoop|scoops|glass|glasses)\b/.test(q)) return null;
    return num;
  }
  if (/\d\s*(kg|g|grams?)\b/.test(q)) {
    return food.gramsPerUnit ? (num / food.gramsPerUnit) : null;
  }
  const allowedUnit = food.unit === "piece" ? /\b(pieces?)\b/ : food.unit === "slice" ? /\b(slices?)\b/ : food.unit === "scoop" ? /\b(scoops?)\b/ : /\b(glasses?)\b/;
  const mentionsOtherUnit = /\b(cups?|tbsp|tablespoons?|tsp|teaspoons?|pieces?|slices?|scoops?|glasses?)\b/.test(q);
  if (mentionsOtherUnit && !allowedUnit.test(q)) return null;
  return num;
}

export function detectNutrition(foodName: string, quantity: string): { protein: number; carbs: number; calories: number; fat: number; detected: boolean } {
  const key = foodName.toLowerCase().trim();
  const matchedKey = foodDB[key] ? key : key ? Object.keys(foodDB)
    .filter(dbKey => key.includes(dbKey))
    .sort((a, b) => b.length - a.length)[0] : undefined;

  if (matchedKey) {
    const food = foodDB[matchedKey];
    const mult = parseQuantity(quantity, food);
    if (mult === null) return { protein: 0, carbs: 0, calories: 0, fat: 0, detected: false };
    return {
      protein: Math.round(food.protein * mult), carbs: Math.round(food.carbs * mult),
      calories: Math.round(food.calories * mult), fat: Math.round(food.fat * mult * 10) / 10,
      detected: true,
    };
  }
  
  // Never present a made-up estimate as measured nutrition. Ask the user to
  // choose a known food or enter label values instead.
  return { protein: 0, carbs: 0, calories: 0, fat: 0, detected: false };
}

export interface FoodCatalogEntry {
  name: string;
  serving: string;
  servingBasis: string;
  protein: number;
  carbs: number;
  calories: number;
  fat: number;
  diet: FoodNutrition["diet"];
  source: "App reference estimate — verify your package or recipe";
}

export const isFoodCompatibleWithDiet = (foodDiets: FoodNutrition["diet"], dietType?: "veg" | "nonveg" | "vegan"): boolean => {
  if (!dietType || dietType === "nonveg") return true;
  if (dietType === "vegan") return foodDiets.includes("vegan");
  return foodDiets.includes("veg") || foodDiets.includes("vegan");
};

export const isFoodAllowedForDiet = (foodName: string, dietType?: "veg" | "nonveg" | "vegan"): boolean => {
  const normalized = foodName.toLowerCase().trim();
  const matchedKey = foodDB[normalized] ? normalized : Object.keys(foodDB)
    .filter(key => normalized.includes(key))
    .sort((a, b) => b.length - a.length)[0];
  // Unknown/manual foods can still be logged from a package label; known foods must obey the profile filter.
  return matchedKey ? isFoodCompatibleWithDiet(foodDB[matchedKey].diet, dietType) : true;
};

export const getFoodsForDiet = (dietType?: "veg" | "nonveg" | "vegan"): FoodCatalogEntry[] => Object.entries(foodDB)
  .filter(([name, food]) => isFoodCompatibleWithDiet(food.diet, dietType) && !name.includes("protein") && !["creatine", "pre workout", "bcaa", "mass gainer"].includes(name))
  .map(([name, food]) => {
    const isPer100g = food.unit === "100g" || food.unit === "g";
    return {
    name, serving: isPer100g ? "100 g" : `1 ${food.unit}`,
    servingBasis: isPer100g ? "per 100 g reference serving" : `per ${food.unit}${food.gramsPerUnit ? ` (${food.gramsPerUnit} g)` : " reference serving"}`,
    protein: Math.round(food.protein), carbs: Math.round(food.carbs), calories: Math.round(food.calories), fat: Math.round(food.fat), diet: food.diet,
    source: "App reference estimate — verify your package or recipe",
    };
  });

export function getNutritionAdvice(
  currentProtein: number,
  targetProtein: number,
  currentCarbs: number,
  targetCarbs: number,
  dietType?: "veg" | "nonveg" | "vegan"
): string {
  const proteinPct = targetProtein > 0 ? currentProtein / targetProtein : 0;
  const carbsPct = targetCarbs > 0 ? currentCarbs / targetCarbs : 0;

  if (proteinPct >= 0.9 && carbsPct >= 0.8 && carbsPct <= 1.1) {
    return "Great nutrition today 🔥 You're on track!";
  }

  if (proteinPct < 0.5) {
    const suggestions: Record<string, string> = {
      veg: "Protein low → add paneer, dal, or soy chunks",
      vegan: "Protein low → try tofu, lentils, or soy chunks",
      nonveg: "Protein low → add eggs, chicken, or fish",
    };
    return suggestions[dietType || "nonveg"] || "Protein low → complete your intake";
  }

  if (carbsPct > 1.2) {
    return "Carbs high → balance with protein-rich meals";
  }

  if (proteinPct < 0.8) {
    return "Almost there on protein → one more serving needed";
  }

  return "Good progress! Keep tracking 💪";
}

export function calculateProteinTarget(weight: number, level: "Beginner" | "Intermediate" | "Advanced"): number {
  // A practical editable starting point within the 1.4–2.0 g/kg range
  // commonly used for exercising adults; this is not individualized care.
  const multipliers = { Beginner: 1.4, Intermediate: 1.6, Advanced: 1.8 };
  return Math.round(Math.max(0, weight) * multipliers[level]);
}
