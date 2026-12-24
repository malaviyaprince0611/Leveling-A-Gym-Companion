import { runPythonDatabase } from "@/lib/pythonRuntime";

/** UI event hooks forward analytics operations to the Python SQLite store. */
export const usageAnalytics = {
    track: (screen, eventAction, meta) => runPythonDatabase("usageAnalytics", "track", { screen, eventAction, meta }),
    getAll: () => runPythonDatabase("usageAnalytics", "getAll"),
    getRecent: days => runPythonDatabase("usageAnalytics", "getRecent", { days }),
    clear: () => runPythonDatabase("usageAnalytics", "clear"),
};
