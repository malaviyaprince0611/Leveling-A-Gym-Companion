export const getAgeBand = (age) => runPythonCore("ageBand", { age });
import { runPythonCore } from "@/lib/pythonRuntime";
