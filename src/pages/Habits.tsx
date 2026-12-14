import { Plus, Droplets, BookOpen, Moon, Cigarette, Coffee, Smartphone, ArrowLeft, ChevronRight, Star, TrendingUp, Flame, Target, Clock, Dumbbell, Apple, Brain, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import { useXP } from "@/contexts/XPContext";
import { getLocalDateKey } from "@/lib/foodDatabase";
import { habitDB, type StoredHabit } from "@/lib/localDatabase";
import HabitConfirmDialog from "@/components/HabitConfirmDialog";
import StreakFire from "@/components/StreakFire";

const today = new Date();
const todayStr = getLocalDateKey();
interface DailyHabitRewards {
  date: string;
  good: string[];
  bad: string[];
  badResisted: string[];
  perfectDay: boolean;
}
const readDailyHabitRewards = (): DailyHabitRewards => {
  try {
    const saved = JSON.parse(localStorage.getItem("daily_habit_rewards") || "null") as DailyHabitRewards | null;
    if (saved?.date === todayStr && Array.isArray(saved.good) && Array.isArray(saved.bad) && Array.isArray(saved.badResisted)) return saved;
  } catch {
    // Start clean if an older reward record is malformed.
  }
  return { date: todayStr, good: [], bad: [], badResisted: [], perfectDay: false };
};
const calendarDays = Array.from({ length: 14 }, (_, i) => {
  const d = new Date();
  d.setDate(today.getDate() - 7 + i);
  return d;
});

const tabLabels = ["Good", "Bad", "To-Do", "Archived"] as const;
type Tab = typeof tabLabels[number];

const templateTabs = ["Good", "Health", "Bad", "To-Do", "Archived"] as const;
type TemplateTab = typeof templateTabs[number];

interface Habit {
  name: string;
  icon: React.ElementType;
  streak: number;
  done: boolean;
  description?: string;
  category?: string;
  frequency?: string;
  target?: string;
  time?: string;
  isBad?: boolean;
}

const timeSlots = [
  "5:00 AM", "5:30 AM", "6:00 AM", "6:30 AM", "7:00 AM", "7:30 AM",
  "8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "1:00 PM", "1:30 PM",
  "2:00 PM", "2:30 PM", "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM",
  "5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM",
  "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM", "10:00 PM", "10:30 PM",
  "11:00 PM", "11:30 PM",
];

const initialHabits: Record<Tab, Habit[]> = {
  Good: [
    { name: "Wake Up Early", icon: Clock, streak: 5, done: false, description: "Start your day strong", time: "7:00 AM" },
    { name: "Workout", icon: Dumbbell, streak: 3, done: false, description: "Stay active", time: "8:00 AM" },
    { name: "Drink Water", icon: Droplets, streak: 12, done: false, description: "Stay hydrated", time: "9:00 AM" },
    { name: "Read 20 min", icon: BookOpen, streak: 5, done: false, description: "Read for growth", time: "10:00 AM" },
    { name: "Sleep by 11pm", icon: Moon, streak: 8, done: false, description: "Get quality rest", time: "11:00 PM" },
  ],
  Bad: [
    { name: "Smoking", icon: Cigarette, streak: 3, done: false, description: "Track smoke-free days", isBad: true, time: "—" },
    { name: "Too much coffee", icon: Coffee, streak: 1, done: false, description: "Limit caffeine", isBad: true, time: "—" },
    { name: "Doomscrolling", icon: Smartphone, streak: 6, done: false, description: "Reduce mindless scrolling", isBad: true, time: "—" },
  ],
  "To-Do": [],
  Archived: [],
};

// Icon registry: components ↔ string names for localStorage persistence
const HABIT_ICONS: Record<string, React.ElementType> = {
  Clock, Dumbbell, Droplets, BookOpen, Moon, Cigarette, Coffee, Smartphone,
  Brain, Star, Apple, Target, TrendingUp, Flame, Plus, Zap,
};
const iconName = (c: React.ElementType) =>
  Object.keys(HABIT_ICONS).find(k => HABIT_ICONS[k] === c) || "Star";

const toStored = (h: Habit, tab: Tab, prev?: StoredHabit): StoredHabit => {
  const base: StoredHabit = prev || {
    id: `${tab}-${h.name.toLowerCase().replace(/\s+/g, "-")}`,
    name: h.name,
    icon: iconName(h.icon),
    streak: h.streak,
    done: h.done,
    description: h.description || "",
    category: h.category || "",
    frequency: h.frequency || "Daily",
    target: h.target || "",
    time: h.time || "—",
    isBad: !!h.isBad,
    tab,
    createdAt: new Date().toISOString(),
    completionHistory: [],
  };
  const history = [...(base.completionHistory || [])];
  if (h.done && !history.includes(todayStr)) history.push(todayStr);
  if (!h.done && history.includes(todayStr)) {
    const idx = history.indexOf(todayStr);
    history.splice(idx, 1);
  }
  return { ...base, streak: h.streak, done: h.done, completionHistory: history };
};

// Load persisted habits; seed defaults on first run. `done` is derived from completionHistory.
const loadHabits = (): Record<Tab, Habit[]> => {
  const stored = habitDB.getAll();
  if (stored.length === 0) {
    const seed: StoredHabit[] = [];
    (Object.keys(initialHabits) as Tab[]).forEach(tab => {
      initialHabits[tab].forEach(h => seed.push(toStored(h, tab)));
    });
    habitDB.save(seed);
    return initialHabits;
  }
  const result: Record<Tab, Habit[]> = { Good: [], Bad: [], "To-Do": [], Archived: [] };
  stored.forEach(s => {
    const tab = (s.tab in result ? s.tab : "Good") as Tab;
    result[tab].push({
      name: s.name,
      icon: HABIT_ICONS[s.icon] || Star,
      streak: s.streak,
      done: (s.completionHistory || []).includes(todayStr),
      description: s.description,
      category: s.category,
      frequency: s.frequency,
      target: s.target,
      time: s.time,
      isBad: s.isBad,
    });
  });
  return result;
};

const templateHabits: Record<TemplateTab, { name: string; icon: React.ElementType; description: string; category: string; frequency: string; target: string; popular?: boolean; recommended?: boolean }[]> = {
  Good: [
    { name: "Morning Meditation", icon: Brain, description: "Start each day with 10 min of mindfulness", category: "Wellness", frequency: "Daily", target: "10 minutes", recommended: true },
    { name: "Drink Water", icon: Droplets, description: "Stay hydrated", category: "Health", frequency: "Daily", target: "8 glasses", popular: true },
    { name: "Read 20 min", icon: BookOpen, description: "Read for personal growth", category: "Growth", frequency: "Daily", target: "20 minutes", popular: true },
    { name: "Sleep by 11pm", icon: Moon, description: "Get quality rest", category: "Health", frequency: "Daily", target: "Before 11pm" },
  ],
  Health: [
    { name: "Take Vitamins", icon: Apple, description: "Daily supplement intake", category: "Health", frequency: "Daily", target: "1 serving", recommended: true },
    { name: "Stretch Routine", icon: Dumbbell, description: "15 min daily stretching", category: "Fitness", frequency: "Daily", target: "15 minutes", popular: true },
    { name: "Walk 10k Steps", icon: TrendingUp, description: "Stay active", category: "Fitness", frequency: "Daily", target: "10,000 steps" },
  ],
  Bad: [
    { name: "Smoking", icon: Cigarette, description: "Track smoke-free days", category: "Health", frequency: "Daily", target: "0 cigarettes" },
    { name: "Too much coffee", icon: Coffee, description: "Limit caffeine", category: "Health", frequency: "Daily", target: "Max 2 cups" },
    { name: "Doomscrolling", icon: Smartphone, description: "Reduce screen time", category: "Productivity", frequency: "Daily", target: "Under 30 min", popular: true },
  ],
  "To-Do": [
    { name: "Weekly Review", icon: Target, description: "Review weekly goals", category: "Productivity", frequency: "Weekly", target: "1 session" },
    { name: "Meal Prep", icon: Clock, description: "Prepare meals", category: "Health", frequency: "Weekly", target: "5 meals" },
  ],
  Archived: [],
};

type Screen = "today" | "templates" | "detail" | "set-time" | "create-custom";

const Habits = () => {
  const [activeTab, setActiveTab] = useState<Tab>("Good");
  const [activeTemplateTab, setActiveTemplateTab] = useState<TemplateTab>("Good");
  const [screen, setScreen] = useState<Screen>("today");
  const [habits, setHabits] = useState<Record<Tab, Habit[]>>(() => loadHabits());
  const [selectedTemplate, setSelectedTemplate] = useState<typeof templateHabits["Good"][0] | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; template: typeof templateHabits["Good"][0] | null }>({ open: false, template: null });
  const [pendingHabit, setPendingHabit] = useState<{ template: typeof templateHabits["Good"][0]; isBad: boolean } | null>(null);
  const [selectedTime, setSelectedTime] = useState("8:00 AM");
  const [habitFrequency, setHabitFrequency] = useState<"daily" | "custom">("daily");
  const [customName, setCustomName] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customCategory, setCustomCategory] = useState("Wellness");
  const [customIsBad, setCustomIsBad] = useState(false);
  const xp = useXP();

  // Persist every habit change to the local database (single source of truth
  // shared with offline coach suggestions and the notification scheduler).
  useEffect(() => {
    const stored = habitDB.getAll();
    const byKey = new Map(stored.map(s => [`${s.tab}|${s.name}`, s] as const));
    const next: StoredHabit[] = [];
    (Object.keys(habits) as Tab[]).forEach(tab => {
      habits[tab].forEach(h => {
        next.push(toStored(h, tab, byKey.get(`${tab}|${h.name}`)));
      });
    });
    habitDB.save(next);
  }, [habits]);

  const dayName = (d: Date) => d.toLocaleDateString("en", { weekday: "short" }).slice(0, 2);
  const isToday = (d: Date) => d.toDateString() === today.toDateString();

  const toggleHabit = (tab: Tab, index: number) => {
    const existing = habits[tab][index];
    if (!existing) return;
    const rewards = readDailyHabitRewards();
    const rewardId = `${tab}:${existing.name.trim().toLowerCase()}`;
    const habit = { ...existing, done: !existing.done };

    if (tab === "Bad") {
      if (habit.done) {
        habit.streak = 0;
        if (!rewards.bad.includes(rewardId)) {
          xp.penalizeBadHabit(habit.name);
          rewards.bad.push(rewardId);
        }
      } else if (!rewards.badResisted.includes(rewardId)) {
        // Award the existing resist bonus at most once per habit per day.
        habit.streak += 1;
        xp.addXP(10, "bad_habit_resisted");
        rewards.badResisted.push(rewardId);
      }
    } else if (habit.done) {
      habit.streak += 1;
      if (!rewards.good.includes(rewardId)) {
        xp.completeHabit(habit.streak);
        rewards.good.push(rewardId);
      }
    } else {
      // Unchecking is a correction, not a missed day. It cannot create a reward loop.
      habit.streak = Math.max(0, habit.streak - 1);
    }

    const updated: Record<Tab, Habit[]> = { ...habits, [tab]: [...habits[tab]] };
    updated[tab][index] = habit;
    const allGoodDone = updated.Good.length > 0 && updated.Good.every(h => h.done);
    if (allGoodDone && !rewards.perfectDay) {
      xp.completePerfectDay();
      rewards.perfectDay = true;
    }
    localStorage.setItem("daily_habit_rewards", JSON.stringify(rewards));
    setHabits(updated);
  };

  const handleStartHabit = (template: typeof templateHabits["Good"][0]) => {
    setConfirmDialog({ open: true, template });
  };

  const confirmStartHabit = () => {
    if (!confirmDialog.template) return;
    const t = confirmDialog.template;
    const isBadTab = activeTemplateTab === "Bad";
    // If daily frequency, ask for time
    setPendingHabit({ template: t, isBad: isBadTab });
    setConfirmDialog({ open: false, template: null });
    if (isBadTab) {
      // Bad habits don't need time scheduling
      addHabitToList(t, isBadTab, "—");
    } else {
      setHabitFrequency("daily");
      setSelectedTime("8:00 AM");
      setScreen("set-time");
    }
  };

  const addHabitToList = (t: typeof templateHabits["Good"][0], isBad: boolean, time: string) => {
    const targetTab: Tab = isBad ? "Bad" : "Good";
    const newHabit: Habit = {
      name: t.name,
      icon: t.icon,
      streak: 0,
      done: false,
      description: t.description,
      category: t.category,
      frequency: t.frequency,
      target: t.target,
      isBad: isBad,
      time: time,
    };
    setHabits(prev => ({
      ...prev,
      [targetTab]: [...prev[targetTab], newHabit],
    }));
    setPendingHabit(null);
    setScreen("today");
    xp.addXP(5, "habit_started");
  };

  const confirmTimeSelection = () => {
    if (!pendingHabit) return;
    addHabitToList(pendingHabit.template, pendingHabit.isBad, selectedTime);
  };

  const currentHabits = habits[activeTab];
  const currentTemplates = templateHabits[activeTemplateTab];
  const recommended = currentTemplates.filter(t => t.recommended);
  const popular = currentTemplates.filter(t => t.popular);
  const rest = currentTemplates.filter(t => !t.recommended && !t.popular);

  // Build time-grouped timetable from all habits
  const buildTimeGroups = () => {
    const allItems: (Habit & { tab: Tab; idx: number })[] = [];
    (Object.keys(habits) as Tab[]).forEach(tab => {
      habits[tab].forEach((h, idx) => allItems.push({ ...h, tab, idx }));
    });

    const groups: Record<string, (Habit & { tab: Tab; idx: number })[]> = {};
    const unscheduled: (Habit & { tab: Tab; idx: number })[] = [];

    allItems.forEach(h => {
      if (!h.time || h.time === "—") {
        unscheduled.push(h);
      } else {
        if (!groups[h.time]) groups[h.time] = [];
        groups[h.time].push(h);
      }
    });

    // Sort time keys chronologically
    const parseTime = (t: string) => {
      const [time, period] = t.split(" ");
      const [rawHours, minutes] = time.split(":").map(Number);
      let hours = rawHours;
      if (period === "PM" && hours !== 12) hours += 12;
      if (period === "AM" && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };

    const sortedKeys = Object.keys(groups).sort((a, b) => parseTime(a) - parseTime(b));
    return { groups, sortedKeys, unscheduled };
  };

  const { groups: timeGroups, sortedKeys: sortedTimeKeys, unscheduled: unscheduledHabits } = buildTimeGroups();

  // Determine current time period for highlighting
  const currentHour = new Date().getHours();
  const getCurrentPeriod = () => {
    if (currentHour < 12) return "Morning";
    if (currentHour < 17) return "Afternoon";
    if (currentHour < 21) return "Evening";
    return "Night";
  };

  const getTimePeriod = (timeStr: string) => {
    const [time, period] = timeStr.split(" ");
    let [hours] = time.split(":").map(Number);
    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    if (hours < 12) return "Morning";
    if (hours < 17) return "Afternoon";
    if (hours < 21) return "Evening";
    return "Night";
  };

  const periodEmoji: Record<string, string> = {
    Morning: "🌅",
    Afternoon: "☀️",
    Evening: "🌆",
    Night: "🌙",
  };

  const currentPeriod = getCurrentPeriod();

  // CUSTOM HABIT CREATION SCREEN
  if (screen === "create-custom") {
    const handleCreateCustom = () => {
      if (!customName.trim()) return;
      const template = {
        name: customName.trim(),
        icon: customIsBad ? Cigarette : Star,
        description: customDescription.trim() || "Custom habit",
        category: customCategory,
        frequency: "Daily",
        target: "1 per day",
      };
      setPendingHabit({ template, isBad: customIsBad });
      if (customIsBad) {
        addHabitToList(template, true, "—");
        setCustomName(""); setCustomDescription("");
      } else {
        setHabitFrequency("daily");
        setSelectedTime("8:00 AM");
        setScreen("set-time");
      }
    };

    return (
      <div className="px-4 pt-6 pb-28 space-y-6">
        <button onClick={() => setScreen("templates")} className="flex items-center gap-2 text-muted-foreground text-sm">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="text-center space-y-2">
          <div className="p-3 rounded-xl bg-primary/15 mx-auto w-fit">
            <Plus size={24} className="text-primary" />
          </div>
          <h1 className="text-xl font-semibold">Create Custom Habit</h1>
          <p className="text-xs text-muted-foreground">Build your own habit and add it to your timeline</p>
        </div>

        <div className="bg-card rounded-lg p-4 card-shadow space-y-3">
          <div>
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Habit Name</label>
            <input value={customName} onChange={e => setCustomName(e.target.value)} placeholder="e.g. Journal, Cold shower..."
              className="w-full bg-secondary rounded-lg px-3 py-2.5 text-sm mt-1.5 placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary transition-all" />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Description (optional)</label>
            <input value={customDescription} onChange={e => setCustomDescription(e.target.value)} placeholder="Why this habit matters..."
              className="w-full bg-secondary rounded-lg px-3 py-2.5 text-sm mt-1.5 placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary transition-all" />
          </div>
        </div>

        <div className="bg-card rounded-lg p-4 card-shadow space-y-3">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Category</span>
          <div className="flex gap-2 flex-wrap">
            {["Wellness", "Fitness", "Productivity", "Health", "Growth"].map(cat => (
              <button key={cat} onClick={() => setCustomCategory(cat)}
                className={`text-xs px-3 py-1.5 rounded-lg transition-all ${customCategory === cat ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-lg p-4 card-shadow space-y-3">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Habit Type</span>
          <div className="flex gap-2">
            <button onClick={() => setCustomIsBad(false)}
              className={`flex-1 text-xs py-2.5 rounded-lg transition-all ${!customIsBad ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
              ✅ Good Habit
            </button>
            <button onClick={() => setCustomIsBad(true)}
              className={`flex-1 text-xs py-2.5 rounded-lg transition-all ${customIsBad ? "bg-destructive text-destructive-foreground" : "bg-secondary text-muted-foreground"}`}>
              🚫 Bad Habit
            </button>
          </div>
        </div>

        <button onClick={handleCreateCustom} disabled={!customName.trim()}
          className="w-full py-3.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold glow-primary transition-all hover:opacity-90 disabled:opacity-40 flex items-center justify-center gap-2">
          {customIsBad ? "Add Bad Habit" : "Choose Time →"}
        </button>
      </div>
    );
  }

  // TIME SELECTION SCREEN
  if (screen === "set-time" && pendingHabit) {
    return (
      <div className="px-4 pt-6 pb-28 space-y-6">
        <button onClick={() => { setPendingHabit(null); setScreen("templates"); }} className="flex items-center gap-2 text-muted-foreground text-sm">
          <ArrowLeft size={16} /> Back
        </button>

        <div className="text-center space-y-2">
          <div className="p-3 rounded-xl bg-primary/15 mx-auto w-fit">
            <Clock size={24} className="text-primary" />
          </div>
          <h1 className="text-xl font-semibold">Set Daily Time</h1>
          <p className="text-xs text-muted-foreground">When should "{pendingHabit.template.name}" appear on your timeline?</p>
        </div>

        {/* Frequency Toggle */}
        <div className="bg-card rounded-lg p-4 card-shadow space-y-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Frequency</span>
          <div className="flex gap-2">
            <button onClick={() => setHabitFrequency("daily")}
              className={`flex-1 text-xs py-2.5 rounded-lg transition-all ${habitFrequency === "daily" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
              Every Day
            </button>
            <button onClick={() => setHabitFrequency("custom")}
              className={`flex-1 text-xs py-2.5 rounded-lg transition-all ${habitFrequency === "custom" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
              Custom
            </button>
          </div>
        </div>

        {/* Time Picker */}
        <div className="bg-card rounded-lg p-4 card-shadow space-y-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Select Time</span>
          <div className="grid grid-cols-4 gap-2 max-h-[280px] overflow-y-auto pr-1">
            {timeSlots.map(slot => (
              <button key={slot} onClick={() => setSelectedTime(slot)}
                className={`text-[11px] py-2 rounded-lg transition-all ${selectedTime === slot ? "bg-primary text-primary-foreground glow-primary" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
                {slot}
              </button>
            ))}
          </div>
        </div>

        {/* Preview */}
        <div className="bg-card rounded-lg p-4 card-shadow">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/15">
              <pendingHabit.template.icon size={18} className="text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-medium">{pendingHabit.template.name}</h3>
              <p className="text-[10px] text-muted-foreground">{habitFrequency === "daily" ? "Every day" : "Custom"} at {selectedTime}</p>
            </div>
          </div>
        </div>

        <button onClick={confirmTimeSelection}
          className="w-full py-3.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold glow-primary transition-all hover:opacity-90 flex items-center justify-center gap-2">
          Add to Timeline <ArrowLeft size={14} className="rotate-180" />
        </button>
      </div>
    );
  }

  // LEVEL 3: Detail
  if (screen === "detail" && selectedTemplate) {
    return (
      <div className="px-4 pt-6 pb-28 space-y-6">
        <HabitConfirmDialog
          open={confirmDialog.open}
          habitName={confirmDialog.template?.name || ""}
          onConfirm={confirmStartHabit}
          onCancel={() => setConfirmDialog({ open: false, template: null })}
        />
        <button onClick={() => setScreen("templates")} className="flex items-center gap-2 text-muted-foreground text-sm">
          <ArrowLeft size={16} /> Back to Templates
        </button>
        <div className="bg-card rounded-lg p-5 card-shadow space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-secondary">
              <selectedTemplate.icon size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">{selectedTemplate.name}</h1>
              <span className="text-xs text-muted-foreground">{selectedTemplate.category}</span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">{selectedTemplate.description}</p>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Frequency</span>
              <span className="font-medium">{selectedTemplate.frequency}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Target</span>
              <span className="font-medium">{selectedTemplate.target}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">XP per completion</span>
              <span className="font-medium text-xp">+20 XP + streak bonus</span>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => handleStartHabit(selectedTemplate)} className="flex-1 py-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium glow-primary transition-all hover:opacity-90">
            Start Habit
          </button>
          <button onClick={() => setScreen("templates")} className="flex-1 py-3 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium transition-all hover:opacity-90">
            Customize
          </button>
        </div>
      </div>
    );
  }

  // LEVEL 2: Templates
  if (screen === "templates") {
    return (
      <div className="px-4 pt-6 pb-28 space-y-6">
        <HabitConfirmDialog
          open={confirmDialog.open}
          habitName={confirmDialog.template?.name || ""}
          onConfirm={confirmStartHabit}
          onCancel={() => setConfirmDialog({ open: false, template: null })}
        />
        <div className="flex items-center justify-between">
          <button onClick={() => setScreen("today")} className="flex items-center gap-2 text-muted-foreground text-sm">
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="text-lg font-semibold">Choose a Habit</h1>
          <div className="w-16" />
        </div>
        <div className="flex gap-1 bg-card rounded-lg p-1 card-shadow overflow-x-auto">
          {templateTabs.map((tab) => (
            <button key={tab} onClick={() => setActiveTemplateTab(tab)}
              className={`flex-shrink-0 text-xs font-medium py-2 px-3 rounded-md transition-all ${activeTemplateTab === tab ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {tab}
            </button>
          ))}
        </div>
        <button onClick={() => setScreen("create-custom")} className="w-full bg-card rounded-lg p-4 card-shadow flex items-center gap-3 transition-all hover:opacity-90">
          <div className="p-2 rounded-lg bg-primary/15"><Plus size={18} className="text-primary" /></div>
          <span className="text-sm font-medium">Create Custom Habit</span>
        </button>

        {recommended.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Star size={14} className="text-xp" />
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recommended for you</h2>
            </div>
            {recommended.map((t) => (
              <button key={t.name} onClick={() => { setSelectedTemplate(t); setScreen("detail"); }}
                className="w-full bg-card rounded-lg p-4 card-shadow flex items-center justify-between text-left">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-secondary"><t.icon size={18} className="text-primary" /></div>
                  <div><h3 className="text-sm font-medium">{t.name}</h3><p className="text-[10px] text-muted-foreground">{t.description}</p></div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground" />
              </button>
            ))}
          </div>
        )}

        {popular.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Flame size={14} className="text-destructive" />
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Most Popular</h2>
            </div>
            {popular.map((t) => (
              <button key={t.name} onClick={() => { setSelectedTemplate(t); setScreen("detail"); }}
                className="w-full bg-card rounded-lg p-4 card-shadow flex items-center justify-between text-left">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-secondary"><t.icon size={18} className="text-primary" /></div>
                  <div><h3 className="text-sm font-medium">{t.name}</h3><p className="text-[10px] text-muted-foreground">{t.description}</p></div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground" />
              </button>
            ))}
          </div>
        )}

        {rest.length > 0 && (
          <div className="space-y-3">
            {rest.map((t) => (
              <button key={t.name} onClick={() => { setSelectedTemplate(t); setScreen("detail"); }}
                className="w-full bg-card rounded-lg p-4 card-shadow flex items-center justify-between text-left">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-secondary"><t.icon size={18} className="text-primary" /></div>
                  <div><h3 className="text-sm font-medium">{t.name}</h3><p className="text-[10px] text-muted-foreground">{t.description}</p></div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground" />
              </button>
            ))}
          </div>
        )}

        {currentTemplates.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <p className="text-muted-foreground text-sm">No templates in this category</p>
          </div>
        )}
      </div>
    );
  }

  // LEVEL 1: Today - Timeline View
  const completedCount = Object.values(habits).flat().filter(h => h.done).length;
  const totalCount = Object.values(habits).flat().length;

  const badHabitsChecked = habits.Bad.filter(h => h.done).length;
  const aiInsight = badHabitsChecked > 0
    ? `⚠️ You're losing XP from ${badHabitsChecked} bad habit${badHabitsChecked > 1 ? "s" : ""}. Focus on breaking the cycle.`
    : xp.dailyXPLost > 0
    ? `You've lost ${xp.dailyXPLost} XP today. Stay disciplined to recover.`
    : completedCount >= totalCount * 0.8
    ? "🔥 Outstanding! You're crushing it today!"
    : "Stay focused — complete your habits to earn XP.";

  return (
    <div className="px-4 pt-6 pb-28 space-y-6">
      <HabitConfirmDialog
        open={confirmDialog.open}
        habitName={confirmDialog.template?.name || ""}
        onConfirm={confirmStartHabit}
        onCancel={() => setConfirmDialog({ open: false, template: null })}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Daily Life</h1>
          <p className="text-muted-foreground text-sm mt-1">Your daily timeline</p>
        </div>
        <button onClick={() => setScreen("templates")}
          className="p-2.5 rounded-lg bg-primary text-primary-foreground glow-primary transition-all hover:opacity-90">
          <Plus size={18} />
        </button>
      </div>

      {/* Horizontal Calendar */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
        {calendarDays.map((d, i) => (
          <div key={i} className={`flex flex-col items-center min-w-[44px] py-2 px-1 rounded-lg transition-all ${isToday(d) ? "bg-primary text-primary-foreground glow-primary" : "bg-card text-muted-foreground"}`}>
            <span className="text-[10px] font-medium">{dayName(d)}</span>
            <span className="text-sm font-semibold mt-0.5">{d.getDate()}</span>
          </div>
        ))}
      </div>

      {/* Daily XP Summary */}
      <div className="bg-card rounded-lg p-3 card-shadow flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Zap size={14} className="text-primary" />
            <span className="text-xs font-medium text-primary">+{xp.dailyXPGained}</span>
          </div>
          {xp.dailyXPLost > 0 && (
            <div className="flex items-center gap-1.5">
              <Zap size={14} className="text-destructive" />
              <span className="text-xs font-medium text-destructive">-{xp.dailyXPLost}</span>
            </div>
          )}
        </div>
        <span className="text-xs font-medium text-muted-foreground">{completedCount}/{totalCount} done</span>
      </div>
      <p className="-mt-4 text-right text-[9px] text-muted-foreground">Finish all good habits for a once-a-day +100 XP bonus.</p>

      {/* Rule-based habit tip */}
      <div className="flex items-start gap-2 bg-card rounded-lg p-3 card-shadow">
        <Brain size={14} className="text-accent mt-0.5 flex-shrink-0" />
        <p className="text-[11px] text-muted-foreground leading-relaxed">{aiInsight}</p>
      </div>

      {/* View Toggle: Timetable vs Tab */}
      <div className="flex gap-1 bg-card rounded-lg p-1 card-shadow">
        <button onClick={() => setActiveTab("Good" as Tab)}
          className={`flex-1 text-xs font-medium py-2 rounded-md transition-all ${activeTab === "Good" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
          📅 Timetable
        </button>
        <button onClick={() => setActiveTab("Bad")}
          className={`flex-1 text-xs font-medium py-2 rounded-md transition-all ${activeTab === "Bad" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
          🚫 Bad
        </button>
        <button onClick={() => setActiveTab("To-Do")}
          className={`flex-1 text-xs font-medium py-2 rounded-md transition-all ${activeTab === "To-Do" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
          📝 To-Do
        </button>
      </div>
      {activeTab === "Bad" && <p className="text-[10px] leading-relaxed text-muted-foreground">Mark a slip to lose XP. Each slip penalty and the +10 XP resist reward can apply only once per habit each day; toggling repeatedly won’t farm points.</p>}

      {/* TIME-BASED TIMETABLE VIEW */}
      {activeTab === "Good" ? (
        sortedTimeKeys.length > 0 || unscheduledHabits.length > 0 ? (
          <div className="space-y-4">
            {/* Group by time period */}
            {(() => {
              let lastPeriod = "";
              const elements: React.ReactNode[] = [];

              sortedTimeKeys.forEach((timeKey) => {
                const period = getTimePeriod(timeKey);
                const isCurrentPeriod = period === currentPeriod;

                // Period header
                if (period !== lastPeriod) {
                  lastPeriod = period;
                  elements.push(
                    <div key={`period-${period}`} className={`flex items-center gap-2 pt-2 ${isCurrentPeriod ? "opacity-100" : "opacity-60"}`}>
                      <span className="text-sm">{periodEmoji[period]}</span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{period}</span>
                      {isCurrentPeriod && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary/20 text-primary font-semibold">NOW</span>}
                      <div className="flex-1 h-px bg-border" />
                    </div>
                  );
                }

                const habitsInSlot = timeGroups[timeKey];
                const allDone = habitsInSlot.every(h => h.done);

                elements.push(
                  <div key={`time-${timeKey}`} className="relative">
                    {/* Time header */}
                    <div className={`flex items-center gap-2 mb-2 ${isCurrentPeriod ? "" : "opacity-70"}`}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${allDone ? "bg-primary/20" : "bg-card"} card-shadow`}>
                        <Clock size={14} className={allDone ? "text-primary" : "text-muted-foreground"} />
                      </div>
                      <span className={`text-sm font-bold ${allDone ? "text-primary" : "text-foreground"}`}>{timeKey}</span>
                      <span className="text-[10px] text-muted-foreground">{habitsInSlot.filter(h => h.done).length}/{habitsInSlot.length}</span>
                      {allDone && <span className="text-[10px] text-primary font-medium">✓ Done</span>}
                    </div>

                    {/* Stacked habits under this time */}
                    <div className="ml-5 pl-5 border-l-2 border-border space-y-2">
                      {habitsInSlot.map((habit) => {
                        const isBad = habit.isBad;
                        return (
                          <div
                            key={`${habit.tab}-${habit.idx}-${habit.name}`}
                            className={`flex items-center gap-3 bg-card rounded-lg p-3 card-shadow transition-all duration-300 ${
                              habit.done && !isBad ? "ring-1 ring-primary/30" : ""
                            } ${habit.done && isBad ? "ring-1 ring-destructive/30" : ""}`}
                            style={habit.done && !isBad ? { boxShadow: "0 0 12px hsl(145 70% 50% / 0.1)" } : undefined}
                          >
                            <div className={`p-2 rounded-lg flex-shrink-0 ${isBad ? "bg-destructive/15" : "bg-secondary"}`}>
                              <habit.icon size={16} className={isBad ? "text-destructive" : "text-primary"} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-medium">{habit.name}</h3>
                              <div className="flex items-center gap-2">
                                <StreakFire streak={habit.streak} />
                                {habit.done && !isBad && (
                                  <span className="text-[10px] font-medium text-primary">+{20 + 5 * habit.streak} XP</span>
                                )}
                                {habit.done && isBad && (
                                  <span className="text-[10px] font-medium text-destructive">XP penalty</span>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => toggleHabit(habit.tab, habit.idx)}
                              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                                habit.done && !isBad
                                  ? "bg-primary border-primary text-primary-foreground scale-110"
                                  : habit.done && isBad
                                  ? "bg-destructive border-destructive text-destructive-foreground scale-110"
                                  : "border-muted-foreground hover:border-primary hover:scale-105"
                              }`}
                              style={habit.done ? { animation: "toggle-bounce 0.3s ease-out" } : undefined}
                            >
                              {habit.done && <span className="text-xs">✓</span>}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              });

              {/* Unscheduled habits */}
              if (unscheduledHabits.length > 0) {
                elements.push(
                  <div key="unscheduled" className="pt-2">
                    <div className="flex items-center gap-2 mb-2 opacity-60">
                      <span className="text-sm">📌</span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Anytime</span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                    <div className="ml-5 pl-5 border-l-2 border-border/50 space-y-2">
                      {unscheduledHabits.map((habit) => {
                        const isBad = habit.isBad;
                        return (
                          <div key={`unsched-${habit.tab}-${habit.idx}`}
                            className={`flex items-center gap-3 bg-card rounded-lg p-3 card-shadow transition-all duration-300 ${
                              habit.done && isBad ? "ring-1 ring-destructive/30" : ""
                            }`}>
                            <div className={`p-2 rounded-lg flex-shrink-0 ${isBad ? "bg-destructive/15" : "bg-secondary"}`}>
                              <habit.icon size={16} className={isBad ? "text-destructive" : "text-primary"} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-medium">{habit.name}</h3>
                              <StreakFire streak={habit.streak} />
                            </div>
                            <button onClick={() => toggleHabit(habit.tab, habit.idx)}
                              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                                habit.done && isBad
                                  ? "bg-destructive border-destructive text-destructive-foreground scale-110"
                                  : habit.done
                                  ? "bg-primary border-primary text-primary-foreground scale-110"
                                  : "border-muted-foreground hover:border-primary hover:scale-105"
                              }`}
                              style={habit.done ? { animation: "toggle-bounce 0.3s ease-out" } : undefined}>
                              {habit.done && <span className="text-xs">✓</span>}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              return elements;
            })()}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <p className="text-muted-foreground text-sm">No habits scheduled yet</p>
            <button onClick={() => setScreen("templates")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium glow-primary transition-all hover:opacity-90">
              <Plus size={16} /> Add Your First Habit
            </button>
          </div>
        )
      ) : (
        /* TAB-BASED VIEW for Bad / To-Do */
        currentHabits.length > 0 ? (
          <div className="space-y-2">
            {currentHabits.map((habit, index) => {
              const isBad = activeTab === "Bad";
              return (
                <div key={`${habit.name}-${index}`}
                  className={`flex items-center gap-3 bg-card rounded-lg p-4 card-shadow transition-all duration-300 ${
                    habit.done && isBad ? "ring-1 ring-destructive/30" : ""
                  } ${habit.done && !isBad ? "ring-1 ring-primary/30" : ""}`}>
                  <div className={`p-2 rounded-lg flex-shrink-0 ${isBad ? "bg-destructive/15" : "bg-secondary"}`}>
                    <habit.icon size={18} className={isBad ? "text-destructive" : "text-primary"} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium">{habit.name}</h3>
                    <div className="flex items-center gap-2">
                      <StreakFire streak={habit.streak} />
                      {habit.done && isBad && <span className="text-[10px] font-medium text-destructive">XP penalty</span>}
                      {habit.done && !isBad && <span className="text-[10px] font-medium text-primary">+{20 + 5 * habit.streak} XP</span>}
                    </div>
                  </div>
                  <button onClick={() => toggleHabit(activeTab, index)}
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                      habit.done && isBad ? "bg-destructive border-destructive text-destructive-foreground scale-110"
                      : habit.done ? "bg-primary border-primary text-primary-foreground scale-110"
                      : "border-muted-foreground hover:border-primary hover:scale-105"
                    }`}
                    style={habit.done ? { animation: "toggle-bounce 0.3s ease-out" } : undefined}>
                    {habit.done && <span className="text-xs">✓</span>}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <p className="text-muted-foreground text-sm">No habits here yet</p>
            <button onClick={() => setScreen("templates")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium glow-primary transition-all hover:opacity-90">
              <Plus size={16} /> Create New Habit
            </button>
          </div>
        )
      )}

      {/* Perfect Day Bonus */}
      <div className="bg-card rounded-lg p-4 card-shadow">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/15"><Flame size={18} className="text-primary" /></div>
            <div>
              <h3 className="text-sm font-semibold">Perfect Day Bonus</h3>
              <p className="text-[10px] text-muted-foreground">Complete all good habits → +100 XP bonus</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes toggle-bounce {
          0% { transform: scale(0.8); }
          50% { transform: scale(1.2); }
          100% { transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
};

export default Habits;
