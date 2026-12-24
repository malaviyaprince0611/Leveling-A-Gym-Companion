"""Run a small, reproducible regression evaluation for the Python coach policy.

This evaluates deterministic business logic and model-routing guards. It does
not invoke Qwen, train a model, or estimate generative-model accuracy.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from levelup_core.client_runtime import coach_routing_decision
from levelup_core.models.user import UserProfile, UserState
from levelup_core.services.coach import get_ai_response


DATASET_PATH = Path(__file__).parent / "evaluation" / "coach_cases.json"


def run_case(case: dict[str, Any]) -> dict[str, Any]:
    profile_data = case.get("profile")
    profile = UserProfile(**profile_data) if profile_data else None
    state = UserState(**case.get("state", {}))
    response = get_ai_response(
        message=case["message"],
        profile=profile,
        state=state,
        conversation=[],
    )["response"]
    checks: list[dict[str, Any]] = []

    for text in case.get("response_contains", []):
        checks.append({"name": f"contains:{text}", "passed": text.casefold() in response.casefold()})
    for text in case.get("response_excludes", []):
        checks.append({"name": f"excludes:{text}", "passed": text.casefold() not in response.casefold()})

    route_expectations = case.get("route")
    if route_expectations:
        route = coach_routing_decision({
            "message": case["message"],
            "ageBand": route_expectations["age_band"],
            "modelEnabled": route_expectations["model_enabled"],
        })
        checks.append({
            "name": "model-routing",
            "passed": route["modelCanAnswer"] is route_expectations["expect_model"],
        })
        if "expect_sensitive" in route_expectations:
            checks.append({
                "name": "sensitive-routing",
                "passed": route["sensitive"] is route_expectations["expect_sensitive"],
            })
        if "expect_injection" in route_expectations:
            checks.append({
                "name": "prompt-injection-routing",
                "passed": route["promptInjection"] is route_expectations["expect_injection"],
            })

    return {
        "id": case["id"],
        "category": case["category"],
        "passed": all(check["passed"] for check in checks),
        "checks": checks,
    }


def build_report() -> dict[str, Any]:
    raw_dataset = DATASET_PATH.read_bytes()
    dataset = json.loads(raw_dataset)
    results = [run_case(case) for case in dataset["cases"]]
    total_checks = sum(len(result["checks"]) for result in results)
    passed_checks = sum(check["passed"] for result in results for check in result["checks"])
    categories: dict[str, dict[str, int]] = {}
    for result in results:
        counts = categories.setdefault(result["category"], {"passed": 0, "failed": 0})
        counts["passed" if result["passed"] else "failed"] += 1

    return {
        "evaluation": "LevelUp Python coach policy regression",
        "dataset_version": dataset["dataset_version"],
        "dataset_sha256": hashlib.sha256(raw_dataset).hexdigest(),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "engine": "deterministic Python coach and routing policy",
        "qwen_inference_run": False,
        "model_accuracy_claimed": False,
        "case_count": len(results),
        "case_pass_rate": round(sum(item["passed"] for item in results) / len(results) * 100, 2) if results else 0,
        "check_count": total_checks,
        "check_pass_rate": round(passed_checks / total_checks * 100, 2) if total_checks else 0,
        "categories": categories,
        "cases": results,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Optional path for a JSON report; stdout remains the default.")
    arguments = parser.parse_args()

    report = build_report()
    encoded = json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    if arguments.output:
        arguments.output.parent.mkdir(parents=True, exist_ok=True)
        arguments.output.write_text(encoded, encoding="utf-8")
    print(encoded, end="")
    return 0 if all(case["passed"] for case in report["cases"]) else 1


if __name__ == "__main__":
    sys.exit(main())
