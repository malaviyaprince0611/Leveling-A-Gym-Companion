# LevelUp — Offline AI Gym Companion

A local-first gym companion that combines a **Python coaching and safety engine** with an **optional on-device Qwen 3 0.6B model**. It personalizes beginner workout guidance using the user’s saved schedule, food preference, workout history, body measurements, and wearable summaries.

> **Model transparency:** the offline default is deterministic Python logic. Qwen is an optional pretrained model that runs on the user’s device. This project does not train its own foundation model, and it does not send chat prompts to a hosted model service.

## What makes this an AI/ML engineering project

- A provider boundary connects the coaching workflow to the deterministic Python engine or an optional local language model.
- Python prepares relevant workout, nutrition, profile, and activity context before local generation.
- Safety and routing rules keep requests about saved facts, minors, symptoms, greetings, and common prompt overrides on deterministic paths.
- Generated answers pass response checks for malformed output, diet conflicts, and supplement dosing.
- A versioned, synthetic evaluation set measures these policy behaviors by category and records a dataset SHA-256 for reproducibility.
- Qwen inference is optional and device-specific; WebGPU and native LiteRT paths have different hardware requirements.

## Architecture

```text
React UI + thin browser/native adapters
        │
        ├── Python core + SQLite repository (Pyodide on web/Android)
        │      ├── coach, training, nutrition, and safety rules
        │      ├── exercise, food, meal, workout, and quest catalogs
        │      ├── user-data CRUD, migrations, and backups
        │      └── notification and wearable-data policy
        │
        ├── localStorage persistence adapter for browser/Android WebView
        │
        └── optional local Qwen 3 0.6B inference
               ├── Android: quantized LiteRT model
               └── Web: quantized ONNX + WebGPU when supported
```

The Python SQLite repository owns reads, writes, migrations, and data rules. A thin JavaScript adapter mirrors committed values to browser/device storage so existing local records remain compatible and survive reloads. The FastAPI service is a loopback development adapter, not a cloud account service. The photo-assisted food logger is manual: it does not use a vision model or infer nutrition from an image.

## Run the app

Requirements: Node.js, pnpm, and Python 3.10 or newer for the optional Python API.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The web app uses its bundled Python runtime. To also run the optional loopback API, set up Python separately:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e "./python[dev]"
pnpm dev:python
```

## Run the AI/ML evaluation

```sh
PYTHONPATH=python python python/evaluate_coach.py
PYTHONPATH=python python -m pytest python/tests -q
pnpm test
pnpm lint
pnpm build
```

The coach evaluation reports case and check pass rates for exercise guidance, diet compatibility, youth safeguards, saved-data grounding, wearable labeling, symptom handling, and prompt-injection routing. It **does not invoke Qwen**; do not interpret its pass rate as LLM accuracy. Qwen model quality needs separate human-reviewed evaluations on each supported device/runtime.

To save a machine-readable evaluation report:

```sh
PYTHONPATH=python python python/evaluate_coach.py --output reports/coach-eval.json
```

## Current limits

- Login is a local prototype flow, not real authentication.
- Data is stored locally and can be read or edited by someone with access to the device/browser profile.
- The AI coach is educational and is not medical, dietetic, or therapeutic care.
- Food values and wearable readings are estimates; photo upload does not identify foods.
- Public multi-user launch needs real server-side accounts, user-separated storage, privacy controls, and review of the AI system on real supported devices.
