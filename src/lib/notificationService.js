/**
 * Real-Time Notification Service
 * Uses browser Notification API + in-app toast system
 * Smart scheduling based on user behavior analysis
 */
import { settingsDB, notificationLogDB, habitDB } from "./localDatabase";
// ─── Message Pools ─────────────────────────────────────
const habitMessages = [
    "Your future self is watching. Make them proud 💪",
    "Small steps today = giant leaps tomorrow 🚀",
    "Champions don't skip habits. You're a champion 🏆",
    "Consistency beats intensity. Let's go! 🔥",
    "Your streak is waiting. Don't let it die 🔗",
    "The best time was yesterday. Next best is NOW ⚡",
    "1% better every day = 37x better in a year 📈",
    "Discipline is choosing what you want most 🎯",
    "You didn't come this far to only come this far 🦁",
    "Your habits define your identity. Build wisely 🧠",
    "Rise. Grind. Repeat. You've got this 🌅",
    "Skip one day, skip two. Don't break the chain ⛓️",
];
const workoutMessages = [
    "Iron therapy session awaits 🏋️",
    "Your muscles are requesting attention 💪",
    "Today's workout = tomorrow's strength 🔥",
    "Skip the excuses, not the reps 🦾",
    "The gym misses you. Time to show up 🏆",
    "Pain is temporary, gains are forever 💀",
    "Your body can handle it. Convince your mind 🧠",
    "Every rep counts. Every set matters ⚡",
    "Be stronger than your strongest excuse 🔗",
    "Sweat now, shine later ✨",
    "Your PR is waiting to be broken 🎯",
    "No shortcuts. Just hard work and results 🦍",
];
const missionMessages = [
    "3 missions. 1 goal. Total domination 🎯",
    "Complete today's missions = level up tonight 📈",
    "Missions aren't optional for warriors 🦁",
    "Your daily missions are loaded. Execute! ⚔️",
    "Mission mode: ACTIVATED 🚀",
    "Today's missions = tomorrow's victories 🏅",
    "Don't just exist. Complete. Conquer. Repeat 💀",
    "XP is waiting. Go claim it 💎",
    "Finish all missions = unlock beast mode 🔥",
    "The mission board is live. Your move 🎮",
];
const messagePools = {
    habit: habitMessages,
    workout: workoutMessages,
    mission: missionMessages,
};
// ─── Unique Message Selector ───────────────────────────
function getUniqueMessage(type) {
    const pool = messagePools[type] || habitMessages;
    const usedKey = `notif_used_${type}`;
    let used = [];
    try {
        used = JSON.parse(localStorage.getItem(usedKey) || "[]");
    }
    catch {
        // Fall back to an empty history if this notification setting is malformed.
    }
    const available = pool.map((_, i) => i).filter(i => !used.includes(i));
    if (available.length === 0) {
        used = [];
        localStorage.setItem(usedKey, "[]");
    }
    const finalPool = available.length > 0 ? available : pool.map((_, i) => i);
    const idx = finalPool[Math.floor(Math.random() * finalPool.length)];
    localStorage.setItem(usedKey, JSON.stringify([...used, idx]));
    return pool[idx];
}
// ─── Permission Management ─────────────────────────────
export async function requestNotificationPermission() {
    if (!("Notification" in window))
        return false;
    if (Notification.permission === "granted") {
        const settings = settingsDB.get();
        settings.notifications.permissionGranted = true;
        settingsDB.save(settings);
        return true;
    }
    if (Notification.permission === "denied")
        return false;
    const result = await Notification.requestPermission();
    const granted = result === "granted";
    const settings = settingsDB.get();
    settings.notifications.permissionGranted = granted;
    settingsDB.save(settings);
    return granted;
}
export function getNotificationPermissionStatus() {
    if (!("Notification" in window))
        return "unsupported";
    return Notification.permission;
}
// ─── Quiet Hours Check ─────────────────────────────────
function isQuietHours() {
    const settings = settingsDB.get();
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const [startH, startM] = settings.notifications.quietHoursStart.split(":").map(Number);
    const [endH, endM] = settings.notifications.quietHoursEnd.split(":").map(Number);
    const start = startH * 60 + startM;
    const end = endH * 60 + endM;
    if (start < end)
        return currentMinutes >= start && currentMinutes < end;
    return currentMinutes >= start || currentMinutes < end; // overnight quiet hours
}
// ─── Daily Limit Check ─────────────────────────────────
function canSendNotification() {
    const settings = settingsDB.get();
    const today = new Date().toISOString().split("T")[0];
    const todayNotifs = notificationLogDB.getAll().filter(n => n.timestamp.startsWith(today));
    return todayNotifs.length < settings.notifications.maxPerDay;
}
// ─── Send Notification ─────────────────────────────────
export function sendNotification(type, customMessage) {
    const settings = settingsDB.get();
    // Check if type is enabled
    if (type === "habit" && !settings.notifications.habitReminders)
        return false;
    if (type === "workout" && !settings.notifications.workoutAlerts)
        return false;
    if (type === "mission" && !settings.notifications.missionNotifs)
        return false;
    // Check quiet hours and daily limit
    if (isQuietHours())
        return false;
    if (!canSendNotification())
        return false;
    const message = customMessage || getUniqueMessage(type);
    const title = type === "habit" ? "🔥 Habit Reminder" : type === "workout" ? "💪 Workout Alert" : "🎯 Mission Update";
    // Log notification
    notificationLogDB.add({
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type,
        message,
        timestamp: new Date().toISOString(),
        read: false,
    });
    // Send browser notification
    if ("Notification" in window && Notification.permission === "granted") {
        try {
            new Notification(title, {
                body: message,
                icon: "/favicon.ico",
                badge: "/favicon.ico",
                tag: `${type}_${Date.now()}`,
                silent: false,
            });
        }
        catch {
            // Fallback: in-app notification
        }
    }
    // Always dispatch in-app notification event
    window.dispatchEvent(new CustomEvent("app_notification", {
        detail: { type, title, message, timestamp: Date.now() },
    }));
    return true;
}
// ─── Smart Scheduler ───────────────────────────────────
let schedulerInterval = null;
function analyzeUserSchedule() {
    const windows = [];
    // Check saved habit times.
    const habits = habitDB.getAll();
    const busyHours = new Set();
    habits.forEach(h => {
        if (h.time && h.time !== "—") {
            const match = h.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
            if (match) {
                let hour = parseInt(match[1]);
                if (match[3].toUpperCase() === "PM" && hour !== 12)
                    hour += 12;
                if (match[3].toUpperCase() === "AM" && hour === 12)
                    hour = 0;
                busyHours.add(hour);
            }
        }
    });
    // Find free windows: morning, afternoon, evening
    const candidates = [
        { hour: 8, minute: 0, type: "habit" },
        { hour: 13, minute: 30, type: "workout" },
        { hour: 19, minute: 0, type: "mission" },
    ];
    candidates.forEach(c => {
        if (!busyHours.has(c.hour) && !busyHours.has(c.hour - 1)) {
            windows.push(c);
        }
    });
    return windows.length > 0 ? windows : [
        { hour: 9, minute: 0, type: "habit" },
        { hour: 14, minute: 0, type: "workout" },
        { hour: 19, minute: 0, type: "mission" },
    ];
}
export function startNotificationScheduler() {
    if (schedulerInterval)
        return;
    const settings = settingsDB.get();
    if (!settings.notifications.habitReminders && !settings.notifications.workoutAlerts && !settings.notifications.missionNotifs)
        return;
    const schedule = analyzeUserSchedule();
    const sentToday = new Set();
    schedulerInterval = setInterval(() => {
        const now = new Date();
        const today = now.toISOString().split("T")[0];
        // Reset sent tracker for new day
        if (sentToday.size > 0) {
            const firstKey = Array.from(sentToday)[0];
            if (!firstKey.startsWith(today))
                sentToday.clear();
        }
        schedule.forEach(slot => {
            const key = `${today}_${slot.type}_${slot.hour}`;
            if (sentToday.has(key))
                return;
            if (now.getHours() === slot.hour && now.getMinutes() >= slot.minute && now.getMinutes() < slot.minute + 5) {
                const sent = sendNotification(slot.type);
                if (sent)
                    sentToday.add(key);
            }
        });
    }, 60000); // Check every minute
}
export function stopNotificationScheduler() {
    if (schedulerInterval) {
        clearInterval(schedulerInterval);
        schedulerInterval = null;
    }
}
// ─── Export message pools for settings preview ─────────
export { habitMessages, workoutMessages, missionMessages, getUniqueMessage };
