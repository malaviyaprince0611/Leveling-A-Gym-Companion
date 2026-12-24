"""Deterministic notification policy; browser notification APIs stay in the UI adapter."""

from __future__ import annotations

import json
import random
import re
import time
from datetime import datetime, timezone
from typing import Any


MESSAGE_POOLS = json.loads(r'''{"habit":["Your future self is watching. Make them proud 💪","Small steps today = giant leaps tomorrow 🚀","Champions don't skip habits. You're a champion 🏆","Consistency beats intensity. Let's go! 🔥","Your streak is waiting. Don't let it die 🔗","The best time was yesterday. Next best is NOW ⚡","1% better every day = 37x better in a year 📈","Discipline is choosing what you want most 🎯","You didn't come this far to only come this far 🦁","Your habits define your identity. Build wisely 🧠","Rise. Grind. Repeat. You've got this 🌅","Skip one day, skip two. Don't break the chain ⛓️"],"workout":["Iron therapy session awaits 🏋️","Your muscles are requesting attention 💪","Today's workout = tomorrow's strength 🔥","Skip the excuses, not the reps 🦾","The gym misses you. Time to show up 🏆","Pain is temporary, gains are forever 💀","Your body can handle it. Convince your mind 🧠","Every rep counts. Every set matters ⚡","Be stronger than your strongest excuse 🔗","Sweat now, shine later ✨","Your PR is waiting to be broken 🎯","No shortcuts. Just hard work and results 🦍"],"mission":["3 missions. 1 goal. Total domination 🎯","Complete today's missions = level up tonight 📈","Missions aren't optional for warriors 🦁","Your daily missions are loaded. Execute! ⚔️","Mission mode: ACTIVATED 🚀","Today's missions = tomorrow's victories 🏅","Don't just exist. Complete. Conquer. Repeat 💀","XP is waiting. Go claim it 💎","Finish all missions = unlock beast mode 🔥","The mission board is live. Your move 🎮"]}''')


def _quiet_hours(settings: dict, hour: int, minute: int) -> bool:
    notifications = settings.get("notifications", {})
    try:
        start_h, start_m = (int(part) for part in notifications.get("quietHoursStart", "22:00").split(":"))
        end_h, end_m = (int(part) for part in notifications.get("quietHoursEnd", "07:00").split(":"))
        if not (0 <= start_h < 24 and 0 <= end_h < 24 and 0 <= start_m < 60 and 0 <= end_m < 60):
            return False
    except (TypeError, ValueError):
        return False
    current, start, end = hour * 60 + minute, start_h * 60 + start_m, end_h * 60 + end_m
    return start <= current < end if start < end else current >= start or current < end


def _message(store: Any, kind: str) -> str:
    pool = MESSAGE_POOLS.get(kind, MESSAGE_POOLS["habit"])
    key = f"notif_used_{kind}"
    used = store.json_get(key, [])
    used = [index for index in used if isinstance(index, int)] if isinstance(used, list) else []
    available = [index for index in range(len(pool)) if index not in used]
    if not available:
        used, available = [], list(range(len(pool)))
    selected = random.choice(available)
    store.json_set(key, [*used, selected])
    return pool[selected]


def _schedule(store: Any) -> list[dict[str, Any]]:
    habits = store.json_get("ld_habits_v2", [])
    busy = set()
    for habit in habits if isinstance(habits, list) else []:
        match = re.fullmatch(r"\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*", str(habit.get("time", "")), re.I)
        if match:
            hour, minute = int(match.group(1)), int(match.group(2))
            meridiem = match.group(3).upper()
            if 1 <= hour <= 12 and minute < 60:
                hour = hour % 12 + (12 if meridiem == "PM" else 0)
                busy.add(hour)
    candidates = [
        {"hour": 8, "minute": 0, "type": "habit"},
        {"hour": 13, "minute": 30, "type": "workout"},
        {"hour": 19, "minute": 0, "type": "mission"},
    ]
    available = [slot for slot in candidates if slot["hour"] not in busy and slot["hour"] - 1 not in busy]
    return available or [
        {"hour": 9, "minute": 0, "type": "habit"},
        {"hour": 14, "minute": 0, "type": "workout"},
        {"hour": 19, "minute": 0, "type": "mission"},
    ]


def notification_policy(store: Any, action: str, args: dict[str, Any]) -> Any:
    if action == "messageCatalog":
        return MESSAGE_POOLS
    if action == "getUniqueMessage":
        return _message(store, str(args.get("type", "habit")))
    if action == "schedulerConfig":
        settings = store.json_get("ld_settings_v2", {})
        notifications = (settings or {}).get("notifications", {})
        return {"enabled": any(notifications.get(key, True) for key in ("habitReminders", "workoutAlerts", "missionNotifs")), "schedule": _schedule(store)}
    if action == "scheduleWindow":
        slot = args.get("slot", {})
        return args.get("hour") == slot.get("hour") and slot.get("minute", 0) <= args.get("minute", -1) < slot.get("minute", 0) + 5
    if action == "send":
        kind = str(args.get("type", "habit"))
        settings = store.json_get("ld_settings_v2", {})
        notifications = (settings or {}).get("notifications", {})
        enabled_key = {"habit": "habitReminders", "workout": "workoutAlerts", "mission": "missionNotifs"}.get(kind)
        if enabled_key is None or not notifications.get(enabled_key, True):
            return {"sent": False}
        hour, minute = int(args.get("hour", 0)), int(args.get("minute", 0))
        if _quiet_hours(settings or {}, hour, minute):
            return {"sent": False}
        today = str(args.get("today", ""))
        log = store.json_get("ld_notification_log", [])
        logged_today = [item for item in log if str(item.get("timestamp", "")).startswith(today)] if isinstance(log, list) else []
        if len(logged_today) >= max(0, int(notifications.get("maxPerDay", 3))):
            return {"sent": False}
        message = str(args.get("customMessage") or _message(store, kind))
        title = {"habit": "🔥 Habit Reminder", "workout": "💪 Workout Alert", "mission": "🎯 Mission Update"}[kind]
        timestamp = str(args.get("timestamp") or datetime.now(timezone.utc).isoformat())
        event_id = f"notif_{int(time.time() * 1000)}_{random.randrange(36 ** 4):04x}"
        log = [{"id": event_id, "type": kind, "message": message, "timestamp": timestamp, "read": False}, *(log if isinstance(log, list) else [])][:50]
        store.json_set("ld_notification_log", log)
        return {"sent": True, "type": kind, "title": title, "message": message, "timestamp": int(time.time() * 1000)}
    raise ValueError(f"Unsupported notification policy action: {action}")
