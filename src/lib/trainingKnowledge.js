import { runPythonCore } from "@/lib/pythonRuntime";

/** Python retrieves age-appropriate, source-tagged training guidance. */
export const getRelevantTrainingKnowledge = request => runPythonCore("relevantTrainingKnowledge", request);
