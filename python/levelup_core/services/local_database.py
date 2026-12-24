"""Python-owned local data and repository layer for the offline app.

SQLite is the in-process database. A small JavaScript adapter mirrors committed
key/value changes to browser/Android localStorage so existing installations keep
their data and the app remains synchronous and usable offline.
"""

from __future__ import annotations

import json
import random
import sqlite3
import time
from datetime import date, datetime, timezone
from typing import Any


DB_VERSION = "2.0"
DB_PREFIX = "ld_"
MAX_BACKUP_CHARACTERS = 10 * 1024 * 1024
DEVICE_LOCAL_BACKUP_KEYS = {
    "on_device_model_path_v1", "on_device_coach_enabled", "on_device_backend",
    "on_device_quant", "on_device_maxTokens", "gymtrainer_ai_model_ready_v1",
    "coach_runtime_status_v1",
}
APP_STORAGE_KEYS = {
    "auth_logged_in", "auth_onboarded", "user_profile", "xp_state_v2", "app_theme",
    "measurement_system", "gym_workouts", "workout_mode", "training_schedule_saved_v1",
    "nutrition_foods", "daily_missions", "daily_habit_rewards", "transformation_photos",
    "supplements_v2", "wearable_stats_v1", "training_days_v1", "training_focus_by_day_v1",
    *DEVICE_LOCAL_BACKUP_KEYS,
}

COLLECTION_KEYS = {
    "habits": "ld_habits_v2", "workouts": "ld_workouts_v2", "workoutLogs": "ld_workout_logs_v2",
    "nutrition": "ld_nutrition_v2", "supplements": "ld_supplements_v2",
    "transformPhotos": "ld_transform_photos", "settings": "ld_settings_v2",
    "notificationLog": "ld_notification_log", "dailyStats": "ld_daily_stats",
    "chats": "ld_chats_v3", "lastOpened": "ld_chats_last_opened_v1",
    "growth": "ld_growth_system_v1", "wearable": "ld_wearable_stats_v2",
    "wearableConnection": "ld_wearable_connection_v1", "bodyStats": "ld_body_stats_history",
    "usageAnalytics": "ld_usage_events_v1",
}

DEFAULT_SETTINGS = {
    "language": "en", "theme": "dark", "focusMode": False,
    "notifications": {
        "habitReminders": True, "workoutAlerts": True, "missionNotifs": True,
        "smartTiming": True, "maxPerDay": 3, "quietHoursStart": "22:00",
        "quietHoursEnd": "07:00", "permissionGranted": False,
    },
}
EMPTY_GROWTH = {"version": 1, "goals": [], "completions": []}


class LocalSQLiteStore:
    """SQLite key/value adapter with ordered keys and explicit sync changes."""

    def __init__(self) -> None:
        self.connection = sqlite3.connect(":memory:")
        self.connection.execute("CREATE TABLE IF NOT EXISTS app_storage (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        self.changes: dict[str, str | None] = {}

    def initialize(self, entries: list[list[str]]) -> None:
        with self.connection:
            self.connection.execute("DELETE FROM app_storage")
            self.connection.executemany(
                "INSERT OR REPLACE INTO app_storage (key, value) VALUES (?, ?)",
                [(str(key), str(value)) for key, value in entries if isinstance(key, str)],
            )
        self.changes.clear()

    def begin(self) -> None:
        self.changes.clear()
        self.connection.execute("BEGIN")

    def commit(self) -> dict[str, Any]:
        self.connection.commit()
        changed = {key: value for key, value in self.changes.items() if value is not None}
        removed = [key for key, value in self.changes.items() if value is None]
        self.changes.clear()
        return {"set": changed, "remove": removed}

    def rollback(self) -> None:
        self.connection.rollback()
        self.changes.clear()

    def get(self, key: str) -> str | None:
        row = self.connection.execute("SELECT value FROM app_storage WHERE key = ?", (str(key),)).fetchone()
        return row[0] if row else None

    def set(self, key: str, value: Any) -> None:
        key, value = str(key), str(value)
        self.connection.execute(
            "INSERT INTO app_storage (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            (key, value),
        )
        self.changes[key] = value

    def remove(self, key: str) -> None:
        key = str(key)
        self.connection.execute("DELETE FROM app_storage WHERE key = ?", (key,))
        self.changes[key] = None

    def clear(self) -> None:
        keys = self.keys()
        self.connection.execute("DELETE FROM app_storage")
        self.changes.update({key: None for key in keys})

    def keys(self) -> list[str]:
        return [row[0] for row in self.connection.execute("SELECT key FROM app_storage ORDER BY rowid")]

    def key(self, index: int) -> str | None:
        keys = self.keys()
        return keys[index] if 0 <= index < len(keys) else None

    def json_get(self, key: str, fallback: Any) -> Any:
        raw = self.get(key)
        if raw is None:
            return fallback
        try:
            return json.loads(raw)
        except (TypeError, ValueError):
            return fallback

    def json_set(self, key: str, value: Any) -> None:
        self.set(key, json.dumps(value, separators=(",", ":"), ensure_ascii=False))


STORE = LocalSQLiteStore()


def _collection(key: str, fallback: Any) -> Any:
    return STORE.json_get(key, fallback)


def _save(key: str, value: Any) -> None:
    STORE.json_set(key, value)


def _array(collection: str) -> list[Any]:
    value = _collection(COLLECTION_KEYS[collection], [])
    return value if isinstance(value, list) else []


def _dict(collection: str, fallback: Any = None) -> Any:
    value = _collection(COLLECTION_KEYS[collection], fallback)
    return value if isinstance(value, dict) else ({} if fallback is None else fallback)


def _today(args: dict[str, Any]) -> str:
    return str(args.get("today") or date.today().isoformat())


def _period(cadence: str, day: str) -> str:
    if cadence == "daily":
        return day
    try:
        parsed = date.fromisoformat(day)
        return "week-" + (parsed.fromordinal(parsed.toordinal() - parsed.weekday())).isoformat()
    except ValueError:
        return "week-" + day


def migrate_legacy_data() -> None:
    """Migrate legacy keys once while preserving every existing user record."""
    supplements_key = COLLECTION_KEYS["supplements"]
    current = STORE.json_get(supplements_key, [])
    legacy_raw = STORE.get("supplements_v2")
    if legacy_raw is not None:
        try:
            legacy = json.loads(legacy_raw)
        except ValueError:
            legacy = []
        if isinstance(legacy, list):
            merged = {item.get("id"): item for item in [*legacy, *(current if isinstance(current, list) else [])] if isinstance(item, dict)}
            _save(supplements_key, list(merged.values()))
            STORE.remove("supplements_v2")

    chat_key = COLLECTION_KEYS["chats"]
    legacy_chat = STORE.get("ld_chat_history")
    if legacy_chat:
        try:
            old_messages = json.loads(legacy_chat)
            chats = _dict("chats", {})
            if isinstance(old_messages, list) and "quick-buddy" not in chats:
                chats["quick-buddy"] = old_messages
                _save(chat_key, chats)
            STORE.remove("ld_chat_history")
        except ValueError:
            pass

    wearable_key = COLLECTION_KEYS["wearable"]
    current_wearables = STORE.json_get(wearable_key, [])
    if not current_wearables:
        old = STORE.json_get("ld_wearable_stats_v1", [])
        if isinstance(old, list) and old:
            migrated = [{k: item.get(k) for k in ("date", "steps", "activeMinutes", "activeCaloriesKcal", "sleepHours", "updatedAt")} | {"source": "manual"} for item in old if isinstance(item, dict)]
            _save(wearable_key, migrated)

    legacy_model_ready = STORE.get("web_qwen_model_ready_v1")
    if legacy_model_ready is not None:
        if STORE.get("gymtrainer_ai_model_ready_v1") is None:
            STORE.set("gymtrainer_ai_model_ready_v1", legacy_model_ready)
        STORE.remove("web_qwen_model_ready_v1")


def _valid_backup_key(key: str) -> bool:
    return key.startswith(DB_PREFIX) or key in APP_STORAGE_KEYS


def _backup() -> dict[str, Any]:
    entries = {}
    for key in STORE.keys():
        if _valid_backup_key(key) and key not in DEVICE_LOCAL_BACKUP_KEYS:
            value = STORE.get(key)
            if value is not None:
                entries[key] = value
    backup = {"appId": "leveling-a-habit-tracker", "schemaVersion": 1,
              "exportedAt": datetime.now(timezone.utc).isoformat(), "entries": entries}
    if len(json.dumps(backup, ensure_ascii=False)) > MAX_BACKUP_CHARACTERS:
        raise ValueError("This backup is too large. Remove some stored photos and try again.")
    return backup


def _restore(backup: Any) -> None:
    if not isinstance(backup, dict):
        raise ValueError("This file is not a valid app backup.")
    entries = backup.get("entries")
    if backup.get("appId") != "leveling-a-habit-tracker" or backup.get("schemaVersion") != 1 or not isinstance(entries, dict):
        raise ValueError("This backup is not compatible with this app version.")
    if sum(len(str(key)) + (len(value) if isinstance(value, str) else 0) for key, value in entries.items()) > MAX_BACKUP_CHARACTERS:
        raise ValueError("This backup is too large to import safely.")
    filtered = {key: value for key, value in entries.items() if key not in DEVICE_LOCAL_BACKUP_KEYS}
    if any(not isinstance(key, str) or not _valid_backup_key(key) or not isinstance(value, str) for key, value in filtered.items()):
        raise ValueError("The backup contains an invalid data entry.")
    previous = {key: STORE.get(key) for key in STORE.keys() if _valid_backup_key(key) and key not in DEVICE_LOCAL_BACKUP_KEYS}
    try:
        for key in previous:
            STORE.remove(key)
        for key, value in filtered.items():
            STORE.set(key, value)
    except Exception:
        for key in list(STORE.keys()):
            if _valid_backup_key(key) and key not in DEVICE_LOCAL_BACKUP_KEYS:
                STORE.remove(key)
        for key, value in previous.items():
            if value is not None:
                STORE.set(key, value)
        raise


def local_database_operation(args: dict[str, Any]) -> Any:
    """Run a complete synchronous repository action in Python/SQLite."""
    entity, action, data = str(args.get("entity", "")), str(args.get("action", "")), args.get("data") or {}
    if action == "migrate":
        migrate_legacy_data()
        return True
    if action == "backup":
        return _backup()
    if action == "restore":
        _restore(data.get("backup"))
        return True
    if action == "info":
        keys = [key for key in STORE.keys() if key.startswith(DB_PREFIX)]
        size = sum(len(STORE.get(key) or "") for key in keys)
        return {"version": DB_VERSION, "tables": len(keys), "sizeKB": round(size / 1024), "keys": keys}

    if entity == "auth":
        if action == "getState":
            profile = STORE.json_get("user_profile", None)
            return {"isLoggedIn": STORE.get("auth_logged_in") == "true",
                    "hasCompletedOnboarding": STORE.get("auth_onboarded") == "true",
                    "profile": profile if isinstance(profile, dict) else None}
        if action in {"login", "signup"}:
            email, password = str(data.get("email", "")).strip(), str(data.get("password", ""))
            if not email or len(password) < 4:
                return {"ok": False}
            STORE.set("auth_logged_in", "true")
            if action == "signup":
                STORE.set("auth_onboarded", "false")
            return {"ok": True, "state": local_database_operation({"entity": entity, "action": "getState", "data": {}})}
        if action == "completeOnboarding":
            profile = data.get("profile")
            if not isinstance(profile, dict):
                raise ValueError("A valid local profile is required.")
            STORE.json_set("user_profile", profile)
            STORE.set("auth_logged_in", "true")
            STORE.set("auth_onboarded", "true")
            return {"ok": True, "state": local_database_operation({"entity": entity, "action": "getState", "data": {}})}
        if action == "updateProfile":
            profile = STORE.json_get("user_profile", None)
            if not isinstance(profile, dict):
                return None
            updates = data.get("updates") if isinstance(data.get("updates"), dict) else {}
            profile = {**profile, **updates}
            STORE.json_set("user_profile", profile)
            return profile
        if action == "logout":
            for key in ("auth_logged_in", "auth_onboarded", "user_profile"):
                STORE.remove(key)
            return {"isLoggedIn": False, "hasCompletedOnboarding": False, "profile": None}

    if entity == "xpState":
        if action == "get":
            return STORE.json_get("xp_state_v2", {"totalXP": 0, "currentXP": 0, "level": 1, "streak": 0,
                "lastLoginDate": "", "habitsCompleted": 0, "workoutsCompleted": 0, "missionsCompleted": 0,
                "perfectDays": 0, "events": [], "dailyXPGained": 0, "dailyXPLost": 0})
        if action == "save":
            STORE.json_set("xp_state_v2", data.get("state", {}))
            return data.get("state", {})
        if action in {"apply", "dailyLogin"}:
            from levelup_core.client_runtime import (
                bad_habit_penalty, begin_daily_login, habit_xp_reward, process_xp, workout_xp_reward,
            )
            state = STORE.json_get("xp_state_v2", {})
            event_type = str(data.get("eventType", "unknown"))
            timestamp = int(data.get("timestamp", time.time() * 1000))
            if action == "dailyLogin":
                result = begin_daily_login(state, str(data.get("today", "")), timestamp)
                state = result["state"]
            else:
                amount = float(data.get("amount", 0))
                if event_type == "habit_complete": amount = habit_xp_reward(data.get("streakDays", 0))
                elif event_type == "workout_complete": amount = workout_xp_reward(data.get("sets", 0), data.get("reps", 0), data.get("difficulty", 1))
                elif event_type == "bad_habit": amount = bad_habit_penalty(str(data.get("habitName", "")))
                elif event_type in {"mission_complete", "perfect_day"}: amount = 100
                updated = dict(state)
                if event_type == "habit_complete": updated["habitsCompleted"] = int(updated.get("habitsCompleted", 0)) + 1
                elif event_type == "workout_complete": updated["workoutsCompleted"] = int(updated.get("workoutsCompleted", 0)) + 1
                elif event_type == "mission_complete": updated["missionsCompleted"] = int(updated.get("missionsCompleted", 0)) + 1
                elif event_type == "perfect_day": updated["perfectDays"] = int(updated.get("perfectDays", 0)) + 1
                result = process_xp(updated, amount, event_type, timestamp)
                state = result["state"]
            STORE.json_set("xp_state_v2", state)
            return {**result, "state": state}

    if entity == "nutritionLog":
        if action in {"add", "update", "remove", "getAll"}:
            from levelup_core.client_runtime import _get_nutrition_entries
            entries = _get_nutrition_entries()
            if action == "getAll": return entries
            if action == "add":
                entry = data.get("entry")
                if not isinstance(entry, dict) or not entry.get("id") or any(str(item.get("id")) == str(entry.get("id")) for item in entries):
                    raise ValueError("Invalid or duplicate food entry.")
                entries.append(entry)
            elif action == "update":
                changed = False
                for item in entries:
                    if str(item.get("id")) == str(data.get("id")):
                        checked = (data.get("updates") or {}).get("checked")
                        if isinstance(checked, bool): item["checked"] = checked
                        changed = True
                        break
                if not changed: return entries
            else:
                entries = [item for item in entries if str(item.get("id")) != str(data.get("id"))]
            STORE.set("nutrition_foods", json.dumps(entries, separators=(",", ":")))
            return entries

    if entity == "notificationPolicy":
        from levelup_core.services.notification_policy import notification_policy
        return notification_policy(STORE, action, data)

    if entity == "trainingSchedule":
        from levelup_core.client_runtime import default_training_days, filter_training_days
        if action == "getDefaults":
            return default_training_days(data.get("frequency", 3))
        if action == "getDays":
            raw = STORE.get("training_days_v1")
            try:
                stored = json.loads(raw) if raw is not None else None
            except ValueError:
                stored = None
            return filter_training_days(stored, 6) if isinstance(stored, list) else default_training_days(data.get("frequency", 3))
        if action == "saveDays":
            days = filter_training_days(data.get("days"), 6)
            STORE.set("training_days_v1", json.dumps(days, separators=(",", ":")))
            return days
        if action == "getMode":
            return "home" if STORE.get("workout_mode") == "home" else "gym"
        if action == "getFocusMap":
            focus = STORE.json_get("training_focus_by_day_v1", {})
            return focus if isinstance(focus, dict) else {}
        if action == "saveFocus":
            focus = STORE.json_get("training_focus_by_day_v1", {})
            if not isinstance(focus, dict): focus = {}
            day, value = str(data.get("day")), data.get("focus")
            if value == "auto": focus.pop(day, None)
            else: focus[day] = value
            STORE.set("training_focus_by_day_v1", json.dumps(focus, separators=(",", ":")))
            return focus

    if entity == "habits":
        items = _array(entity)
        if action == "getAll": return items
        if action == "save": _save(COLLECTION_KEYS[entity], data.get("items", [])); return True
        if action == "add": items.append(data.get("item")); _save(COLLECTION_KEYS[entity], items); return items
        if action == "update": items = [{**item, **data.get("updates", {})} if item.get("id") == data.get("id") else item for item in items]; _save(COLLECTION_KEYS[entity], items); return items
        if action == "remove": items = [item for item in items if item.get("id") != data.get("id")]; _save(COLLECTION_KEYS[entity], items); return items
        if action == "toggleCompletion":
            out = []
            for item in items:
                if item.get("id") != data.get("id"):
                    out.append(item); continue
                history = item.get("completionHistory") if isinstance(item.get("completionHistory"), list) else []
                history = [day for day in history if day != data.get("date")] if data.get("date") in history else [*history, data.get("date")]
                out.append({**item, "completionHistory": history, "done": data.get("date") in history})
            _save(COLLECTION_KEYS[entity], out); return out

    if entity in {"workouts", "workoutLogs", "nutrition", "transformPhotos"}:
        items = _array(entity)
        if action == "getAll": return items
        if action == "save": _save(COLLECTION_KEYS[entity], data.get("items", [])); return True
        if action == "add": items.append(data.get("item")); _save(COLLECTION_KEYS[entity], items); return items
        if action == "update": items = [{**item, **data.get("updates", {})} if item.get("id") == data.get("id") else item for item in items]; _save(COLLECTION_KEYS[entity], items); return items
        if action == "remove": items = [item for item in items if item.get("id") != data.get("id")]; _save(COLLECTION_KEYS[entity], items); return items
        if action == "getByDate": return [item for item in items if item.get("date") == data.get("date")]

    if entity == "supplements":
        items = _array(entity)
        if action == "getAll":
            legacy_raw = STORE.get("supplements_v2")
            if legacy_raw is not None:
                try:
                    legacy = json.loads(legacy_raw)
                except ValueError:
                    legacy = []
                if isinstance(legacy, list):
                    merged = {item.get("id"): item for item in [*legacy, *items] if isinstance(item, dict)}
                    items = list(merged.values())
                    _save(COLLECTION_KEYS[entity], items)
                    STORE.remove("supplements_v2")
            return items
        if action == "save": _save(COLLECTION_KEYS[entity], data.get("items", [])); return True
        if action == "add": items.append(data.get("item")); _save(COLLECTION_KEYS[entity], items); return items
        if action == "getByDate": return [item for item in items if item.get("date") == data.get("date")]
        if action == "toggle": items = [{**item, "taken": not bool(item.get("taken"))} if item.get("id") == data.get("id") else item for item in items]; _save(COLLECTION_KEYS[entity], items); return items

    if entity == "settings":
        value = _dict(entity, DEFAULT_SETTINGS)
        if action == "get": return value
        if action == "save": _save(COLLECTION_KEYS[entity], data.get("value", DEFAULT_SETTINGS)); return True
        if action == "update": value = {**value, **data.get("updates", {})}; _save(COLLECTION_KEYS[entity], value); return value

    if entity == "notificationLog":
        items = _array(entity)
        if action == "getAll": return items
        if action == "save": _save(COLLECTION_KEYS[entity], data.get("items", [])); return True
        if action == "add": items = [data.get("item"), *items][:50]; _save(COLLECTION_KEYS[entity], items); return items
        if action == "markRead": items = [{**item, "read": True} if item.get("id") == data.get("id") else item for item in items]; _save(COLLECTION_KEYS[entity], items); return items
        if action == "unreadCount": return sum(not item.get("read") for item in items)

    if entity == "usageAnalytics":
        items = _array(entity)
        if action == "track":
            timestamp = int(time.time() * 1000)
            event_id = f"{timestamp:x}{random.randrange(36 ** 4):04x}"
            items.append({"id": event_id, "ts": timestamp, "screen": data.get("screen"), "action": data.get("eventAction"), "meta": data.get("meta")})
            _save(COLLECTION_KEYS[entity], items[-500:])
            return True
        if action == "getAll": return items
        if action == "getRecent":
            cutoff = int(time.time() * 1000) - max(0, float(data.get("days", 0))) * 86400000
            return [item for item in items if item.get("ts", 0) >= cutoff]
        if action == "clear":
            STORE.remove(COLLECTION_KEYS[entity]); return True

    if entity == "dailyStats":
        items = _array(entity)
        if action == "getAll": return items
        if action == "save": _save(COLLECTION_KEYS[entity], data.get("items", [])); return True
        if action == "getToday": return next((item for item in items if item.get("date") == _today(data)), None)
        if action == "updateToday":
            today = _today(data)
            defaults = {"date": today, "habitsCompleted": 0, "habitsTotal": 0, "workoutMinutes": 0, "xpGained": 0, "xpLost": 0, "streakDay": 0}
            index = next((index for index, item in enumerate(items) if item.get("date") == today), None)
            updated = {**(items[index] if index is not None else defaults), **data.get("updates", {})}
            if index is not None:
                items[index] = updated
            else:
                items.append(updated)
            _save(COLLECTION_KEYS[entity], items); return items

    if entity == "chats":
        chats = _dict("chats", {})
        if action == "getMessages": return chats.get(data.get("personaId"), [])
        if action == "saveMessages": chats[data.get("personaId")] = data.get("messages", []); _save(COLLECTION_KEYS["chats"], chats); return True
        if action == "clear": chats.pop(data.get("personaId"), None); _save(COLLECTION_KEYS["chats"], chats); return True
        if action == "getLastMessage":
            messages = chats.get(data.get("personaId"), []); return messages[-1] if messages else None
        if action == "getAllStore": return chats
        if action == "markOpened":
            opened = _dict("lastOpened", {}); opened[data.get("personaId")] = data.get("timestamp", 0); _save(COLLECTION_KEYS["lastOpened"], opened); return True
        if action == "getLastOpened": return _dict("lastOpened", {}).get(data.get("personaId"), 0)

    if entity == "growth":
        state = _dict(entity, EMPTY_GROWTH)
        if state.get("version") != 1: state = {**EMPTY_GROWTH}
        state = {"version": 1, "goals": state.get("goals", []) if isinstance(state.get("goals"), list) else [], "completions": state.get("completions", []) if isinstance(state.get("completions"), list) else []}
        if action == "getState": return state
        if action == "saveGoals": state["goals"] = data.get("goals", []); _save(COLLECTION_KEYS[entity], state); return True
        if action == "addGoal": state["goals"] = [data.get("goal"), *state["goals"]]; _save(COLLECTION_KEYS[entity], state); return True
        if action == "completeGoal":
            state["goals"] = [{**goal, "completedAt": data.get("completedAt")} if goal.get("id") == data.get("id") else goal for goal in state["goals"]]
            _save(COLLECTION_KEYS[entity], state); return True
        if action in {"completeQuest", "isQuestComplete"}:
            template = data.get("template", {})
            period = _period(template.get("cadence", "weekly"), data.get("today", date.today().isoformat()))
            complete = any(item.get("templateId") == template.get("id") and item.get("period") == period for item in state["completions"])
            if action == "isQuestComplete": return complete
            if complete: return False
            state["completions"] = [{"id": f"{template.get('id')}:{period}", "templateId": template.get("id"), "domain": template.get("domain"), "period": period, "completedAt": data.get("completedAt")}, *state["completions"]][:1500]
            _save(COLLECTION_KEYS[entity], state); return True

    if entity == "wearable":
        items = _array(entity)
        if action == "getAll":
            if not items:
                old = STORE.json_get("ld_wearable_stats_v1", [])
                if isinstance(old, list) and old:
                    items = [{k: item.get(k) for k in ("date", "steps", "activeMinutes", "activeCaloriesKcal", "sleepHours", "updatedAt")} | {"source": "manual"} for item in old if isinstance(item, dict)]
                    _save(COLLECTION_KEYS[entity], items)
            return items
        if action == "getForDate": return next((item for item in items if item.get("date") == data.get("date")), None)
        if action == "save":
            stats = data.get("stats", {})
            items = [stats, *[item for item in items if item.get("date") != stats.get("date")]][:365]
            _save(COLLECTION_KEYS[entity], items); return stats

    if entity == "wearableConnection":
        if action == "get": return _collection(COLLECTION_KEYS[entity], None)
        if action == "save": _save(COLLECTION_KEYS[entity], data.get("value")); return True
        if action == "clear":
            for key in (COLLECTION_KEYS[entity], COLLECTION_KEYS["wearable"], "ld_wearable_stats_v1"):
                STORE.remove(key)
            return True

    if entity == "bodyStats":
        items = [item for item in _array(entity) if isinstance(item.get("date"), str) and _valid_number(item.get("weight")) and _valid_number(item.get("height"))]
        items.sort(key=lambda item: _date_sort_key(item.get("date")))
        if action == "getAll": return items
        if action == "save": _save(COLLECTION_KEYS[entity], sorted(data.get("items", []), key=lambda item: _date_sort_key(item.get("date")))); return True
        if action == "add":
            entry = data.get("entry", {})
            items = [item for item in items if item.get("date") != entry.get("date")]
            items.append(entry); items.sort(key=lambda item: _date_sort_key(item.get("date")))
            _save(COLLECTION_KEYS[entity], items); return items
        if action == "getLatest": return items[-1] if items else None
        if action == "getFirst": return items[0] if items else None

    raise ValueError(f"Unsupported local database operation: {entity}.{action}")


def _valid_number(value: Any) -> bool:
    try:
        number = float(value)
        return number == number and abs(number) != float("inf")
    except (TypeError, ValueError):
        return False


def _date_sort_key(value: str) -> float:
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
    except (TypeError, ValueError, OverflowError):
        return float("inf")


def storage_operation(args: dict[str, Any]) -> Any:
    action = args.get("action")
    if action == "initialize":
        STORE.initialize(args.get("entries", [])); return True
    if action == "get": return STORE.get(args.get("key", ""))
    if action == "set": STORE.set(args.get("key", ""), args.get("value", "")); return True
    if action == "remove": STORE.remove(args.get("key", "")); return True
    if action == "clear": STORE.clear(); return True
    if action == "length": return len(STORE.keys())
    if action == "key": return STORE.key(int(args.get("index", -1)))
    raise ValueError(f"Unsupported storage operation: {action}")


def execute_database(operation: str, args: dict[str, Any]) -> dict[str, Any]:
    """Wrap operations in one SQLite transaction and return adapter sync changes."""
    STORE.begin()
    try:
        result = storage_operation(args) if operation == "databaseStorage" else local_database_operation(args)
        persistence = STORE.commit()
        return {"value": result, "persistence": persistence}
    except Exception:
        STORE.rollback()
        raise
