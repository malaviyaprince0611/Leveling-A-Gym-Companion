import { loadPyodide } from "pyodide";

// Python modules are embedded into the app bundle so core decisions work offline.
const pythonSources = import.meta.glob("../../python/levelup_core/**/*.py", {
    query: "?raw",
    import: "default",
    eager: true,
});

let runtimePromise;
let runtime;
let platformStorage;

function defaultIndexURL() {
    const base = import.meta.env?.BASE_URL || "/";
    return new URL(`${base.replace(/\/?$/, "/")}pyodide/`, window.location.href).href;
}

async function loadCore(pyodide) {
    const packageRoot = "/levelup_python/levelup_core";
    for (const [modulePath, source] of Object.entries(pythonSources)) {
        const relativePath = modulePath.replace(/^\.\.\/\.\.\/python\//, "");
        const target = `/levelup_python/${relativePath}`;
        const parent = target.slice(0, target.lastIndexOf("/"));
        pyodide.FS.mkdirTree(parent);
        pyodide.FS.writeFile(target, source);
    }
    pyodide.globals.set("_levelup_package_root", "/levelup_python");
    pyodide.runPython(`import sys\nsys.path.insert(0, _levelup_package_root)\nfrom levelup_core.client_runtime import dispatch_json`)
    return packageRoot;
}

function applyPersistenceChanges(changes = {}) {
    for (const [key, value] of Object.entries(changes.set || {})) platformStorage.setItem(key, value);
    for (const key of changes.remove || []) platformStorage.removeItem(key);
}

function installPythonStorageAdapter() {
    const adapter = new Proxy(platformStorage, {
        get(target, property) {
            if (property === "getItem") return key => runStorageOperation("get", { key: String(key) });
            if (property === "setItem") return (key, value) => runStorageOperation("set", { key: String(key), value: String(value) });
            if (property === "removeItem") return key => runStorageOperation("remove", { key: String(key) });
            if (property === "clear") return () => runStorageOperation("clear");
            if (property === "key") return index => runStorageOperation("key", { index: Number(index) });
            if (property === "length") return runStorageOperation("length");
            const value = Reflect.get(target, property, target);
            return typeof value === "function" ? value.bind(target) : value;
        },
    });
    for (const host of new Set([globalThis, globalThis.window].filter(Boolean))) {
        try { Object.defineProperty(host, "localStorage", { configurable: true, value: adapter }); }
        catch { /* The UI's supported browsers expose a replaceable Storage property. */ }
    }
}

function runStorageOperation(action, payload = {}) {
    const response = runPythonCore("databaseStorage", { action, ...payload });
    applyPersistenceChanges(response.persistence);
    return response.value;
}

function readPlatformStorageSnapshot() {
    const entries = [];
    for (let index = 0; index < platformStorage.length; index += 1) {
        const key = platformStorage.key(index);
        if (key !== null) entries.push([key, platformStorage.getItem(key) ?? ""]);
    }
    return entries;
}

function createMemoryStorage() {
    const entries = new Map();
    return {
        get length() { return entries.size; },
        getItem: key => entries.get(String(key)) ?? null,
        setItem: (key, value) => entries.set(String(key), String(value)),
        removeItem: key => entries.delete(String(key)),
        clear: () => entries.clear(),
        key: index => [...entries.keys()][index] ?? null,
    };
}

export function initPythonRuntime(options = {}) {
    if (!runtimePromise) {
        runtimePromise = loadPyodide({
            indexURL: options.indexURL || defaultIndexURL(),
            stdout: options.stdout,
            stderr: options.stderr,
        }).then(async loaded => {
            runtime = loaded;
            await loadCore(loaded);
            platformStorage = globalThis.window?.localStorage || globalThis.localStorage || createMemoryStorage();
            runPythonCore("databaseInitialize", { entries: readPlatformStorageSnapshot() });
            const migration = runPythonCore("localDatabase", { entity: "", action: "migrate", data: {} });
            applyPersistenceChanges(migration.persistence);
            installPythonStorageAdapter();
            return loaded;
        }).catch(error => {
            runtimePromise = undefined;
            runtime = undefined;
            throw error;
        });
    }
    return runtimePromise;
}

/** Execute a deterministic operation in the shared Python business-logic package. */
export function runPythonCore(operation, payload = {}) {
    if (!runtime) throw new Error("Python runtime is not initialized. Await initPythonRuntime() first.");
    runtime.globals.set("_levelup_request_json", JSON.stringify({ operation, payload }));
    try {
        const raw = runtime.runPython("dispatch_json(_levelup_request_json)");
        return JSON.parse(String(raw));
    } finally {
        runtime.globals.delete("_levelup_request_json");
    }
}

/** Execute a Python SQLite repository call and commit its changes to device storage. */
export function runPythonDatabase(entity, action, data = {}) {
    const response = runPythonCore("localDatabase", { entity, action, data });
    applyPersistenceChanges(response.persistence);
    return response.value;
}

export const isPythonRuntimeReady = () => Boolean(runtime);
