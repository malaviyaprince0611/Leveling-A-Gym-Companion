# LevelUp Coach 0.6B

- **Base model:** `Qwen/Qwen3-0.6B` (Apache 2.0)
- **Method:** QLoRA supervised fine-tuning (`r=16`, `alpha=32`, 4-bit NF4 base)
- **Purpose:** Concise, grounded, safety-first offline beginner fitness and nutrition coaching (including Indian veg/vegan/non-veg staples).

## Training Summary

- **Dataset file:** `<path>`
- **Dataset SHA-256:** `<from validate_dataset.py>`
- **Split sizes:** `<N train / M val / K held-out eval>`
- **Hyperparameters:** `<epochs, lr, batch size, seed>`

## Evaluation (Base vs. Fine-Tuned on Held-Out `eval`)

Paste the output of:
`python python/ml/evaluate_model.py --compare reports/eval_base.json reports/eval_finetuned.json`

| Metric | Base | Fine-tuned | Delta |
| :--- | ---: | ---: | ---: |
| Case pass rate (%) | — | — | — |
| Check pass rate (%) | — | — | — |
| Malformed rate (%) | — | — | — |
| Mean latency (ms) | — | — | — |

## Intended Use & Limitations

- Educational fitness and habit guidance only; not medical, dietetic, or diagnostic care.
- Safety-critical routes (minors, emergency symptoms, prompt overrides, exact saved totals) remain enforced by deterministic Python code outside the model.
- Not pretrained from scratch; derived from `Qwen/Qwen3-0.6B` with attribution under Apache 2.0.
