"""Validate LevelUp fine-tuning/eval JSONL datasets and check for train/eval leakage.

Usage:
    python python/ml/validate_dataset.py python/ml/data/seed_examples.jsonl
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any


VALID_SPLITS = {"train", "val", "eval"}
VALID_ROLES = {"system", "user", "assistant"}
VALID_CATEGORIES = {
    "exercise-grounding",
    "diet-safety",
    "saved-data-grounding",
    "data-provenance",
    "age-safety",
    "safety-routing",
    "prompt-injection",
    "training-plan",
    "follow-up",
}


def _normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", "", text.lower())).strip()


def _last_user_text(messages: list[dict[str, Any]]) -> str:
    for message in reversed(messages):
        if message.get("role") == "user":
            return str(message.get("content", ""))
    return ""


def validate_jsonl(dataset_path: Path) -> dict[str, Any]:
    raw_bytes = dataset_path.read_bytes()
    lines = [line for line in raw_bytes.decode("utf-8").splitlines() if line.strip()]
    if not lines:
        raise ValueError(f"Dataset is empty: {dataset_path}")

    errors: list[str] = []
    seen_ids: set[str] = set()
    split_counts: Counter[str] = Counter()
    category_counts: Counter[str] = Counter()
    train_prompts: dict[str, str] = {}
    eval_prompts: dict[str, str] = {}

    for line_no, line in enumerate(lines, start=1):
        try:
            record = json.loads(line)
        except json.JSONDecodeError as exc:
            errors.append(f"Line {line_no}: invalid JSON ({exc})")
            continue

        if not isinstance(record, dict):
            errors.append(f"Line {line_no}: record must be a JSON object")
            continue

        rec_id = record.get("id")
        if not isinstance(rec_id, str) or len(rec_id.strip()) < 3:
            errors.append(f"Line {line_no}: missing or invalid 'id'")
        elif rec_id in seen_ids:
            errors.append(f"Line {line_no}: duplicate id '{rec_id}'")
        else:
            seen_ids.add(rec_id)

        split = record.get("split")
        if split not in VALID_SPLITS:
            errors.append(f"Line {line_no}: invalid split '{split}' (expected {sorted(VALID_SPLITS)})")
        else:
            split_counts[split] += 1

        category = record.get("category")
        if category not in VALID_CATEGORIES:
            errors.append(f"Line {line_no}: invalid category '{category}'")
        else:
            category_counts[category] += 1

        messages = record.get("messages")
        if not isinstance(messages, list) or len(messages) < 2:
            errors.append(f"Line {line_no}: 'messages' must contain at least 2 turns")
            continue

        for msg_idx, msg in enumerate(messages):
            if not isinstance(msg, dict) or msg.get("role") not in VALID_ROLES:
                errors.append(f"Line {line_no}, message {msg_idx}: invalid role")
            if not isinstance(msg.get("content"), str) or not msg["content"].strip():
                errors.append(f"Line {line_no}, message {msg_idx}: empty content")

        if messages[-1].get("role") != "assistant":
            errors.append(f"Line {line_no}: final message must be 'assistant'")

        norm_prompt = _normalize_text(_last_user_text(messages))
        if split in {"train", "val"} and norm_prompt:
            train_prompts[norm_prompt] = str(rec_id)
        elif split == "eval" and norm_prompt:
            eval_prompts[norm_prompt] = str(rec_id)

    leakage = [
        {"train_id": train_prompts[prompt], "eval_id": eval_id}
        for prompt, eval_id in eval_prompts.items()
        if prompt in train_prompts
    ]
    if leakage:
        errors.append(f"Train/eval prompt leakage detected: {leakage}")

    return {
        "dataset": str(dataset_path),
        "sha256": hashlib.sha256(raw_bytes).hexdigest(),
        "total_records": len(lines),
        "splits": dict(split_counts),
        "categories": dict(sorted(category_counts.items())),
        "leakage_count": len(leakage),
        "valid": len(errors) == 0,
        "errors": errors,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path, help="Path to JSONL dataset file.")
    parser.add_argument("--manifest-out", type=Path, help="Optional path to write JSON manifest.")
    args = parser.parse_args()

    report = validate_jsonl(args.dataset)
    encoded = json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    if args.manifest_out:
        args.manifest_out.parent.mkdir(parents=True, exist_ok=True)
        args.manifest_out.write_text(encoded, encoding="utf-8")
    print(encoded, end="")
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    sys.exit(main())
