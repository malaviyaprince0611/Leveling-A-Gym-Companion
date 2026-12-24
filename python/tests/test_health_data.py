from levelup_core.services.health_data import sleep_duration, sum_samples, wearable_stats, workout_summary


def test_health_samples_ignore_invalid_values_and_merge_sleep_overlaps():
    assert sum_samples([{"value": 5}, {"value": float("nan")}, {"value": True}, {"value": "4"}]) == 5
    samples = [
        {"startDate": "2026-12-15T22:00:00Z", "endDate": "2026-12-16T02:00:00Z"},
        {"startDate": "2026-12-16T01:00:00Z", "endDate": "2026-12-16T06:00:00Z"},
        {"sleepState": "awake", "startDate": "2026-12-16T06:00:00Z", "endDate": "2026-12-16T07:00:00Z"},
    ]
    assert sleep_duration(samples, "2026-12-15T18:00:00Z", "2026-12-16T12:00:00Z") == 8.0


def test_health_workout_and_wearable_summaries_are_normalized():
    summary = workout_summary([{"duration": 1800}, {"duration": -1}, {"duration": "600"}])
    assert summary == {"sessions": 3, "minutes": 40}
    stats = wearable_stats({"date": "2026-12-16", "steps": 1200.4, "sleepHours": 7.5, "activeMinutes": None})
    assert stats == {"date": "2026-12-16", "source": None, "updatedAt": None, "steps": 1200, "sleepHours": 7.5}
