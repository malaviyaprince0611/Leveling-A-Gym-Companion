"""Sanitize and aggregate values returned by the device health bridge."""

from __future__ import annotations

from datetime import datetime
import math
from typing import Any


def _timestamp(value: Any) -> float | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.timestamp() * 1000
    except (ValueError, TypeError, OverflowError):
        return None


def sum_samples(samples: Any) -> float:
    if not isinstance(samples, list):
        return 0
    return sum(float(item["value"]) for item in samples
               if isinstance(item, dict) and isinstance(item.get("value"), (int, float)) and not isinstance(item.get("value"), bool)
               and math.isfinite(item["value"]))


def sleep_duration(samples: Any, night_start: str, sleep_end: str) -> float | None:
    start_bound, end_bound = _timestamp(night_start), _timestamp(sleep_end)
    if start_bound is None or end_bound is None or end_bound <= start_bound or not isinstance(samples, list):
        return None
    intervals = []
    for sample in samples:
        if not isinstance(sample, dict):
            continue
        stages = sample.get("stages") or []
        parts = ([stage for stage in stages if stage.get("stage") not in {"awake", "inBed"}]
                 if stages else [] if sample.get("sleepState") in {"awake", "inBed"} else [sample])
        for part in parts:
            start, end = _timestamp(part.get("startDate")), _timestamp(part.get("endDate"))
            if start is None or end is None:
                continue
            start, end = max(start_bound, start), min(end_bound, end)
            if end > start:
                intervals.append((start, end))
    intervals.sort()
    minutes = 0.0
    interval_start = interval_end = 0.0
    for start, end in intervals:
        if not interval_end or start > interval_end:
            if interval_end:
                minutes += (interval_end - interval_start) / 60000
            interval_start, interval_end = start, end
        else:
            interval_end = max(interval_end, end)
    if interval_end:
        minutes += (interval_end - interval_start) / 60000
    if not 60 <= minutes <= 16 * 60:
        return None
    return math.floor(minutes / 60 * 10 + 0.5) / 10


def workout_summary(workouts: Any) -> dict[str, float | int]:
    if not isinstance(workouts, list):
        return {"sessions": 0, "minutes": 0}
    durations = []
    for workout in workouts:
        try:
            duration = float(workout.get("duration", 0))
        except (TypeError, ValueError):
            duration = 0
        if math.isfinite(duration):
            durations.append(max(0, duration))
    return {"sessions": len(workouts), "minutes": sum(durations) / 60}


def wearable_stats(args: dict[str, Any]) -> dict[str, Any]:
    def rounded(key: str) -> int | None:
        value = args.get(key)
        if not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value):
            return None
        return math.floor(value + 0.5)

    stats = {"date": args.get("date"), "source": args.get("source"), "updatedAt": args.get("updatedAt")}
    for key in ("steps", "activeCaloriesKcal", "activeMinutes", "workoutSessions"):
        value = rounded(key)
        if value is not None:
            stats[key] = value
    sleep = args.get("sleepHours")
    if isinstance(sleep, (int, float)) and math.isfinite(sleep):
        stats["sleepHours"] = sleep
    return stats
