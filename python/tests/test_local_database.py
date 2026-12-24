import json

from levelup_core.services.local_database import STORE, execute_database


def call(entity, action, **data):
    return execute_database("localDatabase", {"entity": entity, "action": action, "data": data})


def test_sqlite_storage_persists_changes_for_the_device_adapter():
    STORE.initialize([["auth_logged_in", "true"], ["unrelated", "keep"]])
    result = execute_database("databaseStorage", {"action": "set", "key": "app_theme", "value": "dark"})
    assert result["value"] is True
    assert result["persistence"]["set"] == {"app_theme": "dark"}
    assert STORE.get("auth_logged_in") == "true"


def test_legacy_supplement_and_wearable_records_migrate_without_loss():
    old_supplement = {"id": "s1", "name": "creatine", "taken": True}
    current_supplement = {"id": "s2", "name": "protein", "taken": True}
    old_wearable = {"date": "2026-12-16", "steps": 7000, "sleepHours": 7}
    STORE.initialize([
        ["supplements_v2", json.dumps([old_supplement])],
        ["ld_supplements_v2", json.dumps([current_supplement])],
        ["ld_wearable_stats_v1", json.dumps([old_wearable])],
    ])
    call("", "migrate")
    supplements = call("supplements", "getAll")["value"]
    wearable = call("wearable", "getAll")["value"]
    assert {item["id"] for item in supplements} == {"s1", "s2"}
    assert wearable[0]["steps"] == 7000 and wearable[0]["source"] == "manual"
    assert STORE.get("supplements_v2") is None


def test_repository_crud_and_daily_updates_are_transactional():
    STORE.initialize([])
    call("habits", "add", item={"id": "h1", "completionHistory": []})
    call("habits", "toggleCompletion", id="h1", date="2026-12-16")
    assert call("habits", "getAll")["value"][0]["done"] is True
    today = call("dailyStats", "updateToday", today="2026-12-16", updates={"workoutMinutes": 30})["value"]
    assert today == [{"date": "2026-12-16", "habitsCompleted": 0, "habitsTotal": 0, "workoutMinutes": 30, "xpGained": 0, "xpLost": 0, "streakDay": 0}]


def test_backups_exclude_non_app_and_device_model_data_and_restore_atomically():
    STORE.initialize([
        ["ld_habits_v2", '[{"id":"h1"}]'],
        ["auth_logged_in", "true"],
        ["on_device_model_path_v1", "/private/model"],
        ["another_app_key", "secret"],
    ])
    backup = call("", "backup")["value"]
    assert "ld_habits_v2" in backup["entries"]
    assert "auth_logged_in" in backup["entries"]
    assert "on_device_model_path_v1" not in backup["entries"]
    assert "another_app_key" not in backup["entries"]
    call("", "restore", backup={**backup, "entries": {"ld_habits_v2": "[]"}})
    assert STORE.get("ld_habits_v2") == "[]"
    assert STORE.get("on_device_model_path_v1") == "/private/model"


def test_python_catalogs_are_the_complete_shared_domain_data():
    from levelup_core.data.catalogs import EXERCISES, FOOD_CATALOG, mealTemplates, workoutTemplates
    from levelup_core.services.food_db import get_food_catalog

    assert len(EXERCISES) >= 80
    assert len(FOOD_CATALOG) >= 100
    assert len(workoutTemplates) >= 12
    assert len(mealTemplates) >= 14
    vegan = get_food_catalog("vegan")
    assert vegan and all("vegan" in food.diet for food in vegan)
    assert all(food.serving and food.serving_basis for food in vegan)


def test_python_notification_policy_enforces_quiet_hours_and_logs_once():
    STORE.initialize([["ld_settings_v2", json.dumps({"notifications": {
        "habitReminders": True, "workoutAlerts": True, "missionNotifs": True,
        "quietHoursStart": "22:00", "quietHoursEnd": "07:00", "maxPerDay": 1,
    }})]])
    first = call("notificationPolicy", "send", type="habit", today="2026-12-16", hour=10, minute=0, timestamp="2026-12-16T10:00:00Z")["value"]
    second = call("notificationPolicy", "send", type="workout", today="2026-12-16", hour=10, minute=5, timestamp="2026-12-16T10:05:00Z")["value"]
    quiet = call("notificationPolicy", "send", type="mission", today="2026-12-16", hour=23, minute=0, timestamp="2026-12-16T23:00:00Z")["value"]
    assert first["sent"] is True
    assert second["sent"] is False
    assert quiet["sent"] is False
    assert len(json.loads(STORE.get("ld_notification_log"))) == 1
