import { runPythonCore } from "@/lib/pythonRuntime";

/**
 * Unified Local Database Layer
 * All app data persists in localStorage with structured keys and versioning.
 */
const DB_VERSION = "2.0";
const DB_PREFIX = "ld_";
// ─── Generic Helpers ───────────────────────────────────
function getItem(key, fallback) {
    try {
        const raw = localStorage.getItem(DB_PREFIX + key);
        return raw ? JSON.parse(raw) : fallback;
    }
    catch {
        return fallback;
    }
}
function setItem(key, value) {
    localStorage.setItem(DB_PREFIX + key, JSON.stringify(value));
}
function removeItem(key) {
    localStorage.removeItem(DB_PREFIX + key);
}
export const habitDB = {
    getAll: () => getItem("habits_v2", []),
    save: (habits) => setItem("habits_v2", habits),
    add: (habit) => {
        const all = habitDB.getAll();
        all.push(habit);
        habitDB.save(all);
        return all;
    },
    update: (id, updates) => {
        const all = habitDB.getAll().map(h => h.id === id ? { ...h, ...updates } : h);
        habitDB.save(all);
        return all;
    },
    remove: (id) => {
        const all = habitDB.getAll().filter(h => h.id !== id);
        habitDB.save(all);
        return all;
    },
    toggleCompletion: (id, date) => {
        const all = habitDB.getAll().map(h => {
            if (h.id !== id)
                return h;
            const history = h.completionHistory.includes(date)
                ? h.completionHistory.filter(d => d !== date)
                : [...h.completionHistory, date];
            return { ...h, completionHistory: history, done: history.includes(date) };
        });
        habitDB.save(all);
        return all;
    },
};
export const workoutDB = {
    getAll: () => getItem("workouts_v2", []),
    save: (workouts) => setItem("workouts_v2", workouts),
    add: (workout) => {
        const all = workoutDB.getAll();
        all.push(workout);
        workoutDB.save(all);
        return all;
    },
    update: (id, updates) => {
        const all = workoutDB.getAll().map(w => w.id === id ? { ...w, ...updates } : w);
        workoutDB.save(all);
        return all;
    },
    remove: (id) => {
        const all = workoutDB.getAll().filter(w => w.id !== id);
        workoutDB.save(all);
        return all;
    },
};
export const workoutLogDB = {
    getAll: () => getItem("workout_logs_v2", []),
    save: (logs) => setItem("workout_logs_v2", logs),
    add: (log) => {
        const all = workoutLogDB.getAll();
        all.push(log);
        workoutLogDB.save(all);
        return all;
    },
    getByDate: (date) => workoutLogDB.getAll().filter(l => l.date === date),
};
export const nutritionDB = {
    getAll: () => getItem("nutrition_v2", []),
    save: (foods) => setItem("nutrition_v2", foods),
    getByDate: (date) => nutritionDB.getAll().filter(f => f.date === date),
    add: (food) => {
        const all = nutritionDB.getAll();
        all.push(food);
        nutritionDB.save(all);
        return all;
    },
};
export const supplementDB = {
    getAll: () => {
        const current = getItem("supplements_v2", []);
        // Older Gym builds wrote this same key without the ld_ namespace. Merge once
        // by id so Fuel and Train share one source of truth without losing history.
        try {
            const legacyRaw = localStorage.getItem("supplements_v2");
            if (legacyRaw === null)
                return current;
            const legacy = JSON.parse(legacyRaw);
            if (!Array.isArray(legacy))
                return current;
            const merged = [...new Map([...legacy, ...current].filter(Boolean).map(item => [item.id, item])).values()];
            setItem("supplements_v2", merged);
            localStorage.removeItem("supplements_v2");
            return merged;
        }
        catch {
            return current;
        }
    },
    save: (supps) => setItem("supplements_v2", supps),
    getByDate: (date) => supplementDB.getAll().filter(s => s.date === date),
    add: (supp) => {
        const all = supplementDB.getAll();
        all.push(supp);
        supplementDB.save(all);
        return all;
    },
    toggle: (id) => {
        const all = supplementDB.getAll().map(s => s.id === id ? { ...s, taken: !s.taken } : s);
        supplementDB.save(all);
        return all;
    },
};
export function getSupplementTotals(date) {
    return runPythonCore("supplementTotals", { entries: supplementDB.getAll(), day: date });
}
export const transformDB = {
    getAll: () => getItem("transform_photos", []),
    save: (photos) => setItem("transform_photos", photos),
    add: (photo) => {
        const all = transformDB.getAll();
        all.push(photo);
        transformDB.save(all);
        return all;
    },
    remove: (id) => {
        const all = transformDB.getAll().filter(p => p.id !== id);
        transformDB.save(all);
        return all;
    },
};
const defaultSettings = {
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
    get: () => getItem("settings_v2", defaultSettings),
    save: (settings) => setItem("settings_v2", settings),
    update: (updates) => {
        const current = settingsDB.get();
        const updated = { ...current, ...updates };
        settingsDB.save(updated);
        return updated;
    },
};
export const notificationLogDB = {
    getAll: () => getItem("notification_log", []),
    save: (entries) => setItem("notification_log", entries),
    add: (entry) => {
        const all = notificationLogDB.getAll();
        all.unshift(entry); // newest first
        // Keep last 50
        if (all.length > 50)
            all.length = 50;
        notificationLogDB.save(all);
        return all;
    },
    markRead: (id) => {
        const all = notificationLogDB.getAll().map(n => n.id === id ? { ...n, read: true } : n);
        notificationLogDB.save(all);
        return all;
    },
    getUnreadCount: () => notificationLogDB.getAll().filter(n => !n.read).length,
};
export const dailyStatsDB = {
    getAll: () => getItem("daily_stats", []),
    save: (stats) => setItem("daily_stats", stats),
    getToday: () => {
        const today = new Date().toISOString().split("T")[0];
        return dailyStatsDB.getAll().find(s => s.date === today);
    },
    updateToday: (updates) => {
        const today = new Date().toISOString().split("T")[0];
        const all = dailyStatsDB.getAll();
        const idx = all.findIndex(s => s.date === today);
        if (idx >= 0) {
            all[idx] = { ...all[idx], ...updates };
        }
        else {
            all.push({ date: today, habitsCompleted: 0, habitsTotal: 0, workoutMinutes: 0, xpGained: 0, xpLost: 0, streakDay: 0, ...updates });
        }
        dailyStatsDB.save(all);
        return all;
    },
};
const CHAT_KEY = "chats_v3";
const LAST_OPENED_KEY = "chats_last_opened_v1";
function migrateLegacyChat() {
    try {
        const legacy = localStorage.getItem(DB_PREFIX + "chat_history");
        if (!legacy)
            return;
        const store = getItem(CHAT_KEY, {});
        if (!store["quick-buddy"]) {
            store["quick-buddy"] = JSON.parse(legacy);
            setItem(CHAT_KEY, store);
        }
        localStorage.removeItem(DB_PREFIX + "chat_history");
    }
    catch {
        /* ignore */
    }
}
migrateLegacyChat();
export const chatDB = {
    getMessages: (personaId) => {
        const store = getItem(CHAT_KEY, {});
        return store[personaId] || [];
    },
    saveMessages: (personaId, messages) => {
        const store = getItem(CHAT_KEY, {});
        store[personaId] = messages;
        setItem(CHAT_KEY, store);
    },
    clear: (personaId) => {
        const store = getItem(CHAT_KEY, {});
        delete store[personaId];
        setItem(CHAT_KEY, store);
    },
    getLastMessage: (personaId) => {
        const msgs = chatDB.getMessages(personaId);
        return msgs.length > 0 ? msgs[msgs.length - 1] : null;
    },
    getAllStore: () => getItem(CHAT_KEY, {}),
    markOpened: (personaId) => {
        const map = getItem(LAST_OPENED_KEY, {});
        map[personaId] = Date.now();
        setItem(LAST_OPENED_KEY, map);
    },
    getLastOpened: (personaId) => {
        const map = getItem(LAST_OPENED_KEY, {});
        return map[personaId] || 0;
    },
};
const GROWTH_KEY = "growth_system_v1";
const emptyGrowthStore = { version: 1, goals: [], completions: [] };
const readGrowthStore = () => {
    const stored = getItem(GROWTH_KEY, emptyGrowthStore);
    return stored.version === 1
        ? { version: 1, goals: Array.isArray(stored.goals) ? stored.goals : [], completions: Array.isArray(stored.completions) ? stored.completions : [] }
        : emptyGrowthStore;
};
export const getQuestPeriod = (cadence, date = new Date()) => {
    const today = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return runPythonCore("questPeriod", { cadence, today });
};
export const growthDB = {
    getState: readGrowthStore,
    saveGoals: (goals) => {
        const current = readGrowthStore();
        setItem(GROWTH_KEY, { ...current, goals });
    },
    addGoal: (goal) => {
        const current = readGrowthStore();
        setItem(GROWTH_KEY, { ...current, goals: [goal, ...current.goals] });
    },
    completeGoal: (id) => {
        const current = readGrowthStore();
        setItem(GROWTH_KEY, {
            ...current,
            goals: current.goals.map(goal => goal.id === id ? { ...goal, completedAt: new Date().toISOString() } : goal),
        });
    },
    completeQuest: (template, date = new Date()) => {
        const current = readGrowthStore();
        const period = getQuestPeriod(template.cadence, date);
        if (current.completions.some(item => item.templateId === template.id && item.period === period))
            return false;
        const completion = { id: `${template.id}:${period}`, templateId: template.id, domain: template.domain, period, completedAt: date.toISOString() };
        setItem(GROWTH_KEY, { ...current, completions: [completion, ...current.completions].slice(0, 1500) });
        return true;
    },
    isQuestComplete: (template, date = new Date()) => {
        const period = getQuestPeriod(template.cadence, date);
        return readGrowthStore().completions.some(item => item.templateId === template.id && item.period === period);
    },
};
const WEARABLE_KEY = "wearable_stats_v2";
export const wearableDB = {
    getAll: () => {
        const current = getItem(WEARABLE_KEY, []);
        if (current.length)
            return current;
        // Preserve prior manually entered activity and any sleep values already stored by older builds.
        const old = getItem("wearable_stats_v1", []);
        if (!old.length)
            return [];
        const migrated = old.map(({ date, steps, activeMinutes, activeCaloriesKcal, sleepHours, updatedAt }) => ({ date, steps, activeMinutes, activeCaloriesKcal, sleepHours, source: "manual", updatedAt }));
        setItem(WEARABLE_KEY, migrated);
        return migrated;
    },
    getForDate: (date) => wearableDB.getAll().find(item => item.date === date) || null,
    save: (stats) => {
        const next = [stats, ...wearableDB.getAll().filter(item => item.date !== stats.date)].slice(0, 365);
        setItem(WEARABLE_KEY, next);
        return stats;
    },
};
export const wearableConnectionDB = {
    get: () => getItem("wearable_connection_v1", null),
    save: (value) => setItem("wearable_connection_v1", value),
    clear: () => { removeItem("wearable_connection_v1"); removeItem(WEARABLE_KEY); removeItem("wearable_stats_v1"); },
};
const DEVICE_LOCAL_BACKUP_KEYS = new Set([
    "on_device_model_path_v1",
    "on_device_coach_enabled",
    "on_device_backend",
    "on_device_quant",
    "on_device_maxTokens",
    "web_qwen_model_ready_v1",
    "coach_runtime_status_v1",
]);
const APP_STORAGE_KEYS = new Set([
    "auth_logged_in", "auth_onboarded", "user_profile", "xp_state_v2", "app_theme", "measurement_system",
    "gym_workouts", "workout_mode", "training_schedule_saved_v1", "nutrition_foods", "daily_missions",
    "daily_habit_rewards", "transformation_photos", "supplements_v2", "wearable_stats_v1",
    "training_days_v1", "training_focus_by_day_v1",
    ...DEVICE_LOCAL_BACKUP_KEYS,
]);
const MAX_BACKUP_CHARACTERS = 10 * 1024 * 1024;
const isAppStorageKey = key => key.startsWith(DB_PREFIX) || APP_STORAGE_KEYS.has(key);
export const createLocalBackup = () => {
    const entries = {};
    for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        // Export only app-owned records; never copy other apps' same-origin keys.
        if (key && isAppStorageKey(key) && !DEVICE_LOCAL_BACKUP_KEYS.has(key)) {
            const value = localStorage.getItem(key);
            if (value !== null)
                entries[key] = value;
        }
    }
    const backup = { appId: "leveling-a-habit-tracker", schemaVersion: 1, exportedAt: new Date().toISOString(), entries };
    if (JSON.stringify(backup).length > MAX_BACKUP_CHARACTERS)
        throw new Error("This backup is too large. Remove some stored photos and try again.");
    return backup;
};
export const restoreLocalBackup = (backup) => {
    if (!backup || typeof backup !== "object")
        throw new Error("This file is not a valid app backup.");
    const value = backup;
    if (value.appId !== "leveling-a-habit-tracker" || value.schemaVersion !== 1 || !value.entries || typeof value.entries !== "object" || Array.isArray(value.entries)) {
        throw new Error("This backup is not compatible with this app version.");
    }
    if (Object.entries(value.entries).reduce((total, [key, item]) => total + key.length + (typeof item === "string" ? item.length : 0), 0) > MAX_BACKUP_CHARACTERS)
        throw new Error("This backup is too large to import safely.");
    const entries = Object.entries(value.entries).filter(([key]) => !DEVICE_LOCAL_BACKUP_KEYS.has(key));
    if (entries.some(([key, item]) => !key || !isAppStorageKey(key) || typeof item !== "string"))
        throw new Error("The backup contains an invalid data entry.");
    const previous = {};
    for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key && isAppStorageKey(key) && !DEVICE_LOCAL_BACKUP_KEYS.has(key))
            previous[key] = localStorage.getItem(key) || "";
    }
    try {
        Object.keys(previous).forEach(key => localStorage.removeItem(key));
        entries.forEach(([key, item]) => localStorage.setItem(key, item));
    }
    catch (error) {
        for (let index = localStorage.length - 1; index >= 0; index -= 1) {
            const key = localStorage.key(index);
            if (key && isAppStorageKey(key) && !DEVICE_LOCAL_BACKUP_KEYS.has(key))
                localStorage.removeItem(key);
        }
        Object.entries(previous).forEach(([key, item]) => localStorage.setItem(key, item));
        throw error;
    }
};
export const bodyStatsHistoryDB = {
    getAll: () => getItem("body_stats_history", [])
        .filter(entry => Number.isFinite(Date.parse(entry.date)) && Number.isFinite(entry.weight) && Number.isFinite(entry.height))
        .sort((a, b) => Date.parse(a.date) - Date.parse(b.date)),
    save: (entries) => setItem("body_stats_history", [...entries].sort((a, b) => Date.parse(a.date) - Date.parse(b.date))),
    add: (entry) => {
        const all = bodyStatsHistoryDB.getAll();
        // A same-day edit replaces that day's measurement instead of creating a
        // false trend from repeated edits or duplicate imports.
        const sameDayIndex = all.findIndex(item => item.date === entry.date);
        if (sameDayIndex >= 0)
            all[sameDayIndex] = entry;
        else
            all.push(entry);
        bodyStatsHistoryDB.save(all);
        return bodyStatsHistoryDB.getAll();
    },
    getLatest: () => {
        const all = bodyStatsHistoryDB.getAll();
        return all.length > 0 ? all[all.length - 1] : null;
    },
    getFirst: () => {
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
