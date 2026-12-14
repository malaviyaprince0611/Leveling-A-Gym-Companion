import type { GrowthGoal, GrowthGoalProposal, QuestCompletion, QuestTemplate } from "@/lib/growthTypes";

/**
 * Unified Local Database Layer
 * All app data persists in localStorage with structured keys and versioning.
 */

const DB_VERSION = "2.0";
const DB_PREFIX = "ld_";

// ─── Generic Helpers ───────────────────────────────────
function getItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(DB_PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setItem<T>(key: string, value: T): void {
  localStorage.setItem(DB_PREFIX + key, JSON.stringify(value));
}

function removeItem(key: string): void {
  localStorage.removeItem(DB_PREFIX + key);
}

// ─── Habit Store ───────────────────────────────────────
export interface StoredHabit {
  id: string;
  name: string;
  icon: string;
  streak: number;
  done: boolean;
  description: string;
  category: string;
  frequency: string;
  target: string;
  time: string;
  isBad: boolean;
  tab: "Good" | "Bad" | "To-Do" | "Archived";
  createdAt: string;
  completionHistory: string[]; // dates completed
}

export const habitDB = {
  getAll: (): StoredHabit[] => getItem("habits_v2", []),
  save: (habits: StoredHabit[]) => setItem("habits_v2", habits),
  add: (habit: StoredHabit) => {
    const all = habitDB.getAll();
    all.push(habit);
    habitDB.save(all);
    return all;
  },
  update: (id: string, updates: Partial<StoredHabit>) => {
    const all = habitDB.getAll().map(h => h.id === id ? { ...h, ...updates } : h);
    habitDB.save(all);
    return all;
  },
  remove: (id: string) => {
    const all = habitDB.getAll().filter(h => h.id !== id);
    habitDB.save(all);
    return all;
  },
  toggleCompletion: (id: string, date: string) => {
    const all = habitDB.getAll().map(h => {
      if (h.id !== id) return h;
      const history = h.completionHistory.includes(date)
        ? h.completionHistory.filter(d => d !== date)
        : [...h.completionHistory, date];
      return { ...h, completionHistory: history, done: history.includes(date) };
    });
    habitDB.save(all);
    return all;
  },
};

// ─── Workout Store ─────────────────────────────────────
export interface StoredWorkout {
  id: string;
  name: string;
  type: string;
  difficulty: number;
  exercises: { name: string; sets: number; reps: number; rest: number; completed: number }[];
  completed: boolean;
  createdAt: string;
}

export const workoutDB = {
  getAll: (): StoredWorkout[] => getItem("workouts_v2", []),
  save: (workouts: StoredWorkout[]) => setItem("workouts_v2", workouts),
  add: (workout: StoredWorkout) => {
    const all = workoutDB.getAll();
    all.push(workout);
    workoutDB.save(all);
    return all;
  },
  update: (id: string, updates: Partial<StoredWorkout>) => {
    const all = workoutDB.getAll().map(w => w.id === id ? { ...w, ...updates } : w);
    workoutDB.save(all);
    return all;
  },
  remove: (id: string) => {
    const all = workoutDB.getAll().filter(w => w.id !== id);
    workoutDB.save(all);
    return all;
  },
};

// ─── Workout Logs ──────────────────────────────────────
export interface StoredWorkoutLog {
  id: string;
  date: string;
  exercises: { name: string; sets: { weight: number; reps: number; timestamp: string }[] }[];
  duration: number;
  xpEarned: number;
}

export const workoutLogDB = {
  getAll: (): StoredWorkoutLog[] => getItem("workout_logs_v2", []),
  save: (logs: StoredWorkoutLog[]) => setItem("workout_logs_v2", logs),
  add: (log: StoredWorkoutLog) => {
    const all = workoutLogDB.getAll();
    all.push(log);
    workoutLogDB.save(all);
    return all;
  },
  getByDate: (date: string) => workoutLogDB.getAll().filter(l => l.date === date),
};

// ─── Nutrition Store ───────────────────────────────────
export interface StoredFood {
  id: string;
  name: string;
  protein: number;
  carbs: number;
  calories: number;
  checked: boolean;
  date: string;
}

export const nutritionDB = {
  getAll: (): StoredFood[] => getItem("nutrition_v2", []),
  save: (foods: StoredFood[]) => setItem("nutrition_v2", foods),
  getByDate: (date: string) => nutritionDB.getAll().filter(f => f.date === date),
  add: (food: StoredFood) => {
    const all = nutritionDB.getAll();
    all.push(food);
    nutritionDB.save(all);
    return all;
  },
};

// ─── Supplement Tracking ───────────────────────────────
export interface StoredSupplement {
  id: string;
  name: string;
  dosage: string;
  /** Grams of protein from the product label (not powder scoop weight). */
  proteinGrams?: number;
  /** Label amount recorded for tracking; the app does not prescribe a dose. */
  creatineGrams?: number;
  time: string;
  taken: boolean;
  date: string;
  category: "protein" | "creatine" | "other";
}

export const supplementDB = {
  getAll: (): StoredSupplement[] => {
    const current = getItem<StoredSupplement[]>("supplements_v2", []);
    // Older Gym builds wrote this same key without the ld_ namespace. Merge once
    // by id so Fuel and Train share one source of truth without losing history.
    try {
      const legacyRaw = localStorage.getItem("supplements_v2");
      if (legacyRaw === null) return current;
      const legacy = JSON.parse(legacyRaw) as StoredSupplement[];
      if (!Array.isArray(legacy)) return current;
      const merged = [...new Map([...legacy, ...current].filter(Boolean).map(item => [item.id, item])).values()];
      setItem("supplements_v2", merged);
      localStorage.removeItem("supplements_v2");
      return merged;
    } catch { return current; }
  },
  save: (supps: StoredSupplement[]) => setItem("supplements_v2", supps),
  getByDate: (date: string) => supplementDB.getAll().filter(s => s.date === date),
  add: (supp: StoredSupplement) => {
    const all = supplementDB.getAll();
    all.push(supp);
    supplementDB.save(all);
    return all;
  },
  toggle: (id: string) => {
    const all = supplementDB.getAll().map(s => s.id === id ? { ...s, taken: !s.taken } : s);
    supplementDB.save(all);
    return all;
  },
};

export function getSupplementTotals(date: string): { proteinGrams: number; creatineGrams: number } {
  return supplementDB.getByDate(date).filter(item => item.taken).reduce((totals, item) => ({
    proteinGrams: totals.proteinGrams + (item.category === "protein" ? item.proteinGrams || 0 : 0),
    creatineGrams: totals.creatineGrams + (item.category === "creatine" ? item.creatineGrams || 0 : 0),
  }), { proteinGrams: 0, creatineGrams: 0 });
}

// ─── Transformation Photos ─────────────────────────────
export interface StoredTransformPhoto {
  id: string;
  date: string;
  imageData: string; // base64
  weight?: number;
  note?: string;
}

export const transformDB = {
  getAll: (): StoredTransformPhoto[] => getItem("transform_photos", []),
  save: (photos: StoredTransformPhoto[]) => setItem("transform_photos", photos),
  add: (photo: StoredTransformPhoto) => {
    const all = transformDB.getAll();
    all.push(photo);
    transformDB.save(all);
    return all;
  },
  remove: (id: string) => {
    const all = transformDB.getAll().filter(p => p.id !== id);
    transformDB.save(all);
    return all;
  },
};

// ─── Settings Store ────────────────────────────────────
export interface AppSettings {
  language: string;
  theme: "dark" | "light";
  focusMode: boolean;
  notifications: {
    habitReminders: boolean;
    workoutAlerts: boolean;
    missionNotifs: boolean;
    smartTiming: boolean;
    maxPerDay: number;
    quietHoursStart: string;
    quietHoursEnd: string;
    permissionGranted: boolean;
  };
}

const defaultSettings: AppSettings = {
  language: "en",
  theme: "dark",
  focusMode: false,
  notifications: {
    habitReminders: true,
    workoutAlerts: true,
    missionNotifs: true,
    smartTiming: true,
    maxPerDay: 3,
    quietHoursStart: "22:00",
    quietHoursEnd: "07:00",
    permissionGranted: false,
  },
};

export const settingsDB = {
  get: (): AppSettings => getItem("settings_v2", defaultSettings),
  save: (settings: AppSettings) => setItem("settings_v2", settings),
  update: (updates: Partial<AppSettings>) => {
    const current = settingsDB.get();
    const updated = { ...current, ...updates };
    settingsDB.save(updated);
    return updated;
  },
};

// ─── Notification Log ──────────────────────────────────
export interface NotificationEntry {
  id: string;
  type: "habit" | "workout" | "mission";
  message: string;
  timestamp: string;
  read: boolean;
}

export const notificationLogDB = {
  getAll: (): NotificationEntry[] => getItem("notification_log", []),
  save: (entries: NotificationEntry[]) => setItem("notification_log", entries),
  add: (entry: NotificationEntry) => {
    const all = notificationLogDB.getAll();
    all.unshift(entry); // newest first
    // Keep last 50
    if (all.length > 50) all.length = 50;
    notificationLogDB.save(all);
    return all;
  },
  markRead: (id: string) => {
    const all = notificationLogDB.getAll().map(n => n.id === id ? { ...n, read: true } : n);
    notificationLogDB.save(all);
    return all;
  },
  getUnreadCount: () => notificationLogDB.getAll().filter(n => !n.read).length,
};

// ─── Daily Stats ───────────────────────────────────────
export interface DailyStats {
  date: string;
  habitsCompleted: number;
  habitsTotal: number;
  workoutMinutes: number;
  xpGained: number;
  xpLost: number;
  streakDay: number;
}

export const dailyStatsDB = {
  getAll: (): DailyStats[] => getItem("daily_stats", []),
  save: (stats: DailyStats[]) => setItem("daily_stats", stats),
  getToday: (): DailyStats | undefined => {
    const today = new Date().toISOString().split("T")[0];
    return dailyStatsDB.getAll().find(s => s.date === today);
  },
  updateToday: (updates: Partial<DailyStats>) => {
    const today = new Date().toISOString().split("T")[0];
    const all = dailyStatsDB.getAll();
    const idx = all.findIndex(s => s.date === today);
    if (idx >= 0) {
      all[idx] = { ...all[idx], ...updates };
    } else {
      all.push({ date: today, habitsCompleted: 0, habitsTotal: 0, workoutMinutes: 0, xpGained: 0, xpLost: 0, streakDay: 0, ...updates });
    }
    dailyStatsDB.save(all);
    return all;
  },
};

// ─── Chat History (multi-persona) ──────────────────────
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  goalProposal?: GrowthGoalProposal;
  goalSaved?: boolean;
}

type ChatStore = Record<string, ChatMessage[]>;
const CHAT_KEY = "chats_v3";
const LAST_OPENED_KEY = "chats_last_opened_v1";

function migrateLegacyChat() {
  try {
    const legacy = localStorage.getItem(DB_PREFIX + "chat_history");
    if (!legacy) return;
    const store = getItem<ChatStore>(CHAT_KEY, {});
    if (!store["quick-buddy"]) {
      store["quick-buddy"] = JSON.parse(legacy);
      setItem(CHAT_KEY, store);
    }
    localStorage.removeItem(DB_PREFIX + "chat_history");
  } catch {
    /* ignore */
  }
}
migrateLegacyChat();

export const chatDB = {
  getMessages: (personaId: string): ChatMessage[] => {
    const store = getItem<ChatStore>(CHAT_KEY, {});
    return store[personaId] || [];
  },
  saveMessages: (personaId: string, messages: ChatMessage[]) => {
    const store = getItem<ChatStore>(CHAT_KEY, {});
    store[personaId] = messages;
    setItem(CHAT_KEY, store);
  },
  clear: (personaId: string) => {
    const store = getItem<ChatStore>(CHAT_KEY, {});
    delete store[personaId];
    setItem(CHAT_KEY, store);
  },
  getLastMessage: (personaId: string): ChatMessage | null => {
    const msgs = chatDB.getMessages(personaId);
    return msgs.length > 0 ? msgs[msgs.length - 1] : null;
  },
  getAllStore: (): ChatStore => getItem<ChatStore>(CHAT_KEY, {}),
  markOpened: (personaId: string) => {
    const map = getItem<Record<string, number>>(LAST_OPENED_KEY, {});
    map[personaId] = Date.now();
    setItem(LAST_OPENED_KEY, map);
  },
  getLastOpened: (personaId: string): number => {
    const map = getItem<Record<string, number>>(LAST_OPENED_KEY, {});
    return map[personaId] || 0;
  },
};

// ─── Offline-first whole-life growth system ─────────────────
interface GrowthStore {
  version: 1;
  goals: GrowthGoal[];
  completions: QuestCompletion[];
}

const GROWTH_KEY = "growth_system_v1";
const emptyGrowthStore: GrowthStore = { version: 1, goals: [], completions: [] };
const readGrowthStore = (): GrowthStore => {
  const stored = getItem<Partial<GrowthStore>>(GROWTH_KEY, emptyGrowthStore);
  return stored.version === 1
    ? { version: 1, goals: Array.isArray(stored.goals) ? stored.goals : [], completions: Array.isArray(stored.completions) ? stored.completions : [] }
    : emptyGrowthStore;
};

const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const getQuestPeriod = (cadence: QuestTemplate["cadence"], date = new Date()) => {
  if (cadence === "daily") return localDateKey(date);
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
  return `week-${localDateKey(monday)}`;
};

export const growthDB = {
  getState: readGrowthStore,
  saveGoals: (goals: GrowthGoal[]) => {
    const current = readGrowthStore();
    setItem<GrowthStore>(GROWTH_KEY, { ...current, goals });
  },
  addGoal: (goal: GrowthGoal) => {
    const current = readGrowthStore();
    setItem<GrowthStore>(GROWTH_KEY, { ...current, goals: [goal, ...current.goals] });
  },
  completeGoal: (id: string) => {
    const current = readGrowthStore();
    setItem<GrowthStore>(GROWTH_KEY, {
      ...current,
      goals: current.goals.map(goal => goal.id === id ? { ...goal, completedAt: new Date().toISOString() } : goal),
    });
  },
  completeQuest: (template: QuestTemplate, date = new Date()) => {
    const current = readGrowthStore();
    const period = getQuestPeriod(template.cadence, date);
    if (current.completions.some(item => item.templateId === template.id && item.period === period)) return false;
    const completion: QuestCompletion = { id: `${template.id}:${period}`, templateId: template.id, domain: template.domain, period, completedAt: date.toISOString() };
    setItem<GrowthStore>(GROWTH_KEY, { ...current, completions: [completion, ...current.completions].slice(0, 1500) });
    return true;
  },
  isQuestComplete: (template: QuestTemplate, date = new Date()) => {
    const period = getQuestPeriod(template.cadence, date);
    return readGrowthStore().completions.some(item => item.templateId === template.id && item.period === period);
  },
};

// ─── Local wearable/manual activity snapshots ─────────────────
export interface WearableStats {
  date: string;
  steps?: number;
  activeMinutes?: number;
  activeCaloriesKcal?: number;
  sleepHours?: number;
  workoutSessions?: number;
  source: "manual" | "health-connect" | "healthkit";
  updatedAt: string;
}

const WEARABLE_KEY = "wearable_stats_v2";
export const wearableDB = {
  getAll: (): WearableStats[] => {
    const current = getItem<WearableStats[]>(WEARABLE_KEY, []);
    if (current.length) return current;
    // Preserve prior manually entered activity and any sleep values already stored by older builds.
    const old = getItem<Array<{date:string;steps?:number;activeMinutes?:number;activeCaloriesKcal?:number;sleepHours?:number;source?:string;updatedAt:string}>>("wearable_stats_v1", []);
    if (!old.length) return [];
    const migrated = old.map(({date,steps,activeMinutes,activeCaloriesKcal,sleepHours,updatedAt}) => ({date,steps,activeMinutes,activeCaloriesKcal,sleepHours,source:"manual" as const,updatedAt}));
    setItem(WEARABLE_KEY, migrated);
    return migrated;
  },
  getForDate: (date: string): WearableStats | null => wearableDB.getAll().find(item => item.date === date) || null,
  save: (stats: WearableStats) => {
    const next = [stats, ...wearableDB.getAll().filter(item => item.date !== stats.date)].slice(0, 365);
    setItem(WEARABLE_KEY, next);
    return stats;
  },
};

export interface WearableConnection { platform: "android" | "ios"; connectedAt: string; lastSyncAt?: string; }
export const wearableConnectionDB = {
  get: (): WearableConnection | null => getItem("wearable_connection_v1", null),
  save: (value: WearableConnection) => setItem("wearable_connection_v1", value),
  clear: () => { removeItem("wearable_connection_v1"); removeItem(WEARABLE_KEY); removeItem("wearable_stats_v1"); },
};

export interface LocalBackup {
  appId: "leveling-a-habit-tracker";
  schemaVersion: 1;
  exportedAt: string;
  entries: Record<string, string>;
}

const DEVICE_LOCAL_BACKUP_KEYS = new Set([
  "on_device_model_path_v1",
  "on_device_coach_enabled",
  "on_device_backend",
  "on_device_quant",
  "on_device_maxTokens",
  "web_qwen_model_ready_v1",
  "coach_runtime_status_v1",
]);

export const createLocalBackup = (): LocalBackup => {
  const entries: Record<string, string> = {};
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    // Model paths, browser caches, and last-provider diagnostics are installation-specific.
    if (key && !DEVICE_LOCAL_BACKUP_KEYS.has(key)) {
      const value = localStorage.getItem(key);
      if (value !== null) entries[key] = value;
    }
  }
  return { appId: "leveling-a-habit-tracker", schemaVersion: 1, exportedAt: new Date().toISOString(), entries };
};

export const restoreLocalBackup = (backup: unknown) => {
  if (!backup || typeof backup !== "object") throw new Error("This file is not a valid app backup.");
  const value = backup as Partial<LocalBackup>;
  if (value.appId !== "leveling-a-habit-tracker" || value.schemaVersion !== 1 || !value.entries || typeof value.entries !== "object" || Array.isArray(value.entries)) {
    throw new Error("This backup is not compatible with this app version.");
  }
  const entries = Object.entries(value.entries).filter(([key]) => !DEVICE_LOCAL_BACKUP_KEYS.has(key));
  if (entries.some(([key, item]) => !key || typeof item !== "string")) throw new Error("The backup contains an invalid data entry.");
  const previous: Record<string, string> = {};
  const deviceLocal: Record<string, string> = {};
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key) {
      const item = localStorage.getItem(key) || "";
      previous[key] = item;
      if (DEVICE_LOCAL_BACKUP_KEYS.has(key)) deviceLocal[key] = item;
    }
  }
  try {
    localStorage.clear();
    entries.forEach(([key, item]) => localStorage.setItem(key, item));
    Object.entries(deviceLocal).forEach(([key, item]) => localStorage.setItem(key, item));
  } catch (error) {
    localStorage.clear();
    Object.entries(previous).forEach(([key, item]) => localStorage.setItem(key, item));
    throw error;
  }
};

// ─── Body Stats History ────────────────────────────────
export interface BodyStatEntry {
  date: string;
  weight: number;
  height: number;
}

export const bodyStatsHistoryDB = {
  getAll: (): BodyStatEntry[] => getItem<BodyStatEntry[]>("body_stats_history", [])
    .filter(entry => Number.isFinite(Date.parse(entry.date)) && Number.isFinite(entry.weight) && Number.isFinite(entry.height))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date)),
  save: (entries: BodyStatEntry[]) => setItem("body_stats_history", [...entries].sort((a, b) => Date.parse(a.date) - Date.parse(b.date))),
  add: (entry: BodyStatEntry) => {
    const all = bodyStatsHistoryDB.getAll();
    // A same-day edit replaces that day's measurement instead of creating a
    // false trend from repeated edits or duplicate imports.
    const sameDayIndex = all.findIndex(item => item.date === entry.date);
    if (sameDayIndex >= 0) all[sameDayIndex] = entry;
    else all.push(entry);
    bodyStatsHistoryDB.save(all);
    return bodyStatsHistoryDB.getAll();
  },
  getLatest: (): BodyStatEntry | null => {
    const all = bodyStatsHistoryDB.getAll();
    return all.length > 0 ? all[all.length - 1] : null;
  },
  getFirst: (): BodyStatEntry | null => {
    const all = bodyStatsHistoryDB.getAll();
    return all.length > 0 ? all[0] : null;
  },
};

// ─── DB Info ───────────────────────────────────────────
export const getDBInfo = () => {
  const keys = Object.keys(localStorage).filter(k => k.startsWith(DB_PREFIX));
  let totalSize = 0;
  keys.forEach(k => {
    totalSize += (localStorage.getItem(k) || "").length;
  });
  return {
    version: DB_VERSION,
    tables: keys.length,
    sizeKB: Math.round(totalSize / 1024),
    keys,
  };
};
