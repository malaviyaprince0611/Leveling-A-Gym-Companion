# LevelUp Coach — Fine-Tuning & Evaluation Pipeline

This directory contains the reproducible **QLoRA fine-tuning and real-model evaluation** workflow for packaging a domain-tuned **`LevelUp Coach 0.6B`** model derived from **`Qwen/Qwen3-0.6B`**.

> **Attribution note:** Fine-tuned weights derived from `Qwen/Qwen3-0.6B` keep proper base-model credit in your model card, README, and app *About / Licenses* screen (Apache 2.0). In the main app UI you can brand the assistant as **LevelUp Coach**.

## Contents

- `data/schema.json` — JSON Schema for train/val/eval JSONL records.
- `data/seed_examples.jsonl` — Starter seed dataset (12 `train`, 2 `val`, 6 strictly held-out `eval` cases) covering exercise form, Indian veg/vegan/non-veg nutrition, saved-data grounding, wearable provenance, teen safety, emergency symptoms, and prompt-injection resistance.
- `validate_dataset.py` — Pure-Python validator checking schema, splits, duplicate IDs, and train/eval prompt leakage (emits dataset SHA-256).
- `train_qlora.py` — QLoRA fine-tuning script (`peft` + `trl` + `transformers`) that saves the LoRA adapter, training manifest, and optional merged model folder.
- `evaluate_model.py` — Runs **real model inference** on held-out `eval` cases, reuses `levelup_core.client_runtime.is_malformed_coach_reply`, and generates a **Base vs. Fine-tuned** comparison table.
- `model_card_template.md` — Honest, interview-ready model card template.
- `requirements-ml.txt` — Training/evaluation dependencies (install in a GPU environment such as Google Colab or Kaggle).

## Quick Start

### 1. Validate the dataset (runs locally, no GPU needed)

```sh
python3 python/ml/validate_dataset.py python/ml/data/seed_examples.jsonl
```

### 2. Grow your dataset before real training

`seed_examples.jsonl` is a clean starter format — **not** enough to train a strong model. Before training for production/portfolio results, expand it to roughly **1,000–3,000 reviewed examples** (`train`) plus **150–300 held-out examples** (`eval`), keeping categories balanced and checking for leakage with `validate_dataset.py`.

### 3. Fine-tune on a single GPU (Colab / Kaggle / cloud CUDA)

```sh
pip install -r python/ml/requirements-ml.txt
python python/ml/train_qlora.py \
  --dataset python/ml/data/seed_examples.jsonl \
  --base-model Qwen/Qwen3-0.6B \
  --output-dir artifacts/levelup-coach-0.6b-lora \
  --epochs 3 \
  --merge
```

### 4. Benchmark Base Qwen vs. Your Fine-Tuned Model

```sh
python python/ml/evaluate_model.py \
  --dataset python/ml/data/seed_examples.jsonl \
  --model Qwen/Qwen3-0.6B \
  --no-think \
  --output reports/eval_base.json

python python/ml/evaluate_model.py \
  --dataset python/ml/data/seed_examples.jsonl \
  --model Qwen/Qwen3-0.6B \
  --adapter-path artifacts/levelup-coach-0.6b-lora/adapter \
  --no-think \
  --output reports/eval_finetuned.json

python python/ml/evaluate_model.py \
  --compare reports/eval_base.json reports/eval_finetuned.json
```

### 5. Export to device

Once your fine-tuned model clearly beats the base model on held-out `eval`:
- Export `artifacts/levelup-coach-0.6b-lora/merged` to **ONNX int4** (for WebGPU in `src/lib/webQwenCoach.js`) and/or **LiteRT `.litertlm`** (for Android in `src/lib/onDeviceCoach.js`).
- Publish your merged/quantized weights with the filled-out `model_card_template.md`.
