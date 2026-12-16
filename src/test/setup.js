import path from "node:path";
import "@testing-library/jest-dom";
import { initPythonRuntime } from "@/lib/pythonRuntime";
await initPythonRuntime({ indexURL: path.resolve(process.cwd(), "node_modules/pyodide") + path.sep });
// Some Node/jsdom versions disable Web Storage for an opaque test origin.
if (typeof globalThis.localStorage === "undefined") {
    const values = new Map();
    const storage = {
        get length() { return values.size; },
        clear: () => values.clear(),
        getItem: (key) => values.get(key) ?? null,
        key: (index) => [...values.keys()][index] ?? null,
        removeItem: (key) => values.delete(key),
        setItem: (key, value) => values.set(key, String(value)),
    };
    Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
}
Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => { },
        removeListener: () => { },
        addEventListener: () => { },
        removeEventListener: () => { },
        dispatchEvent: () => { },
    }),
});
