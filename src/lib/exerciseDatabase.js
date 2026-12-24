import { runPythonCore } from "@/lib/pythonRuntime";

// Exercise records and muscle maps are served by the Python domain catalog.
export const exerciseDatabase = runPythonCore("exerciseCatalog");
export const musclePositions = runPythonCore("musclePositions");

export const getExerciseInfo = name => runPythonCore("exerciseByName", { name }) || undefined;
export const getExercisesByCategory = category => runPythonCore("exercisesByCategory", { category });
export const getExercisesByDifficulty = difficulty => runPythonCore("exercisesByDifficulty", { difficulty });
export const getExercisesForGoal = (goal, level, mode, variant = 0) => runPythonCore("selectExercisesForGoal", { goal, level, mode, variant });
