# Python migration status

The previous ledger incorrectly marked a placeholder JavaScript file as a working Pyodide bridge. That file only logged a message and did not execute Python; it has been removed.

## Implemented in this working tree

- Added `python/levelup_core/client_runtime.py`, a standard-library-only policy core that runs in Pyodide and is shared conceptually with the optional FastAPI service.
- Added a real Pyodide loader and bundled its runtime assets locally for Vite builds and development.
- Routed calorie/protein/macro math, serving conversion and diet filtering, calorie estimates, workout history/statistics/strength and recovery analysis, exercise selection, training-day scheduling, supplement totals, age bands, goal proposals, growth context, workout XP, habit XP and penalties, coach routing/intent/resources/prompts, model reply validation, and the deterministic offline coach through Python.
- Removed the now-unreferenced 1,000+ line JavaScript coach/planning engine after moving its offline coach provider to the existing Python implementation.
- Kept React rendering, browser storage, and native Qwen inference adapters in JavaScript because those are platform/UI boundaries.
- Updated the service worker to cache local Pyodide assets after first use so the Python engine can start offline on later launches.

## JavaScript responsibilities still in place

- React screens, view state, form events, localStorage reads/writes and transactions, backup import/export, Capacitor health/model APIs, and display-only catalog data stay in JavaScript as browser/platform adapters.
- Qwen inference remains in the native/WebGPU model runtime; Pyodide does not execute the `.litertlm` model directly. Python builds and validates its prompts and responses.
- Some small storage-adjacent mutations and page-level formatting are still implemented in JavaScript; this is not a claim that every JavaScript expression is business logic.

## Verification

- All 17 Python core modules parse successfully.
- `pnpm build` completed successfully.
- `pnpm lint` completed with 0 errors and 252 existing warnings.
- Python and browser test suites were not run in this migration pass.
