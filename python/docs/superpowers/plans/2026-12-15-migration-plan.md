# LevelUp Gym Companion Migration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the LevelUp Gym Companion application from a TypeScript-heavy codebase to a JavaScript frontend with Python-first business logic, preserving all functionality, offline support, and user data.

**Architecture:** Python modules will serve as the single source of truth for all business logic (workouts, nutrition, coaching, planning). React/JavaScript will serve as the UI layer. FastAPI will be added as an optional online service. Pyodide will be used to run the Python core within the browser/Capacitor environment to maintain offline support.

**Tech Stack:** React, JavaScript (ESM), Python, FastAPI, Pyodide (for web/Capacitor), Vite.

**Spec:** LevelUp Gym Companion Migration Requirements (provided in prompt).

## Global Constraints

- Frontend: React with JavaScript/JSX, HTML, and CSS (NO TypeScript).
- App/AI Logic: Python (single source of truth).
- Optional FastAPI service with versioned endpoints.
- Preserve all current UI, routes, data, and behavior.
- Add comprehensive Python tests.
- Offline support: Preserve offline coach and local-first data behavior.
- Security: No exposed API keys in frontend; do not claim production readiness without auth/privacy controls.
- Remove all TypeScript completely.

## Review Focus

1. **User Data Integrity:** Migration must be backward-compatible with local storage. (Test: Verify app state loads after migration).
2. **Missing Data Handling:** Python logic must handle null/missing values for height/weight/age gracefully. (Test: Verify nutrition calc returns None/Error when profile incomplete).
3. **Age Safeguards:** Ensure coach logic prevents unsafe recommendations for minors or medical cases. (Test: Validate coach response filters).
4. **Offline Pyodide Reliability:** Ensure Python environment initialization in browser doesn't block UI. (Test: Verify Pyodide load status in React context).
5. **Security/Prompt Injection:** Ensure coach interactions with LLM are safe and sanitized. (Test: Check input validation logic in coach.py).

---

### Task 1: Python Core Testing & FastAPI Integration

**Files:**
- Create: `python/tests/test_services.py`
- Modify: `python/levelup_core/api/__init__.py` (Verify)
- Test: `python/tests/test_services.py`

**Interfaces:**
- Consumes: Existing service modules in `python/levelup_core/services/`
- Produces: Verified Python business logic layer, operational FastAPI routes.

- [ ] **Step 1: Create comprehensive Python tests**

```python
# python/tests/test_services.py
from levelup_core.services.nutrition import get_daily_calorie_goal
from levelup_core.models.user import UserProfile

def test_calorie_goal():
    profile = UserProfile(age=30, height=175, weight=75, gender="male", activityLevel="Intermediate", goal="Maintain")
    goal = get_daily_calorie_goal(profile)
    assert isinstance(goal, int)
    assert 2000 < goal < 3000
```

- [ ] **Step 2: Run tests**
Run: `pytest python/tests/test_services.py`

- [ ] **Step 3: Commit**
`git add python/tests/test_services.py python/levelup_core/api/routes/*.py && git commit -m "add business logic tests"`

### Task 2: Pyodide Integration

**Files:**
- Create: `src/lib/pyodideBridge.js`
- Modify: `src/main.jsx`

**Interfaces:**
- Consumes: Python source files from `python/levelup_core/`
- Produces: `initPyodide()`, `runPython(code)` functions.

- [ ] **Step 1: Setup Pyodide in `src/lib/pyodideBridge.js`**
Load `pyodide.js` and configure the environment to include `levelup_core` packages.

- [ ] **Step 2: Test Pyodide load**
Verify `initPyodide()` completes in browser console.

- [ ] **Step 3: Commit**
`git add src/lib/pyodideBridge.js && git commit -m "add pyodide bridge"`

### Task 3: Frontend TypeScript-to-JavaScript Migration (Staged)

**Files:**
- Modify: `src/components/*.js`, `src/lib/*.js`, `src/pages/*.js`
- Test: `vitest` suite (migrated to JS)

**Interfaces:**
- Consumes: Python business logic via `pyodideBridge.js`
- Produces: Pure JavaScript React application.

- [ ] **Step 1: Convert `src/lib/` files to `.js`**
Migrate one module at a time, replacing TS types with JSDoc if necessary.

- [ ] **Step 2: Convert `src/components/` and `src/pages/`**
Remove TS syntax, update `vite.config.js` and `package.json` to reflect pure JS project.

- [ ] **Step 3: Remove `tsconfig.*`**
Delete all TypeScript configuration files.

- [ ] **Step 4: Commit**
`git add . && git commit -m "migrate to javascript"`

### Task 4: Final Verification & Cleanup

**Files:**
- Modify: `package.json`, `vite.config.js`
- Test: All automated tests, browser manual checks.

- [ ] **Step 1: Verify no TS files exist**
Run `find . -name "*.ts" -o -name "*.tsx"`.

- [ ] **Step 2: Run all tests**
Run `pytest` and `npm test`.

- [ ] **Step 3: Build application**
Run `npm run build`.

- [ ] **Step 4: Commit**
`git add . && git commit -m "final cleanup and verification"`
