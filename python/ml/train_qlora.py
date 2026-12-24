"""Fine-tune LevelUp Coach with QLoRA on top of an open-weight Qwen base model.

Example (single CUDA GPU / Google Colab):
    pip install -r python/ml/requirements-ml.txt
    python python/ml/train_qlora.py \
        --dataset python/ml/data/seed_examples.jsonl \
        --base-model Qwen/Qwen3-0.6B \
        --output-dir artifacts/levelup-coach-0.6b-lora \
        --epochs 3 --merge

Attribution:
    Fine-tuned weights derived from Qwen/Qwen3-0.6B remain subject to the
    base model's license (Apache 2.0). Keep attribution in your README/model card.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def load_splits(dataset_path: Path) -> tuple[list[dict[str, Any]], list[dict[str, Any]], str]:
    raw_bytes = dataset_path.read_bytes()
    dataset_sha256 = hashlib.sha256(raw_bytes).hexdigest()
    train_rows: list[dict[str, Any]] = []
    val_rows: list[dict[str, Any]] = []
    for line in raw_bytes.decode("utf-8").splitlines():
        if not line.strip():
            continue
        record = json.loads(line)
        if record["split"] == "train":
            train_rows.append({"messages": record["messages"]})
        elif record["split"] == "val":
            val_rows.append({"messages": record["messages"]})
    if not train_rows:
        raise ValueError("Dataset contains no 'train' split rows.")
    return train_rows, val_rows, dataset_sha256


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, required=True, help="Validated JSONL dataset.")
    parser.add_argument("--base-model", default="Qwen/Qwen3-0.6B", help="Base Hugging Face model ID.")
    parser.add_argument("--output-dir", type=Path, default=Path("artifacts/levelup-coach-0.6b-lora"))
    parser.add_argument("--epochs", type=float, default=3.0)
    parser.add_argument("--batch-size", type=int, default=4)
    parser.add_argument("--grad-accum", type=int, default=4)
    parser.add_argument("--lr", type=float, default=2e-4)
    parser.add_argument("--max-seq-len", type=int, default=1024)
    parser.add_argument("--lora-r", type=int, default=16)
    parser.add_argument("--lora-alpha", type=int, default=32)
    parser.add_argument("--lora-dropout", type=float, default=0.05)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--no-4bit", action="store_true", help="Disable 4-bit bitsandbytes quantization.")
    parser.add_argument("--merge", action="store_true", help="Also save a merged standalone model folder.")
    args = parser.parse_args()

    # Imported lazily so --help works without GPU/ML dependencies installed.
    import torch
    from datasets import Dataset
    from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
    from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig, TrainingArguments
    from trl import SFTTrainer

    train_rows, val_rows, dataset_sha256 = load_splits(args.dataset)
    use_cuda = torch.cuda.is_available()
    use_4bit = use_cuda and not args.no_4bit

    tokenizer = AutoTokenizer.from_pretrained(args.base_model, trust_remote_code=False)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    quant_config = None
    if use_4bit:
        compute_dtype = torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
        quant_config = BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_quant_type="nf4",
            bnb_4bit_use_double_quant=True,
            bnb_4bit_compute_dtype=compute_dtype,
        )

    model = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        quantization_config=quant_config,
        device_map="auto" if use_cuda else None,
        torch_dtype=torch.bfloat16 if (use_cuda and torch.cuda.is_bf16_supported()) else (torch.float16 if use_cuda else torch.float32),
        trust_remote_code=False,
    )
    model.config.use_cache = False
    if use_4bit:
        model = prepare_model_for_kbit_training(model)

    lora_config = LoraConfig(
        r=args.lora_r,
        lora_alpha=args.lora_alpha,
        lora_dropout=args.lora_dropout,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    )
    model = get_peft_model(model, lora_config)

    def format_chat(example: dict[str, Any]) -> dict[str, str]:
        text = tokenizer.apply_chat_template(
            example["messages"],
            tokenize=False,
            add_generation_prompt=False,
        )
        return {"text": text}

    train_ds = Dataset.from_list(train_rows).map(format_chat, remove_columns=["messages"])
    eval_ds = Dataset.from_list(val_rows).map(format_chat, remove_columns=["messages"]) if val_rows else None

    args.output_dir.mkdir(parents=True, exist_ok=True)
    training_args = TrainingArguments(
        output_dir=str(args.output_dir),
        num_train_epochs=args.epochs,
        per_device_train_batch_size=args.batch_size,
        gradient_accumulation_steps=args.grad_accum,
        learning_rate=args.lr,
        warmup_ratio=0.05,
        lr_scheduler_type="cosine",
        logging_steps=5,
        eval_strategy="epoch" if eval_ds is not None else "no",
        save_strategy="epoch",
        fp16=use_cuda and not torch.cuda.is_bf16_supported(),
        bf16=use_cuda and torch.cuda.is_bf16_supported(),
        seed=args.seed,
        report_to="none",
    )

    trainer = SFTTrainer(
        model=model,
        args=training_args,
        train_dataset=train_ds,
        eval_dataset=eval_ds,
        processing_class=tokenizer,
        dataset_text_field="text",
        max_seq_length=args.max_seq_len,
    )
    train_result = trainer.train()
    adapter_dir = args.output_dir / "adapter"
    model.save_pretrained(str(adapter_dir))
    tokenizer.save_pretrained(str(adapter_dir))

    manifest = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "base_model": args.base_model,
        "dataset": str(args.dataset),
        "dataset_sha256": dataset_sha256,
        "train_examples": len(train_rows),
        "val_examples": len(val_rows),
        "lora": {"r": args.lora_r, "alpha": args.lora_alpha, "dropout": args.lora_dropout},
        "hyperparameters": {
            "epochs": args.epochs,
            "batch_size": args.batch_size,
            "grad_accum": args.grad_accum,
            "lr": args.lr,
            "max_seq_len": args.max_seq_len,
            "seed": args.seed,
            "use_4bit": use_4bit,
        },
        "train_metrics": train_result.metrics,
        "adapter_dir": str(adapter_dir),
    }
    (args.output_dir / "training_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Saved LoRA adapter to {adapter_dir}")

    if args.merge:
        merged_dir = args.output_dir / "merged"
        merged_model = model.merge_and_unload()
        merged_model.save_pretrained(str(merged_dir), safe_serialization=True)
        tokenizer.save_pretrained(str(merged_dir))
        print(f"Saved merged model to {merged_dir}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
