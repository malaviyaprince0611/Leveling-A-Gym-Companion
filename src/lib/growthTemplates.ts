import type { AgeBand, GrowthDomain, QuestTemplate } from "@/lib/growthTypes";

export const growthDomains: { id: GrowthDomain; label: string; icon: string; accent: string; description: string }[] = [
  { id: "fitness", label: "Train", icon: "⚔️", accent: "text-primary", description: "Move, build strength, and recover." },
  { id: "nutrition", label: "Fuel", icon: "🍱", accent: "text-xp", description: "Build balanced food and hydration habits." },
  { id: "study-career", label: "Learn & Build", icon: "📚", accent: "text-energy", description: "Study with focus and grow useful skills." },
  { id: "money", label: "Money Habits", icon: "💎", accent: "text-primary", description: "Practice mindful spending and saving." },
  { id: "relationships", label: "Connections", icon: "🤝", accent: "text-accent", description: "Show care, listen, and stay connected." },
  { id: "mindset", label: "Mindset", icon: "🧠", accent: "text-xp", description: "Reflect, reset, and build self-trust." },
];

const allAges: AgeBand[] = ["child", "teen", "adult"];

const makeQuests = (domain: GrowthDomain, entries: [string, string, "daily" | "weekly", number][], ageBands = allAges): QuestTemplate[] =>
  entries.map(([id, title, cadence, xp]) => ({ id, domain, title, description: title, cadence, xp, ageBands }));

export const questTemplates: QuestTemplate[] = [
  ...makeQuests("fitness", [
    ["move-10", "Move for 10 minutes", "daily", 10], ["walk-break", "Take a fresh-air walk", "daily", 10],
    ["mobility", "Do a short mobility reset", "daily", 10], ["strength-session", "Complete a planned strength session", "weekly", 25],
    ["active-recovery", "Choose a gentle recovery activity", "weekly", 15], ["movement-plan", "Plan your movement days", "weekly", 15],
  ]),
  ...makeQuests("nutrition", [
    ["balanced-plate", "Add a fruit or vegetable to a meal", "daily", 10], ["water-check", "Pause for a water check-in", "daily", 5],
    ["mindful-meal", "Eat one meal without rushing", "daily", 10], ["meal-prep", "Prepare one simple meal or snack", "weekly", 20],
    ["protein-source", "Include a satisfying protein source", "daily", 10], ["food-review", "Reflect on a food choice without judgment", "weekly", 15],
  ]),
  ...makeQuests("study-career", [
    ["focus-sprint", "Complete one focused 20-minute session", "daily", 15], ["learn-one", "Learn one small new idea", "daily", 10],
    ["priority-task", "Take one step on your top task", "daily", 15], ["weekly-review", "Review what you learned this week", "weekly", 20],
    ["skill-practice", "Practice a useful skill", "weekly", 20], ["plan-week", "Choose one meaningful goal for the week", "weekly", 15],
  ]),
  ...makeQuests("money", [
    ["spending-pause", "Pause before a non-essential purchase", "daily", 10], ["money-note", "Record one money choice", "daily", 10],
    ["needs-wants", "Sort one purchase as a need or want", "daily", 10], ["weekly-money-review", "Review spending without blame", "weekly", 20],
    ["saving-step", "Take one small saving step", "weekly", 20], ["money-goal", "Set or review a simple savings goal", "weekly", 15],
  ]),
  ...makeQuests("relationships", [
    ["kind-message", "Send someone a thoughtful message", "daily", 10], ["listen-well", "Give someone your full attention", "daily", 10],
    ["gratitude", "Tell someone one thing you appreciate", "daily", 10], ["quality-time", "Plan a little quality time", "weekly", 15],
    ["check-in", "Check in with someone you care about", "weekly", 15], ["repair", "Take one respectful step to resolve tension", "weekly", 20],
  ]),
  ...makeQuests("mindset", [
    ["three-breaths", "Take a calm three-breath reset", "daily", 5], ["journal-line", "Write one honest line about today", "daily", 10],
    ["small-win", "Name one effort you are proud of", "daily", 10], ["weekly-reflection", "Reflect on one lesson from this week", "weekly", 15],
    ["rest-moment", "Take a screen-free rest break", "daily", 10], ["ask-support", "Ask for support when you need it", "weekly", 15],
  ]),
];

export interface GoalTemplate { id: string; domain: GrowthDomain; title: string; description: string; cadence: "daily" | "weekly" }
export const goalTemplates: GoalTemplate[] = growthDomains.flatMap(domain => {
  const goalsByDomain: Record<GrowthDomain, [string, string, string, "daily" | "weekly"][]> = {
    fitness: [["move-more", "Move more often", "Build a steady, enjoyable movement routine.", "weekly"], ["strength", "Get stronger safely", "Practice strength training at a comfortable pace.", "weekly"]],
    nutrition: [["balanced-eating", "Eat more balanced meals", "Make room for a variety of foods that work for you.", "daily"], ["hydration", "Build a hydration rhythm", "Notice thirst and keep water within reach.", "daily"]],
    "study-career": [["focus-growth", "Protect focus time", "Make regular space for learning or meaningful work.", "daily"], ["skill-growth", "Build one useful skill", "Practice a skill in small, repeatable sessions.", "weekly"]],
    money: [["spend-mindfully", "Spend with intention", "Notice spending choices and plan for priorities.", "weekly"], ["save-small", "Build a saving habit", "Create a small, realistic saving routine.", "weekly"]],
    relationships: [["stay-connected", "Stay connected", "Make consistent time for people who matter.", "weekly"], ["communicate", "Communicate with care", "Practice clear, respectful conversations.", "weekly"]],
    mindset: [["reflect-often", "Make time to reflect", "Notice what is working and what needs support.", "daily"], ["rest-well", "Protect time to recharge", "Build regular breaks and restful routines.", "weekly"]],
  };
  return goalsByDomain[domain.id].map(([id, title, description, cadence]) => ({ id, domain: domain.id, title, description, cadence }));
});

export interface WorkoutTemplate { id: string; name: string; mode: "home" | "gym"; level: "Beginner" | "Intermediate" | "Advanced"; focus: string; type?: "Strength" | "Cardio" | "Hybrid"; exercises: { name: string; sets: number; reps: number; rest: number; durationMinutes?: number }[] }
const workout = (id: string, name: string, mode: "home" | "gym", level: WorkoutTemplate["level"], focus: string, names: string[]): WorkoutTemplate => ({
  id, name, mode, level, focus, exercises: names.map(exercise => ({ name: exercise, sets: level === "Beginner" ? 2 : level === "Advanced" ? 4 : 3, reps: 10, rest: 60 })),
});
const cardioWorkout = (id: string, name: string, mode: "home" | "gym"): WorkoutTemplate => ({
  id, name, mode, level: "Beginner", focus: "Conditioning", type: "Cardio",
  exercises: [
    { name: "March in Place", sets: 1, reps: 0, durationMinutes: 5, rest: 60 },
    { name: "Step-ups", sets: 1, reps: 0, durationMinutes: 3, rest: 60 },
    { name: "March in Place", sets: 1, reps: 0, durationMinutes: 5, rest: 60 },
  ],
});
export const workoutTemplates: WorkoutTemplate[] = [
  workout("home-full-beginner", "Home Full Body A", "home", "Beginner", "Full body", ["Squats", "Pushups", "Glute Bridges", "Plank"]),
  workout("home-full-beginner-b", "Home Full Body B", "home", "Beginner", "Full body", ["Reverse Lunges", "Incline Push-ups", "Bird Dog", "Dead Bug"]),
  workout("home-full-beginner-c", "Home Full Body C", "home", "Beginner", "Full body", ["Step-ups", "Incline Push-ups", "Glute Bridges", "Bird Dog"]),
  workout("home-upper", "Home Upper Body", "home", "Intermediate", "Upper body", ["Pushups", "Pike Push-ups", "Chair Dips", "Superman Hold"]),
  workout("home-lower", "Home Lower Body", "home", "Intermediate", "Lower body", ["Squats", "Reverse Lunges", "Single-leg Glute Bridge", "Calf Raises"]),
  workout("home-upper-a", "Home Upper A", "home", "Beginner", "Upper body", ["Incline Push-ups", "Pushups", "Superman Hold", "Bird Dog"]),
  workout("home-upper-b", "Home Upper B & Shoulders", "home", "Beginner", "Upper body", ["Incline Push-ups", "Pike Push-ups", "Superman Hold", "Plank"]),
  workout("home-lower-a", "Home Legs A", "home", "Beginner", "Lower body", ["Squats", "Glute Bridges", "Calf Raises", "Dead Bug"]),
  workout("home-lower-b", "Home Legs B", "home", "Beginner", "Lower body", ["Reverse Lunges", "Step-ups", "Glute Bridges", "Bird Dog"]),
  workout("home-push", "Home Push & Shoulders", "home", "Beginner", "Push", ["Incline Push-ups", "Pushups", "Pike Push-ups", "Plank"]),
  workout("home-pull", "Home Back & Posture", "home", "Beginner", "Pull", ["Superman Hold", "Bird Dog", "Glute Bridges", "Dead Bug"]),
  workout("home-legs", "Home Legs", "home", "Beginner", "Legs", ["Squats", "Reverse Lunges", "Glute Bridges", "Calf Raises"]),
  workout("home-core", "Home Core & Mobility", "home", "Beginner", "Core and mobility", ["Plank", "Dead Bug", "Bird Dog", "Glute Bridges"]),
  workout("home-conditioning", "Low-impact Conditioning", "home", "Beginner", "Conditioning", ["March in Place", "Step-ups", "Squats"]),
  workout("gym-upper", "Gym Upper A", "gym", "Beginner", "Upper body", ["Dumbbell Bench Press", "Lat Pulldown", "Dumbbell Shoulder Press", "Cable Row"]),
  workout("gym-lower", "Gym Lower A", "gym", "Beginner", "Lower body", ["Goblet Squat", "Leg Press", "Leg Curl", "Calf Raises"]),
  workout("gym-upper-b", "Gym Upper B · Shoulder Focus", "gym", "Beginner", "Upper body", ["Dumbbell Bench Press", "Cable Row", "Lateral Raise", "Dumbbell Curl"]),
  workout("gym-lower-b", "Gym Lower B · Hips & Hamstrings", "gym", "Beginner", "Lower body", ["Leg Press", "Glute Bridges", "Leg Curl", "Calf Raises"]),
  workout("gym-push", "Gym Push · Chest, Shoulders & Triceps", "gym", "Beginner", "Push", ["Dumbbell Bench Press", "Dumbbell Shoulder Press", "Lateral Raise", "Triceps Pushdown"]),
  workout("gym-pull", "Gym Pull · Back & Biceps", "gym", "Beginner", "Pull", ["Lat Pulldown", "Cable Row", "Face Pull", "Dumbbell Curl"]),
  workout("gym-legs", "Gym Legs", "gym", "Beginner", "Legs", ["Goblet Squat", "Leg Press", "Leg Curl", "Calf Raises"]),
  cardioWorkout("gym-conditioning", "Gym Easy Conditioning & Mobility", "gym"),
  cardioWorkout("home-mobility", "Home Easy Conditioning & Mobility", "home"),
  workout("gym-shoulder-basics", "Gym Shoulder Basics", "gym", "Beginner", "Shoulders", ["Dumbbell Shoulder Press", "Lateral Raise", "Face Pull", "Cable Row"]),
  workout("gym-first-visit", "First Gym Visit", "gym", "Beginner", "Machine basics", ["Leg Press", "Lat Pulldown", "Cable Row", "Dumbbell Bench Press"]),
  workout("gym-full-a", "Full Body A", "gym", "Beginner", "Full body", ["Goblet Squat", "Dumbbell Bench Press", "Lat Pulldown", "Glute Bridges"]),
  workout("gym-full-b", "Full Body B", "gym", "Beginner", "Full body", ["Leg Press", "Dumbbell Romanian Deadlift", "Cable Row", "Lateral Raise"]),
  workout("gym-full-c", "Full Body C", "gym", "Beginner", "Full body", ["Leg Press", "Dumbbell Bench Press", "Cable Row", "Face Pull"]),
  workout("gym-full", "Gym Full Body", "gym", "Beginner", "Full body", ["Goblet Squat", "Dumbbell Bench Press", "Cable Row", "Dumbbell Romanian Deadlift"]),
];

export interface MealTemplate { id: string; name: string; region: "India" | "Global"; diet: ("veg" | "vegan" | "nonveg")[]; meals: string[]; note: string }
const vegetarian = ["veg"] as const;
const nonveg = ["nonveg"] as const;
export const mealTemplates: MealTemplate[] = [
  { id: "in-veg-day", name: "Indian Vegetarian Day", region: "India", diet: [...vegetarian], meals: ["Breakfast: oats with milk, fruit, and nuts", "Lunch: dal, rice or roti, vegetables, and curd", "Snack: roasted chana or fruit", "Dinner: paneer or tofu with vegetables and roti"], note: "Adjust portions to appetite and your needs." },
  { id: "in-vegan-day", name: "Indian Vegan Day", region: "India", diet: ["vegan"], meals: ["Breakfast: besan chilla with vegetables", "Lunch: rajma, rice, and salad", "Snack: sattu drink or roasted chana", "Dinner: tofu and vegetable curry with roti"], note: "Choose fortified alternatives where useful." },
  { id: "in-egg-day", name: "Indian Egg & Dairy Day", region: "India", diet: [...nonveg], meals: ["Breakfast: eggs with roti and fruit", "Lunch: chicken or dal with rice and vegetables", "Snack: curd or fruit", "Dinner: fish, vegetables, and roti"], note: "Swap animal foods for vegetarian options when preferred." },
  { id: "in-veg-high-protein", name: "Indian Protein Variety", region: "India", diet: [...vegetarian], meals: ["Breakfast: Greek yogurt with oats", "Lunch: soy chunk curry with rice", "Snack: paneer cubes or roasted chana", "Dinner: dal, vegetables, and curd"], note: "Protein values vary by recipe and serving." },
  { id: "in-vegan-variety", name: "Indian Plant Variety", region: "India", diet: ["vegan"], meals: ["Breakfast: moong dal chilla", "Lunch: chickpea curry with rice", "Snack: sattu drink", "Dinner: tofu, vegetables, and millet roti"], note: "Include a range of legumes, grains, nuts, and vegetables." },
  { id: "in-family", name: "Indian Family Table", region: "India", diet: [...vegetarian], meals: ["Breakfast: idli, sambar, and fruit", "Lunch: dal, rice, vegetables, and curd", "Snack: fruit and peanuts", "Dinner: paneer bhurji or tofu with roti"], note: "Offer shared dishes with individual portion choice." },
  { id: "in-nonveg-balanced", name: "Indian Balanced Mix", region: "India", diet: [...nonveg], meals: ["Breakfast: eggs and toast", "Lunch: chicken, rice, and vegetables", "Snack: yogurt and fruit", "Dinner: dal or fish with roti and vegetables"], note: "Keep vegetables and familiar staples in the mix." },
  { id: "in-quick", name: "Indian Quick Meals", region: "India", diet: [...vegetarian], meals: ["Breakfast: overnight oats", "Lunch: paneer/tofu wrap", "Snack: roasted makhana or chana", "Dinner: dal khichdi with vegetables"], note: "Use convenient ingredients that fit your schedule." },
  { id: "global-veg", name: "Global Vegetarian Day", region: "Global", diet: [...vegetarian], meals: ["Breakfast: yogurt, berries, oats, and seeds", "Lunch: lentil bowl with grains", "Snack: cottage cheese or hummus", "Dinner: tofu stir-fry with vegetables"], note: "Mix protein sources and colorful produce." },
  { id: "global-vegan", name: "Global Plant Day", region: "Global", diet: ["vegan"], meals: ["Breakfast: soy yogurt with oats", "Lunch: bean and grain bowl", "Snack: hummus with vegetables", "Dinner: tofu stir-fry with brown rice"], note: "Choose fortified foods for nutrients that can be harder to obtain." },
  { id: "global-nonveg", name: "Global Balanced Day", region: "Global", diet: [...nonveg], meals: ["Breakfast: eggs, wholegrain toast, and fruit", "Lunch: chicken grain bowl", "Snack: Greek yogurt", "Dinner: salmon or beans with potatoes and vegetables"], note: "Fish, poultry, legumes, and produce can all fit." },
  { id: "global-quick", name: "Global Quick Prep", region: "Global", diet: [...vegetarian], meals: ["Breakfast: overnight oats", "Lunch: hummus and falafel wrap", "Snack: yogurt or edamame", "Dinner: lentil pasta with vegetables"], note: "Use frozen and canned foods to save time." },
  { id: "global-family", name: "Global Family Table", region: "Global", diet: [...vegetarian], meals: ["Breakfast: wholegrain cereal and milk", "Lunch: bean tacos", "Snack: fruit and nut butter", "Dinner: build-your-own grain bowls"], note: "Offer optional toppings and let everyone choose portions." },
  { id: "global-budget", name: "Budget-friendly Plant Meals", region: "Global", diet: ["vegan"], meals: ["Breakfast: oats and peanut butter", "Lunch: lentil soup with bread", "Snack: banana and peanuts", "Dinner: beans, rice, and frozen vegetables"], note: "Use affordable staples and plan around what is available." },
];
