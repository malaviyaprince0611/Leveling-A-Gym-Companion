# LevelUp Python Core

The Python package owns the offline coaching rules, training/nutrition logic, SQLite repository, and the exercise, food, plan, and quest catalogs. In the web and Capacitor app, Pyodide runs the same package on-device without a server or network request. FastAPI is an optional loopback development API; no cloud AI provider is required.

## Run locally

From the repository root:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e "./python[dev]"
python -m uvicorn main:app --app-dir python --host 127.0.0.1 --port 8000
```

In a second terminal, run `pnpm dev`. Vite proxies `/api/*` to the local Python service. If the API is not running, the app's offline coach still runs in bundled Pyodide. Production builds do not send user data to this development API.

React and JavaScript handle screens and platform SDK calls. A thin storage adapter mirrors Python SQLite commits to the device’s existing localStorage keys, preserving backward compatibility and reload persistence. Python owns the app’s data operations, deterministic coaching, intent and prompt policy, safety checks, personalization, workout and recovery analysis, schedule selection, XP rules, nutrition calculations, notifications, wearable aggregation, and domain catalogs. The quantized Qwen model itself runs through its platform inference engine, not through Python; JavaScript/native code is only the inference bridge.

The API listens on loopback only. Its food values are labeled reference estimates; confirm portions and nutrition against the product label or recipe.

## Check it

Run `PYTHONPATH=python python -m pytest python/tests -q` from the repository root. The API health endpoint is `GET /health`.

## Coach quality evaluation

Run `PYTHONPATH=python python python/evaluate_coach.py` from the repository root to evaluate the deterministic coach and on-device model-routing policy against a versioned synthetic dataset. It checks exercise grounding, vegetarian and vegan boundaries, youth safeguards, saved-data answers, wearable labeling, symptom fallback, and prompt-injection routing. The report includes the dataset SHA-256 and per-category pass rates; `--output reports/coach-eval.json` also saves the JSON report.

This is a regression evaluation of the Python policy, not a Qwen benchmark. It does not run model inference, train model weights, or claim model accuracy. Qwen generation remains an optional on-device layer with the Python policy selecting requests that should stay deterministic.
