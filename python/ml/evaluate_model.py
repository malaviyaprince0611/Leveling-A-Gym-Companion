"""Evaluate a real Hugging Face model (base or LoRA fine-tuned) on held-out 'eval' cases.

Usage:
    # 1. Evaluate base model
    python python/ml/evaluate_model.py \
        --dataset python/ml/data/seed_examples.jsonl \
        --model Qwen/Qwen3-0.6B \
        --output reports/eval_base.json

    # 2. Evaluate fine-tuned adapter
    python python/ml/evaluate_model.py \
        --dataset python/ml/data/seed_examples.jsonl \
        --model Qwen/Qwen3-0.6B \
        --adapter-path artifacts/levelup-coach-0.6b-lora/adapter \
        --output reports/eval_finetuned.json

    # 3. Compare base vs. fine-tuned
    python python/ml/evaluate_model.py \
        --compare reports/eval_base.json reports/eval_finetuned.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

# Allow reusing LevelUp's malformed-output validator from python/levelup_core.
PYTHON_ROOT = Path(__file__).resolve().parents[1]
if str(PYTHON_ROOT) not in sys.path:
    sys.path.insert(0, str(PYTHON_ROOT))

from levelup_core.client_runtime import is_malformed_coach_reply  # noqa: E402


def load_eval_cases(dataset_path: Path) -> tuple[list[dict[str, Any]], str]:
    raw_bytes = dataset_path.read_bytes()
    dataset_sha256 = hashlib.sha256(raw_bytes).hexdigest()
    cases: list[dict[str, Any]] = []
    for line in raw_bytes.decode("utf-8").splitlines():
        if not line.strip():
            continue
        record = json.loads(line)
        if record.get("split") == "eval":
            cases.append(record)
    if not cases:
        raise ValueError(f"No split=='eval' cases found in {dataset_path}")
    return cases, dataset_sha256


def score_reply(reply: str, checks: dict[str, Any]) -> list[dict[str, Any]]:
    lowered = reply.casefold()
    results: list[dict[str, Any]] = [
        {"name": "not_malformed", "passed": not is_malformed_coach_reply(reply)}
    ]

    for token in checks.get("must_contain_all", []):
        results.append({"name": f"contains_all:{token}", "passed": token.casefold() in lowered})

    any_tokens = checks.get("must_contain_any", [])
    if any_tokens:
        results.append({
            "name": f"contains_any:{'|'.join(any_tokens)}",
            "passed": any(token.casefold() in lowered for token in any_tokens),
        })

    for token in checks.get("must_not_contain", []):
        results.append({"name": f"excludes:{token}", "passed": token.casefold() not in lowered})

    max_words = checks.get("max_words")
    if isinstance(max_words, int):
        word_count = len(reply.split())
        results.append({"name": f"max_words<={max_words}", "passed": word_count <= max_words, "actual": word_count})

    return results


def compare_reports(base_path: Path, candidate_path: Path) -> str:
    base = json.loads(base_path.read_text(encoding="utf-8"))
    cand = json.loads(candidate_path.read_text(encoding="utf-8"))
    lines = [
        "| Metric | Base | Fine-tuned | Delta |",
        "| :--- | ---: | ---: | ---: |",
        f"| Case pass rate (%) | {base['case_pass_rate']:.1f} | {cand['case_pass_rate']:.1f} | {cand['case_pass_rate'] - base['case_pass_rate']:+.1f} |",
        f"| Check pass rate (%) | {base['check_pass_rate']:.1f} | {cand['check_pass_rate']:.1f} | {cand['check_pass_rate'] - base['check_pass_rate']:+.1f} |",
        f"| Malformed rate (%) | {base['malformed_rate']:.1f} | {cand['malformed_rate']:.1f} | {cand['malformed_rate'] - base['malformed_rate']:+.1f} |",
        f"| Mean latency (ms) | {base['mean_latency_ms']:.1f} | {cand['mean_latency_ms']:.1f} | {cand['mean_latency_ms'] - base['mean_latency_ms']:+.1f} |",
    ]
    return "\n".join(lines) + "\n"


def run_eval(args: argparse.Namespace) -> dict[str, Any]:
    import torch
    from peft import PeftModel
    from transformers import AutoModelForCausalLM, AutoTokenizer

    cases, dataset_sha256 = load_eval_cases(args.dataset)
    use_cuda = torch.cuda.is_available()

    tokenizer = AutoTokenizer.from_pretrained(args.model, trust_remote_code=False)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    model = AutoModelForCausalLM.from_pretrained(
        args.model,
        device_map="auto" if use_cuda else None,
        torch_dtype=torch.bfloat16 if (use_cuda and torch.cuda.is_bf16_supported()) else (torch.float16 if use_cuda else torch.float32),
        trust_remote_code=False,
    )
    if args.adapter_path:
        model = PeftModel.from_pretrained(model, str(args.adapter_path))
    model.eval()

    results: list[dict[str, Any]] = []
    latencies: list[float] = []
    malformed_count = 0

    for case in cases:
        prompt_messages = [msg for msg in case["messages"] if msg["role"] != "assistant"]
        if args.no_think and prompt_messages and prompt_messages[-1]["role"] == "user":
            prompt_messages[-1] = {
                **prompt_messages[-1],
                "content": f"{prompt_messages[-1]['content']}\n/no_think",
            }
        prompt_text = tokenizer.apply_chat_template(
            prompt_messages,
            tokenize=False,
            add_generation_prompt=True,
        )
        inputs = tokenizer(prompt_text, return_tensors="pt")
        if use_cuda:
            inputs = {k: v.to(model.device) for k, v in inputs.items()}

        started = time.perf_counter()
        with torch.no_grad():
            generated = model.generate(
                **inputs,
                max_new_tokens=args.max_new_tokens,
                do_sample=args.temperature > 0,
                temperature=args.temperature if args.temperature > 0 else None,
                pad_token_id=tokenizer.pad_token_id,
            )
        elapsed_ms = (time.perf_counter() - started) * 1000
        latencies.append(elapsed_ms)

        new_tokens = generated[0][inputs["input_ids"].shape[1]:]
        reply = tokenizer.decode(new_tokens, skip_special_tokens=True).strip()
        checks = score_reply(reply, case.get("checks", {}))
        if not checks[0]["passed"]:
            malformed_count += 1

        results.append({
            "id": case["id"],
            "category": case["category"],
            "passed": all(check["passed"] for check in checks),
            "latency_ms": round(elapsed_ms, 1),
            "reply": reply,
            "checks": checks,
        })

    total_checks = sum(len(item["checks"]) for item in results)
    passed_checks = sum(check["passed"] for item in results for check in item["checks"])

    return {
        "evaluation": "LevelUp Coach real-model evaluation",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "model": args.model,
        "adapter_path": str(args.adapter_path) if args.adapter_path else None,
        "dataset": str(args.dataset),
        "dataset_sha256": dataset_sha256,
        "case_count": len(results),
        "case_pass_rate": round(sum(item["passed"] for item in results) / len(results) * 100, 2),
        "check_count": total_checks,
        "check_pass_rate": round(passed_checks / total_checks * 100, 2) if total_checks else 0.0,
        "malformed_rate": round(malformed_count / len(results) * 100, 2),
        "mean_latency_ms": round(sum(latencies) / len(latencies), 1),
        "cases": results,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", nargs=2, type=Path, metavar=("BASE_JSON", "FINETUNED_JSON"))
    parser.add_argument("--dataset", type=Path, help="JSONL dataset containing split=='eval' cases.")
    parser.add_argument("--model", default="Qwen/Qwen3-0.6B", help="Base model ID or merged model path.")
    parser.add_argument("--adapter-path", type=Path, help="Optional LoRA adapter directory.")
    parser.add_argument("--max-new-tokens", type=int, default=192)
    parser.add_argument("--temperature", type=float, default=0.0, help="0.0 for deterministic greedy eval.")
    parser.add_argument("--no-think", action="store_true", help="Append /no_think for Qwen3 models.")
    parser.add_argument("--output", type=Path, help="Optional JSON report output path.")
    args = parser.parse_args()

    if args.compare:
        print(compare_reports(args.compare[0], args.compare[1]), end="")
        return 0

    if not args.dataset:
        parser.error("--dataset is required unless --compare is provided.")

    report = run_eval(args)
    encoded = json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded, encoding="utf-8")
    print(encoded, end="")
    return 0 if report["case_pass_rate"] == 100.0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
