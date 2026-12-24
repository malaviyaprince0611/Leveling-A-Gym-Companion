import { Bot, Dumbbell, Flame, Apple, BookOpen, Wallet, HeartHandshake, BrainCircuit } from "lucide-react";
import { runPythonCore } from "@/lib/pythonRuntime";

// Persona content and conversation starters are Python-owned product data.
// Icons and CSS classes stay here because they are presentation details.
const presentation = {
  "quick-buddy": { icon: Bot, accentText: "text-accent", accentBg: "bg-accent/20", sendBg: "bg-primary", sendText: "text-primary-foreground" },
  "bulk-coach": { icon: Dumbbell, accentText: "text-xp", accentBg: "bg-xp/20", sendBg: "bg-xp", sendText: "text-background" },
  "cut-coach": { icon: Flame, accentText: "text-destructive", accentBg: "bg-destructive/20", sendBg: "bg-destructive", sendText: "text-destructive-foreground" },
  "diet-coach": { icon: Apple, accentText: "text-primary", accentBg: "bg-primary/20", sendBg: "bg-primary", sendText: "text-primary-foreground" },
  "study-coach": { icon: BookOpen, accentText: "text-energy", accentBg: "bg-energy/20", sendBg: "bg-energy", sendText: "text-background" },
  "money-coach": { icon: Wallet, accentText: "text-xp", accentBg: "bg-xp/20", sendBg: "bg-xp", sendText: "text-background" },
  "connection-coach": { icon: HeartHandshake, accentText: "text-accent", accentBg: "bg-accent/20", sendBg: "bg-accent", sendText: "text-accent-foreground" },
  "mindset-coach": { icon: BrainCircuit, accentText: "text-primary", accentBg: "bg-primary/20", sendBg: "bg-primary", sendText: "text-primary-foreground" },
};

export const personaList = runPythonCore("coachPersonas").map(persona => ({
  ...persona,
  ...(presentation[persona.id] || presentation["quick-buddy"]),
}));
export const personas = Object.fromEntries(personaList.map(persona => [persona.id, persona]));

export function getPersona(id) {
  return personas[id] || personas["quick-buddy"];
}
