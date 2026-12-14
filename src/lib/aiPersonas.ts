import { Bot, Dumbbell, Flame, Apple, BookOpen, Wallet, HeartHandshake, BrainCircuit, type LucideIcon } from "lucide-react";

export type PersonaId = "quick-buddy" | "bulk-coach" | "cut-coach" | "diet-coach" | "study-coach" | "money-coach" | "connection-coach" | "mindset-coach";

export interface Persona {
  id: PersonaId;
  name: string;
  tagline: string;
  icon: LucideIcon;
  /** Tailwind text color class for persona accent */
  accentText: string;
  /** Tailwind bg color class (with /20 opacity) for avatar */
  accentBg: string;
  /** Tailwind solid bg for send button */
  sendBg: string;
  /** Tailwind text color for send button */
  sendText: string;
  greetings: string[];
  closers: string[];
  suggestions: string[];
  /** Bias that nudges the engine — "bulk" pushes surplus answers, "cut" pushes deficit, etc. */
  bias: "general" | "bulk" | "cut" | "diet" | "study" | "money" | "relationships" | "mindset";
}

export const personas: Record<PersonaId, Persona> = {
  "quick-buddy": {
    id: "quick-buddy",
    name: "Personal Trainer",
    tagline: "Beginner-friendly gym and food guidance",
    icon: Bot,
    accentText: "text-accent",
    accentBg: "bg-accent/20",
    sendBg: "bg-primary",
    sendText: "text-primary-foreground",
    greetings: [
      "Welcome back. What would make the gym feel easier today? 👋",
      "Let’s keep your next step simple. 💪",
      "Need help with a workout, an exercise, or food? 🏋️",
      "You can ask me anything about getting started. ⚡",
    ],
    closers: [
      "Keep it comfortable and build up gradually. 🌱",
      "A good session is one you can recover from. 🤝",
      "One steady step at a time. 💪",
    ],
    suggestions: ["What should I do at the gym today?", "How do I use a lat pulldown?", "What should I eat before training?", "How do I choose a starting weight?"],
    bias: "general",
  },
  "bulk-coach": {
    id: "bulk-coach",
    name: "Bulk Coach",
    tagline: "Mass gain • Surplus • Heavy lifts",
    icon: Dumbbell,
    accentText: "text-xp",
    accentBg: "bg-xp/20",
    sendBg: "bg-xp",
    sendText: "text-background",
    greetings: [
      "Time to grow, big guy 🍖",
      "Eat. Lift. Sleep. Repeat 🏋️",
      "More food, more muscle 💪",
      "Surplus mode: ON 🔥",
    ],
    closers: [
      "Eat big or stay small 🍖",
      "Progressive overload = progressive results 📈",
      "Skinny excuses don't build muscle 💪",
    ],
    suggestions: ["Best mass gain plan", "How much surplus?", "Top compound lifts", "Pre-workout meal"],
    bias: "bulk",
  },
  "cut-coach": {
    id: "cut-coach",
    name: "Cut Coach",
    tagline: "Fat loss • Deficit • Lean physique",
    icon: Flame,
    accentText: "text-destructive",
    accentBg: "bg-destructive/20",
    sendBg: "bg-destructive",
    sendText: "text-destructive-foreground",
    greetings: [
      "Time to get sharp 🔪",
      "Deficit mode: locked in 🎯",
      "Lean season starts now 🔥",
      "Every calorie counts today ⚖️",
    ],
    closers: [
      "Stay sharp. Cut clean ✂️",
      "Discomfort is the price of definition 🔥",
      "Abs aren't built in the kitchen — they're built in the deficit 🍽️",
    ],
    suggestions: ["How to lose fat fast?", "Cardio plan", "Cheat meal advice", "Low-cal high-protein meals"],
    bias: "cut",
  },
  "diet-coach": {
    id: "diet-coach",
    name: "Diet Coach",
    tagline: "Macros • Meals • Hydration",
    icon: Apple,
    accentText: "text-primary",
    accentBg: "bg-primary/20",
    sendBg: "bg-primary",
    sendText: "text-primary-foreground",
    greetings: [
      "Let's plan your fuel ✨",
      "Food is medicine 🥗",
      "Macros first, vibes second 📊",
      "Smart eating = smart gains 🍎",
    ],
    closers: [
      "Fuel smart. Train hard ✨",
      "What you eat today, you wear tomorrow 🍽️",
      "Protein on every plate 🍗",
    ],
    suggestions: ["Build my meal plan", "High protein veg foods", "Pre-workout meal", "Best hydration routine"],
    bias: "diet",
  },
  "study-coach": {
    id: "study-coach", name: "Study & Career Coach", tagline: "Focus • Skills • Next steps", icon: BookOpen,
    accentText: "text-energy", accentBg: "bg-energy/20", sendBg: "bg-energy", sendText: "text-background",
    greetings: ["One clear step at a time 📚", "Focus mode, gently activated 🎯", "Let's make the next step doable ✨"],
    closers: ["Progress is built one practice session at a time.", "Your next small step is enough for today."],
    suggestions: ["Help me focus for 20 minutes", "I keep procrastinating", "Make a study plan", "What skill should I practice?", "I have an exam soon", "Help me plan my week"], bias: "study",
  },
  "money-coach": {
    id: "money-coach", name: "Money Habits Coach", tagline: "Plan • Save • Spend mindfully", icon: Wallet,
    accentText: "text-xp", accentBg: "bg-xp/20", sendBg: "bg-xp", sendText: "text-background",
    greetings: ["Let's make money feel clearer 💎", "Small money habits add up 📊", "No judgment—just a useful next step 🌱"],
    closers: ["Small, steady choices matter.", "A simple plan is a good place to start."],
    suggestions: ["Help me make a simple budget", "How can I save regularly?", "Needs vs wants", "I impulse spend", "Review my money habit", "Teach me about saving"], bias: "money",
  },
  "connection-coach": {
    id: "connection-coach", name: "Connection Coach", tagline: "Listen • Communicate • Care", icon: HeartHandshake,
    accentText: "text-accent", accentBg: "bg-accent/20", sendBg: "bg-accent", sendText: "text-accent-foreground",
    greetings: ["Let's lead with care 🤝", "Good conversations start with listening 💬", "Connection grows through small acts 🌱"],
    closers: ["Kindness and clear boundaries can go together.", "One honest, respectful step is enough."],
    suggestions: ["How can I be a better listener?", "Help me reach out to a friend", "I had an argument", "How do I set a boundary?", "I feel left out", "Show appreciation"], bias: "relationships",
  },
  "mindset-coach": {
    id: "mindset-coach", name: "Mindset Coach", tagline: "Reflect • Reset • Keep going", icon: BrainCircuit,
    accentText: "text-primary", accentBg: "bg-primary/20", sendBg: "bg-primary", sendText: "text-primary-foreground",
    greetings: ["Let's take this one step at a time 🧠", "You don't have to solve everything right now 🌤️", "A reset is always available ✨"],
    closers: ["A hard moment does not define your whole story.", "Be as patient with yourself as you would be with a friend."],
    suggestions: ["I feel overwhelmed", "Help me reflect on today", "I need a confidence boost", "I made a mistake", "How can I rest without guilt?", "Help me build a calm routine"], bias: "mindset",
  },
};

export const personaList: Persona[] = [
  personas["quick-buddy"],
  personas["bulk-coach"],
  personas["cut-coach"],
  personas["diet-coach"],
  personas["study-coach"],
  personas["money-coach"],
  personas["connection-coach"],
  personas["mindset-coach"],
];

export function getPersona(id: string | undefined): Persona {
  if (id && id in personas) return personas[id as PersonaId];
  return personas["quick-buddy"];
}
