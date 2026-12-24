import { runPythonCore } from "@/lib/pythonRuntime";

/** Return a reviewable goal proposal; Python owns intent/domain policy. */
export const proposeGoalFromRequest = (message, context) => runPythonCore("proposeGoal", { message, context });
