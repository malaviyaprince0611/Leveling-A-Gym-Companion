import { runPythonCore, runPythonDatabase } from "@/lib/pythonRuntime";

export const TRAINING_DAYS_KEY = "training_days_v1";
export const WEEKDAYS = runPythonCore("weekdayCatalog");

export const getDefaultTrainingDays = frequency => runPythonDatabase("trainingSchedule", "getDefaults", { frequency });
export const getTrainingDays = frequency => runPythonDatabase("trainingSchedule", "getDays", { frequency });
export const saveTrainingDays = days => runPythonDatabase("trainingSchedule", "saveDays", { days });
export const getTrainingMode = () => runPythonDatabase("trainingSchedule", "getMode");
export const getWeekdayName = dayIndex => runPythonCore("weekdayName", { dayIndex });
