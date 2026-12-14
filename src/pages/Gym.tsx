import { Ruler, Weight, Heart, TrendingUp, Swords, Plus, ArrowLeft, ArrowRight, Play, Check, Zap, X, Apple, Dumbbell, Home, Watch, Footprints, Flame, Clock, Target, Trophy, ChevronDown, ChevronUp, BarChart3, Utensils, Battery, Edit3, MessageCircle, Save, Atom } from "lucide-react";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { detectNutrition, getFoodsForDiet, getLocalDateKey, normalizeFoodEntries, type FoodEntry } from "@/lib/foodDatabase";
import { bodyStatsHistoryDB, supplementDB } from "@/lib/localDatabase";
import { getAgeBand, type CoachRequest } from "@/lib/growthTypes";
import { replyWithSelectedCoach } from "@/lib/offlineCoachProvider";
import {
  type WorkoutLog,
  getWorkoutHistory, saveWorkoutLog,
  getWeeklyStats, getAIWorkoutAnalysis,
  getRecoveryScore,
} from "@/lib/workoutUtils";
import GymTrainer from "@/components/GymTrainer";
import TransformationTracker from "@/components/TransformationTracker";
import { getExerciseInfo } from "@/lib/exerciseDatabase";
import { workoutTemplates } from "@/lib/growthTemplates";
import { getTrainingDays, getWeekdayName, saveTrainingDays, WEEKDAYS } from "@/lib/trainingSchedule";
import { getProteinGoal } from "@/lib/calorieGoals";
import { getNextTrainingDay, getScheduleDayLabel, getScheduledWorkout, getTemplateForScheduledWorkout, getTrainingFocusMap, saveTrainingFocus, type TrainingFocus } from "@/lib/trainingProgram";
import { useNavigate } from "react-router-dom";

// Body stats are now computed from user profile below

interface Exercise {
  name: string;
  sets: number;
  reps: number;
  durationMinutes?: number;
  rest: number;
  completed: number;
  loadKg?: number;
}

type WorkoutDayType = "chest" | "back" | "shoulders" | "arms" | "push" | "pull" | "legs" | "cardio" | "full_body" | "other";
type ExerciseNumberField = "sets" | "reps" | "durationMinutes" | "rest";

interface Workout {
  id: string;
  name: string;
  type: "Strength" | "Cardio" | "Hybrid";
  difficulty: number;
  mode: "home" | "gym";
  dayType?: WorkoutDayType;
  exercises: Exercise[];
  completed: boolean;
}

const difficultyLabels = ["Easy", "Medium", "Hard"];
const difficultyMultipliers = [1, 1.5, 2];
const getCurrentMeal = (): "Breakfast" | "Lunch" | "Dinner" | "Snack" => {
  const hour = new Date().getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 15) return "Lunch";
  if (hour >= 19) return "Dinner";
  return "Snack";
};

const defaultWorkouts: Workout[] = [];

type Screen = "main" | "create" | "active" | "trainer" | "weekly";

const Gym = () => {
  const [screen, setScreen] = useState<Screen>("main");
  const auth = useAuth();
  const navigate = useNavigate();
  const [workouts, setWorkouts] = useState<Workout[]>(() => {
    try {
      const saved = localStorage.getItem("gym_workouts");
      if (!saved) return defaultWorkouts;
      const preferredMode = localStorage.getItem("workout_mode") === "gym" ? "gym" : "home";
      return (JSON.parse(saved) as Array<Omit<Workout, "mode"> & { mode?: "home" | "gym" }>).map(workout => {
        const normalizedDayType = (workout.dayType as string) === "rest" ? "other" : workout.dayType;
        const exercises = workout.exercises.map(exercise => workout.type === "Cardio"
          ? { ...exercise, durationMinutes: exercise.durationMinutes ?? exercise.reps, reps: 0 }
          : exercise);
        if (workout.mode) return { ...workout, exercises, dayType: normalizedDayType } as Workout;
        const knownExercises = workout.exercises.map(exercise => getExerciseInfo(exercise.name)).filter(Boolean);
        const inferredMode = knownExercises.some(exercise => exercise!.equipment !== "bodyweight" && exercise!.equipment !== "none")
          ? "gym"
          : knownExercises.length === workout.exercises.length ? "home" : preferredMode;
        return { ...workout, exercises, mode: inferredMode, dayType: normalizedDayType };
      });
    } catch { return defaultWorkouts; }
  });
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null);
  const [workoutMode, setWorkoutMode] = useState<"home" | "gym">(() => {
    return localStorage.getItem("workout_mode") === "home" ? "home" : "gym";
  });
  const [workoutDayType, setWorkoutDayType] = useState<WorkoutDayType>("full_body");
  const [trainingDays, setTrainingDays] = useState<number[]>(() => getTrainingDays(
    auth.profile?.gymFrequency || (auth.profile?.activityLevel === "Advanced" ? 5 : auth.profile?.activityLevel === "Intermediate" ? 4 : 3),
  ));
  const [scheduleMessage, setScheduleMessage] = useState("");
  const [trainingFocusMap, setTrainingFocusMap] = useState<Record<number, TrainingFocus>>(() => getTrainingFocusMap());
  const [scheduleDirty, setScheduleDirty] = useState(false);
  const [scheduleEditing, setScheduleEditing] = useState(() => localStorage.getItem("training_schedule_saved_v1") !== "true");
  const [scheduleDraftDays, setScheduleDraftDays] = useState<number[]>(() => getTrainingDays(
    auth.profile?.gymFrequency || (auth.profile?.activityLevel === "Advanced" ? 5 : auth.profile?.activityLevel === "Intermediate" ? 4 : 3),
  ));
  const [aiEncouragement, setAiEncouragement] = useState<string | null>(null);
  const [customExerciseInput, setCustomExerciseInput] = useState("");
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const [workoutFormError, setWorkoutFormError] = useState("");
  const supplements = useMemo(() => supplementDB.getAll(), []);

  const setDayFocus = (day: number, focus: TrainingFocus) => {
    const nextMap = { ...trainingFocusMap, [day]: focus };
    setTrainingFocusMap(nextMap);
    const nextDays = focus === "rest"
      ? scheduleDraftDays.filter(selected => selected !== day)
      : scheduleDraftDays.includes(day) ? scheduleDraftDays : [...scheduleDraftDays, day];
    setScheduleDraftDays([...new Set(nextDays)]);
    setScheduleDirty(true);
    setScheduleMessage("");
  };
  const saveWeeklySchedule = () => {
    if (scheduleDraftDays.length > 6) { setScheduleMessage("Keep at least one recovery day in your week."); return; }
    saveTrainingDays(scheduleDraftDays);
    WEEKDAYS.forEach(day => saveTrainingFocus(day.index, trainingFocusMap[day.index] || (scheduleDraftDays.includes(day.index) ? "auto" : "rest")));
    setTrainingDays(getTrainingDays());
    setScheduleDraftDays(getTrainingDays());
    setTrainingFocusMap(getTrainingFocusMap());
    setScheduleDirty(false);
    localStorage.setItem("training_schedule_saved_v1", "true");
    setScheduleEditing(false);
    setScheduleMessage("Your weekly schedule is saved and ready to use.");
  };
  const editWeeklySchedule = () => {
    setScheduleDraftDays(getTrainingDays());
    setTrainingFocusMap(getTrainingFocusMap());
    setScheduleDirty(false);
    setScheduleMessage("");
    setScheduleEditing(true);
  };
  const cancelWeeklyScheduleEdit = () => {
    setScheduleDraftDays(getTrainingDays());
    setTrainingFocusMap(getTrainingFocusMap());
    setScheduleDirty(false);
    setScheduleEditing(false);
    setScheduleMessage("");
  };

  // Compute body stats from user profile
  const profileHeight = auth.profile?.height || 0;
  const profileWeight = auth.profile?.weight || 0;
  const validHeight = profileHeight >= 120 && profileHeight <= 230;
  const validWeight = profileWeight >= 30 && profileWeight <= 350;
  const bmi = validHeight && validWeight ? (profileWeight / ((profileHeight / 100) ** 2)).toFixed(1) : "—";

  // Workout logging state
  const [workoutStartTime, setWorkoutStartTime] = useState<number>(0);
  const [workoutError, setWorkoutError] = useState("");

  // Create workout form
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<"Strength" | "Cardio" | "Hybrid">("Strength");
  const [newDifficulty, setNewDifficulty] = useState(2);
  const [newExercises, setNewExercises] = useState<Exercise[]>([
    { name: "", sets: 3, reps: 10, rest: 60, completed: 0 },
  ]);
  const [exerciseNumberDrafts, setExerciseNumberDrafts] = useState<Record<number, Partial<Record<ExerciseNumberField, string>>>>({});

  // Nutrition state
  const [foods, setFoods] = useState<FoodEntry[]>(() => {
    try {
      const saved = localStorage.getItem("nutrition_foods");
      return saved ? normalizeFoodEntries(JSON.parse(saved) as FoodEntry[]) : [];
    } catch { return []; }
  });
  const [showAddFood, setShowAddFood] = useState(false);
  const [foodName, setFoodName] = useState("");
  const [foodQty, setFoodQty] = useState("1");
  const [foodMeal, setFoodMeal] = useState<"Breakfast" | "Lunch" | "Dinner" | "Snack">(getCurrentMeal);

  // Collapsible sections
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    stats: true, workouts: true, nutrition: true,
  });

  // Update Stats modal
  const [showUpdateStats, setShowUpdateStats] = useState(false);
  const [newWeight, setNewWeight] = useState(String(profileWeight || ""));
  const [newHeight, setNewHeight] = useState(String(profileHeight || ""));
  const [statsInputError, setStatsInputError] = useState("");

  // Initialize body stats history with profile data
  useEffect(() => {
    if (profileWeight > 0 && profileHeight > 0) {
      const history = bodyStatsHistoryDB.getAll();
      if (history.length === 0) {
        bodyStatsHistoryDB.add({ date: getLocalDateKey(), weight: profileWeight, height: profileHeight });
      }
    }
  }, [profileWeight, profileHeight]);

  const bodyHistory = bodyStatsHistoryDB.getAll();
  const firstStat = bodyHistory[0] || null;
  const latestStat = bodyHistory[bodyHistory.length - 1] || null;
  const validFirstStat = firstStat && firstStat.weight >= 30 && firstStat.weight <= 350 ? firstStat : null;
  const validLatestStat = latestStat && latestStat.weight >= 30 && latestStat.weight <= 350 ? latestStat : null;
  const weightDelta = validFirstStat && validLatestStat && bodyHistory.length > 1
    ? validLatestStat.weight - validFirstStat.weight : null;

  const saveUpdatedStats = () => {
    const w = parseFloat(newWeight);
    const h = parseFloat(newHeight);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 30 || w > 350 || h < 120 || h > 230) {
      setStatsInputError("Enter a weight from 30–350 kg and a height from 120–230 cm.");
      return;
    }
    bodyStatsHistoryDB.add({ date: getLocalDateKey(), weight: w, height: h });
    auth.updateProfile({ weight: w, height: h });
    setStatsInputError("");
    setShowUpdateStats(false);
  };

  // Daily missions
  const [missions, setMissions] = useState(() => {
    try {
      const saved = localStorage.getItem("daily_missions");
      const data = saved ? JSON.parse(saved) : null;
      if (data && data.date === new Date().toDateString()) return data.missions;
    } catch {
      // Use the default mission list when saved data is malformed.
    }
    return [
      { id: "workout", label: "Complete a workout", done: false },
      { id: "protein", label: "Reach protein goal", done: false },
      { id: "habits", label: "Complete 3 habits", done: false },
    ];
  });

  const saveMissions = useCallback((m: typeof missions) => {
    setMissions(m);
    localStorage.setItem("daily_missions", JSON.stringify({ date: new Date().toDateString(), missions: m }));
  }, []);

  // Save workouts
  useEffect(() => {
    localStorage.setItem("gym_workouts", JSON.stringify(workouts));
  }, [workouts]);

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const proteinTarget = getProteinGoal(auth.profile) || 0;
  const todayKey = getLocalDateKey();
  const todayFoods = foods.filter(food => food.date === todayKey);
  const eatenFoods = todayFoods.filter(f => f.checked);
  const totalProtein = useMemo(() => eatenFoods.reduce((a, f) => a + f.protein, 0), [eatenFoods]);
  const canTrackSupplements = Boolean(auth.profile && auth.profile.age >= 18);
  const todaySupplements = canTrackSupplements ? supplements.filter(supplement => supplement.date === todayKey && supplement.taken) : [];
  const loggedSupplementProtein = todaySupplements
    .filter(supplement => supplement.category === "protein")
    .reduce((total, supplement) => total + (supplement.proteinGrams || 0), 0);
  const loggedCreatineGrams = todaySupplements
    .filter(supplement => supplement.category === "creatine")
    .reduce((total, supplement) => total + (supplement.creatineGrams || 0), 0);
  const dailyTotalProtein = totalProtein + loggedSupplementProtein;
  const dailyProteinTarget = proteinTarget;

  const saveFoods = (updated: FoodEntry[]) => {
    setFoods(updated);
    localStorage.setItem("nutrition_foods", JSON.stringify(updated));
  };

  useEffect(() => {
    // Migrate older entries once so they stop counting after their first local day.
    localStorage.setItem("nutrition_foods", JSON.stringify(foods));
  }, [foods]);

  const addFood = () => {
    if (!foodName.trim()) return;
    const nutrition = detectNutrition(foodName, foodQty);
    if (!nutrition.detected) return;
    const entry: FoodEntry = {
      id: Date.now().toString(),
      name: foodName.trim(),
      quantity: foodQty.trim() || "1",
      protein: nutrition.protein, carbs: nutrition.carbs, calories: nutrition.calories, fat: nutrition.fat, date: todayKey, meal: foodMeal, checked: true,
    };
    saveFoods([...foods, entry]);
    setFoodName("");
    setFoodQty("1");
    setFoodMeal(getCurrentMeal());
    setShowAddFood(false);
  };

  const addQuickFood = (name: string, quantity: string) => {
    const nutrition = detectNutrition(name, quantity);
    const entry: FoodEntry = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name, quantity, protein: nutrition.protein, carbs: nutrition.carbs, calories: nutrition.calories, fat: nutrition.fat, date: todayKey, meal: foodMeal, checked: true };
    saveFoods([...foods, entry]);
  };

  const toggleFood = (id: string) => saveFoods(foods.map(f => f.id === id ? { ...f, checked: !f.checked } : f));
  const removeFood = (id: string) => saveFoods(foods.filter(f => f.id !== id));

  // Workout helpers
  const addExercise = () => {
    setNewExercises(prev => [...prev, { name: "", sets: 3, reps: 10, rest: 60, completed: 0 }]);
    setWorkoutFormError("");
  };
  const updateExercise = (i: number, field: keyof Exercise, value: string | number) => {
    setNewExercises(prev => prev.map((e, idx) => idx === i ? { ...e, [field]: value } : e));
    setWorkoutFormError("");
  };
  const resolveExerciseNumber = (index: number, field: ExerciseNumberField, currentValue: number, minimum: number, maximum: number) => {
    const draft = exerciseNumberDrafts[index]?.[field];
    const parsed = Number.parseInt(draft || "", 10);
    return draft?.trim() && Number.isFinite(parsed) ? Math.min(maximum, Math.max(minimum, parsed)) : currentValue;
  };
  const commitExerciseNumber = (index: number, field: ExerciseNumberField, minimum: number, maximum: number) => {
    const draft = exerciseNumberDrafts[index]?.[field];
    if (draft === undefined) return;
    const currentValue = newExercises[index]?.[field] ?? minimum;
    const nextValue = resolveExerciseNumber(index, field, currentValue, minimum, maximum);
    updateExercise(index, field, nextValue);
    setExerciseNumberDrafts(previous => {
      const next = { ...previous };
      if (next[index]) {
        delete next[index]?.[field];
        if (Object.keys(next[index] || {}).length === 0) delete next[index];
      }
      return next;
    });
  };
  const removeExercise = (i: number) => {
    setNewExercises(prev => prev.filter((_, idx) => idx !== i));
    setExerciseNumberDrafts({});
  };

  const addCustomExercise = () => {
    const name = customExerciseInput.trim();
    if (!name) {
      setWorkoutFormError("Enter an exercise name before adding it.");
      return;
    }
    setNewExercises(prev => {
      const blankIndex = prev.findIndex(exercise => !exercise.name.trim());
      const nextExercise = { name, sets: 3, reps: 10, rest: 60, completed: 0 };
      return blankIndex < 0 ? [...prev, nextExercise] : prev.map((exercise, index) => index === blankIndex ? nextExercise : exercise);
    });
    setCustomExerciseInput("");
    setWorkoutFormError("");
  };

  const editWorkout = (workout: Workout) => {
    setExerciseNumberDrafts({});
    setEditingWorkoutId(workout.id);
    setNewName(workout.name);
    setNewType(workout.type);
    setNewDifficulty(workout.difficulty);
    setWorkoutMode(workout.mode);
    setWorkoutDayType(workout.dayType || "full_body");
    setNewExercises(workout.exercises.map(exercise => ({ ...exercise, completed: 0 })));
    localStorage.setItem("workout_mode", workout.mode);
    setWorkoutFormError("");
    setScreen("create");
  };

  const cancelWorkoutEdit = () => {
    setExerciseNumberDrafts({});
    setEditingWorkoutId(null);
    setWorkoutFormError("");
    setNewName("");
    setNewExercises([{ name: "", sets: 3, reps: 10, rest: 60, completed: 0 }]);
    setCustomExerciseInput("");
    setNewType("Strength");
    setNewDifficulty(2);
    setWorkoutDayType("full_body");
    setScreen("main");
  };

  const saveWorkout = () => {
    if (!newName.trim()) {
      setWorkoutFormError("Add a name for this workout.");
      return;
    }
    if (newExercises.length === 0 || newExercises.some(e => !e.name.trim())) {
      setWorkoutFormError("Add at least one named exercise or remove the blank exercise row.");
      return;
    }
    const workout: Workout = {
      id: editingWorkoutId || Date.now().toString(), name: newName.trim(), type: newType,
      difficulty: newDifficulty, mode: workoutMode,
      dayType: workoutDayType,
      exercises: newExercises.map((exercise, index) => ({
        ...exercise,
        name: exercise.name.trim(),
        sets: resolveExerciseNumber(index, "sets", exercise.sets, 1, 20),
        reps: newType === "Cardio" ? 0 : resolveExerciseNumber(index, "reps", exercise.reps, 1, 100),
        ...(newType === "Cardio" ? { durationMinutes: resolveExerciseNumber(index, "durationMinutes", exercise.durationMinutes ?? exercise.reps, 1, 100) } : { durationMinutes: undefined }),
        rest: resolveExerciseNumber(index, "rest", exercise.rest, 15, 600),
        completed: 0,
      })),
      completed: false,
    };
    setWorkouts(prev => {
      if (!editingWorkoutId) return [...prev, workout];
      // A built-in plan can be customized before it exists in the user's library.
      return prev.some(existing => existing.id === editingWorkoutId)
        ? prev.map(existing => existing.id === editingWorkoutId ? workout : existing)
        : [...prev, workout];
    });
    setEditingWorkoutId(null);
    setWorkoutFormError("");
    setNewName("");
    setNewExercises([{ name: "", sets: 3, reps: 10, rest: 60, completed: 0 }]);
    setExerciseNumberDrafts({});
    setCustomExerciseInput("");
    setWorkoutDayType("full_body");
    setScreen("main");
  };

  const startWorkout = (w: Workout) => {
    setActiveWorkout({ ...w, exercises: w.exercises.map(e => ({ ...e, completed: 0 })) });
    setWorkoutDayType(w.dayType || "full_body");
    setWorkoutError("");
    setWorkoutStartTime(Date.now());
    setScreen("active");
  };

  const finishWorkout = () => {
    if (!activeWorkout) return;
    const completedExercises = activeWorkout.exercises.reduce((a, e) => a + (e.completed >= e.sets ? 1 : 0), 0);
    if (completedExercises < 1) {
      setWorkoutError("Complete at least one exercise before saving this workout. Stop early if you feel unwell.");
      return;
    }
    const duration = Math.round((Date.now() - workoutStartTime) / 60000);

    // Save to history
    const log: WorkoutLog = {
      id: Date.now().toString(),
      workoutName: activeWorkout.name,
      date: new Date().toISOString(),
      type: activeWorkout.type,
      duration,
      xpEarned: 0,
      exercises: activeWorkout.exercises.map(e => ({
        name: e.name,
        // Cardio time is recorded in minutes, never in the strength set/reps ledger.
        sets: activeWorkout.type !== "Cardio" && e.completed >= e.sets
          ? Array.from({ length: e.sets }, () => ({ weight: e.loadKg || 0, reps: e.reps }))
          : [],
        targetSets: e.sets,
        targetReps: activeWorkout.type === "Cardio" ? 0 : e.reps,
        ...(activeWorkout.type === "Cardio" ? { durationMinutes: e.durationMinutes ?? e.reps } : {}),
        restTime: e.rest,
        completed: e.completed >= e.sets,
      })),
    };
    saveWorkoutLog(log);

    setWorkouts(prev => prev.map(w => w.id === activeWorkout.id ? { ...w, completed: true } : w));

    setActiveWorkout(null);
    setWorkoutError("");
    setScreen("main");
  };

  const quitWorkout = () => {
    const hasCompletedExercises = activeWorkout?.exercises.some(exercise => exercise.completed >= exercise.sets);
    if (hasCompletedExercises && !window.confirm("Quit this session? Completed exercises will not be added to workout history.")) return;
    setActiveWorkout(null);
    setWorkoutError("");
    setScreen("main");
  };

  const deleteWorkout = (id: string) => {
    setWorkouts(prev => prev.filter(w => w.id !== id));
  };

  const toggleWorkoutMode = (mode: "home" | "gym") => {
    setWorkoutMode(mode);
    localStorage.setItem("workout_mode", mode);
  };

  const visibleWorkouts = workouts.filter(workout => workout.mode === workoutMode);

  const startSuggestedPlan = (plan: { name: string; sets: number; reps: number; xp: number }[]) => {
    if (plan.length === 0) return;
    const suggested: Workout = {
      id: `suggested-${workoutMode}`,
      name: `${workoutMode === "home" ? "Home" : "Gym"} Starter Plan`,
      type: "Strength",
      difficulty: auth.profile?.activityLevel === "Advanced" ? 3 : auth.profile?.activityLevel === "Intermediate" ? 2 : 1,
      mode: workoutMode,
      exercises: plan.map(exercise => ({ ...exercise, rest: 60, completed: 0 })),
      completed: false,
    };
    setWorkouts(current => [...current.filter(workout => workout.id !== suggested.id), suggested]);
    startWorkout(suggested);
  };

  // Computed data
  const weeklyStats = getWeeklyStats();
  const workoutHistory = getWorkoutHistory();
  const aiInsights = getAIWorkoutAnalysis(workoutHistory);
  const recovery = getRecoveryScore();

  // Check protein mission
  useEffect(() => {
    if (dailyProteinTarget > 0 && dailyTotalProtein >= dailyProteinTarget) {
      const updated = missions.map(m => m.id === "protein" ? { ...m, done: true } : m);
      if (JSON.stringify(updated) !== JSON.stringify(missions)) saveMissions(updated);
    }
  }, [dailyTotalProtein, dailyProteinTarget, missions, saveMissions]);

  const activeTotalExercises = activeWorkout?.exercises.length ?? 0;
  const activeWorkoutName = activeWorkout?.name ?? "";
  const activeCompletedExercises = activeWorkout?.exercises.reduce(
    (count, exercise) => count + (exercise.completed >= exercise.sets ? 1 : 0), 0,
  ) ?? 0;
  const recentWorkoutContext = workoutHistory.slice(-4).map(log => {
    const details = log.exercises.filter(exercise => exercise.completed || exercise.sets.length > 0).slice(0, 5)
      .map(exercise => log.type === "Cardio"
        ? `${exercise.name} ${exercise.durationMinutes ?? 0} min`
        : `${exercise.name} ${exercise.sets.length || exercise.targetSets}×${exercise.targetReps}${exercise.sets.some(set => set.weight > 0) ? ` @ ${Math.max(...exercise.sets.map(set => set.weight))}kg` : " (load unrecorded)"}`).join(", ");
    return `${log.workoutName}: ${details || `${log.exercises.length} planned exercises`}, ${log.duration} min`;
  }).join("; ") || "No workout sessions logged yet.";
  const recentNutritionContext = eatenFoods.slice(-5).map(food => `${food.name} (${food.quantity}; ${food.protein} g protein, ${food.calories} kcal logged)`).join("; ") || "No food recorded today.";

  useEffect(() => {
    if (screen !== "active" || !activeWorkoutName) return;
    const request: CoachRequest = {
      message: `Give me a brief, encouraging tip for ${activeCompletedExercises} of ${activeTotalExercises} exercises completed today. Keep it under 20 words. No diagnosis or supplement prescription.`,
      conversation: [],
      domain: "fitness",
      ageBand: getAgeBand(auth.profile?.age ?? 18),
      locale: "en",
      personaId: "quick-buddy",
      profileContext: auth.profile,
      workoutMode,
      recentWorkouts: recentWorkoutContext,
      nutritionSummary: recentNutritionContext,
      activityContext: `Current session: ${activeWorkoutName}; ${workoutDayType} focus; ${activeCompletedExercises} of ${activeTotalExercises} exercises marked complete.`,
      preferences: `${auth.profile?.activityLevel || "Beginner"} experience; ${workoutMode} equipment; goal: ${auth.profile?.goal || "not set"}; training days: ${WEEKDAYS.filter(day => trainingDays.includes(day.index)).map(day => day.name).join(", ") || "none selected"}`,
    };
    replyWithSelectedCoach(request).then(answer => setAiEncouragement(answer)).catch(() => setAiEncouragement(null));}, [screen, activeWorkout?.id, activeWorkoutName, activeCompletedExercises, activeTotalExercises, auth.profile, workoutDayType, workoutMode, trainingDays, recentWorkoutContext, recentNutritionContext]);

  // Trainer screen
  if (screen === "trainer") {
    return (
      <div className="px-4 pt-6 pb-28">
        <GymTrainer workoutMode={workoutMode} onBack={() => setScreen("main")} />
      </div>
    );
  }

  // Workout history
  if (screen === "weekly") {
    return (
      <div className="px-4 pt-6 pb-28 space-y-5">
        <div className="flex items-center justify-between">
          <button onClick={() => setScreen("main")} className="flex items-center gap-2 text-muted-foreground text-sm">
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="text-lg font-semibold">Workout history</h1>
          <div className="w-12" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card rounded-xl p-4 text-center"><p className="text-2xl font-bold">{weeklyStats.workoutsCompleted}</p><p className="mt-1 text-[10px] text-muted-foreground">Sessions · last 7 days</p></div>
          <div className="bg-card rounded-xl p-4 text-center"><p className="text-2xl font-bold">{weeklyStats.avgWorkoutDuration || "—"}</p><p className="mt-1 text-[10px] text-muted-foreground">Average minutes</p></div>
        </div>

        <div className="bg-card rounded-xl p-4 card-shadow space-y-2">
          <h3 className="text-sm font-semibold">Recent Workouts</h3>
          {workoutHistory.slice(-5).reverse().map(log => (
            <div key={log.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
              <div>
                <p className="text-xs font-medium">{log.workoutName}</p>
                <p className="text-[10px] text-muted-foreground">
                  {new Date(log.date).toLocaleDateString([], { month: "short", day: "numeric" })} · {log.duration}min
                </p>
              </div>
              <span className="text-[10px] text-muted-foreground">{log.exercises.length} exercises</span>
            </div>
          ))}
          {workoutHistory.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-3">No workouts logged yet</p>
          )}
        </div>
      </div>
    );
  }

  // Active workout screen with weight logging
  if (screen === "active" && activeWorkout) {
    const totalExercises = activeWorkout.exercises.length;
    const completedExercises = activeCompletedExercises;
    const progress = totalExercises > 0 ? (completedExercises / totalExercises) * 100 : 0;

    return (
      <main className="mx-auto max-w-2xl space-y-5 px-4 pb-28 pt-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <button onClick={quitWorkout} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground">
            <ArrowLeft size={16} /> Exit
          </button>
          <div className="min-w-0 flex-1 px-2 text-center">
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-muted-foreground">Training session</p>
            <h1 className="mt-1 truncate text-base font-semibold tracking-tight">{activeWorkout.name}</h1>
          </div>
          <button onClick={finishWorkout} disabled={completedExercises === 0} className="min-h-11 rounded-xl bg-foreground px-4 text-xs font-semibold text-background transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-35">Finish</button>
        </div>

        <section aria-label="Workout progress" className="relative overflow-hidden rounded-3xl bg-foreground p-5 text-background shadow-xl shadow-foreground/10">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-background/60">Session progress</p>
              <p className="mt-2 text-sm font-medium">{completedExercises} of {totalExercises} exercises complete</p>
            </div>
            <p className="text-4xl font-semibold leading-none tracking-[-0.06em]">{Math.round(progress)}<span className="ml-0.5 text-lg text-background/55">%</span></p>
          </div>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-background/20">
            <div className="h-full rounded-full bg-background transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-[10px] text-background/55">{totalExercises - completedExercises} remaining</p>
        </section>

        {/* AI encouragement */}
        {aiEncouragement && (
          <p className="px-2 text-xs leading-relaxed text-primary mb-3">{aiEncouragement}</p>
        )}

        <button onClick={() => navigate("/chat/quick-buddy", { state: { activeWorkout: { name: activeWorkout.name, type: activeWorkout.type, exercises: activeWorkout.exercises.map(exercise => ({ name: exercise.name, sets: exercise.sets, reps: exercise.reps, durationMinutes: exercise.durationMinutes, completed: exercise.completed })) } } })} className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs font-semibold text-primary transition hover:border-primary/40">
          <MessageCircle size={15} /> Ask your trainer about this workout
        </button>

        <p className="px-1 text-xs leading-relaxed text-muted-foreground">Finish each movement at your own pace, then tap the check. Rest whenever you need it. Your check records completion; it does not assess form.</p>
        {workoutError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{workoutError}</p>}

        <div className="space-y-3">
          {activeWorkout.exercises.map((exercise, i) => {
            const isDone = exercise.completed >= exercise.sets;

            return (
              <article key={`${exercise.name}-${i}`} className={`flex items-center gap-4 rounded-2xl border p-4 transition-all duration-200 ${isDone ? "border-foreground/30 bg-secondary/60" : "border-border bg-card shadow-sm hover:border-foreground/30"}`}>
                <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-semibold ${isDone ? "bg-foreground text-background" : "bg-secondary text-muted-foreground"}`}>
                  {isDone ? <Check size={16} strokeWidth={2.5} /> : String(i + 1).padStart(2, "0")}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className={`text-sm font-semibold tracking-tight ${isDone ? "text-muted-foreground" : "text-foreground"}`}>{exercise.name}</h3>
                  <p className="mt-1 text-[10px] text-muted-foreground">{exercise.sets} {activeWorkout.type === "Cardio" ? "rounds" : "sets"} <span className="px-1 text-border">/</span> {activeWorkout.type === "Cardio" ? `${exercise.durationMinutes ?? exercise.reps} min` : `${exercise.reps} reps`}</p>
                  {activeWorkout.type !== "Cardio" && <label className="mt-2 flex items-center gap-2 text-[9px] text-muted-foreground">
                    Load used · kg <span className="text-[8px] opacity-75">(optional; leave blank for bodyweight)</span>
                    <input aria-label={`Load used for ${exercise.name} in kilograms`} type="number" min="0" max="500" step="0.5" inputMode="decimal" value={exercise.loadKg ?? ""} onChange={event => {
                      const value = event.target.value === "" ? undefined : Number(event.target.value);
                      setActiveWorkout(previous => previous ? { ...previous, exercises: previous.exercises.map((item, index) => index === i ? { ...item, loadKg: value } : item) } : previous);
                    }} className="w-16 rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground" />
                  </label>}
                </div>
                <button
                  type="button"
                  aria-pressed={isDone}
                  aria-label={isDone ? `Mark ${exercise.name} as not done` : `Mark ${exercise.name} done`}
                  onClick={() => {
                    setActiveWorkout(prev => {
                      if (!prev) return prev;
                      const exercises = prev.exercises.map((e, idx) =>
                        idx === i ? { ...e, completed: e.completed >= e.sets ? 0 : e.sets } : e
                      );
                      return { ...prev, exercises };
                    });
                  }}
                  className={`grid h-11 min-w-11 place-items-center rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    isDone
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground"
                  }`}
                >
                  <Check size={18} strokeWidth={2.5} />
                </button>
              </article>
            );
          })}
        </div>
      </main>
    );
  }

  // Create workout screen
  if (screen === "create") {
    return (
      <div className="px-4 pt-6 pb-28 space-y-6">
        <div className="flex items-center justify-between">
          <button onClick={cancelWorkoutEdit} className="flex items-center gap-2 text-muted-foreground text-sm">
            <ArrowLeft size={16} /> Cancel
          </button>
          <h1 className="text-lg font-semibold">{editingWorkoutId ? "Edit" : "Create"} {workoutMode === "home" ? "Home" : "Gym"} Workout</h1>
          <button onClick={saveWorkout} className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><Save size={14} />{editingWorkoutId ? "Save changes" : "Save"}</button>
        </div>
        {workoutFormError && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{workoutFormError}</p>}

        {/* Workout day type selector */}
        <div className="bg-card rounded-lg p-4 card-shadow space-y-2">
          <p className="text-[10px] text-muted-foreground">Workout focus</p>
          <p className="text-[9px] leading-relaxed text-muted-foreground">Rest days are set in your weekly schedule. Choose the muscle group or split this workout trains.</p>
          <div role="group" aria-label="Workout focus" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {["full_body", "push", "pull", "chest", "back", "shoulders", "arms", "legs", "cardio", "other"].map(day => (
              <button
                key={day}
                onClick={() => setWorkoutDayType(day as WorkoutDayType)}
                aria-pressed={workoutDayType === day}
                className={`rounded-md px-2 py-2 text-xs font-medium capitalize transition ${workoutDayType === day ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                {day.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-card rounded-lg p-4 card-shadow space-y-3">
            <p className="text-[11px] text-muted-foreground">Saved to your {workoutMode === "home" ? "home" : "gym"} workouts.</p>
            <input value={newName} onChange={e => { setNewName(e.target.value); setWorkoutFormError(""); }} placeholder="Workout name"
              className="w-full bg-transparent text-sm font-medium placeholder:text-muted-foreground outline-none" />
            <div className="flex gap-2">
              {(["Strength", "Cardio", "Hybrid"] as const).map(t => (
                <button key={t} onClick={() => {
                  if (t !== newType) {
                    setExerciseNumberDrafts({});
                    setNewExercises(previous => previous.map(exercise => t === "Cardio"
                      ? { ...exercise, durationMinutes: exercise.durationMinutes ?? exercise.reps }
                      : { ...exercise, reps: exercise.reps > 0 ? exercise.reps : exercise.durationMinutes ?? 10, durationMinutes: undefined }));
                    setNewType(t);
                  }
                }}
                  className={`flex-1 text-xs py-2 rounded-md transition-all ${newType === t ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  {t}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {[1, 2, 3].map(d => (
                <button key={d} onClick={() => setNewDifficulty(d)}
                  className={`flex-1 text-xs py-2 rounded-md transition-all ${newDifficulty === d ? "bg-xp text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  {difficultyLabels[d - 1]}
                </button>
              ))}
            </div>
          </div>

          {/* Custom exercise input */}
          <div className="bg-card rounded-lg p-4 card-shadow space-y-2">
            <p className="text-[10px] text-muted-foreground">Add custom exercise</p>
            <div className="flex gap-2">
              <input
                value={customExerciseInput}
                onChange={e => { setCustomExerciseInput(e.target.value); setWorkoutFormError(""); }}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCustomExercise(); } }}
                placeholder="Custom exercise name"
                className="flex-1 bg-secondary rounded-md px-2 py-1.5 text-sm outline-none"
              />
              <button
                type="button"
                onClick={addCustomExercise}
                disabled={!customExerciseInput.trim()}
                className="flex items-center gap-1 text-xs text-primary font-medium rounded-md bg-primary text-primary-foreground px-3 py-1.5"
              >
                <Plus size={14} /> Add
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground">Press Enter or click Add. Adding a custom move fills the first empty exercise row.</p>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Exercises</h2>
            <button onClick={addExercise} className="flex items-center gap-1 text-xs text-primary font-medium">
              <Plus size={14} /> Add
            </button>
          </div>
          {newExercises.map((ex, i) => (
            <div key={i} className="bg-card rounded-lg p-4 card-shadow space-y-3">
              <div className="flex items-center justify-between">
                <input value={ex.name} onChange={e => updateExercise(i, "name", e.target.value)} placeholder="Exercise name"
                  className="flex-1 bg-transparent text-sm font-medium placeholder:text-muted-foreground outline-none" />
                {newExercises.length > 1 && (
                  <button onClick={() => removeExercise(i)} className="p-1 text-muted-foreground"><X size={14} /></button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: newType === "Cardio" ? "Rounds" : "Sets", field: "sets" as const, val: ex.sets, min: 1, max: 20 },
                  { label: newType === "Cardio" ? "Minutes per round" : "Reps", field: (newType === "Cardio" ? "durationMinutes" : "reps") as "durationMinutes" | "reps", val: newType === "Cardio" ? ex.durationMinutes ?? ex.reps : ex.reps, min: 1, max: 100 },
                  { label: "Rest (s)", field: "rest" as const, val: ex.rest, min: 15, max: 600 },
                ].map(({ label, field, val, min, max }) => (
                  <div key={field}>
                    <label className="text-[10px] text-muted-foreground">{label}</label>
                    <input type="number" min={min} max={max} value={exerciseNumberDrafts[i]?.[field] ?? val} onChange={e => setExerciseNumberDrafts(previous => ({ ...previous, [i]: { ...previous[i], [field]: e.target.value } }))} onBlur={() => commitExerciseNumber(i, field, min, max)} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
                      className="w-full bg-secondary rounded-md px-2 py-1.5 text-sm text-center outline-none" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const todayWeekday = new Date().getDay();
  const todaySchedule = getScheduledWorkout(trainingDays, todayWeekday, workoutMode);
  const isTodayRestDay = todaySchedule === null;
  const nextTrainingDay = getNextTrainingDay(trainingDays, todayWeekday);
  const nextScheduledWorkout = nextTrainingDay === undefined ? null : getScheduledWorkout(trainingDays, nextTrainingDay, workoutMode);
  const scheduledTemplate = getTemplateForScheduledWorkout(todaySchedule, workoutTemplates, workoutMode);
  const customizedTodayPlan = todaySchedule ? workouts.find(workout => workout.id === `template-${todaySchedule.templateId}` && workout.mode === workoutMode) : undefined;
  const trainingLevel = auth.profile?.activityLevel || "Beginner";
  const firstPlan = scheduledTemplate ? {
    ...scheduledTemplate,
    name: customizedTodayPlan?.name || scheduledTemplate.name,
    type: customizedTodayPlan?.type || scheduledTemplate.type || (/conditioning/i.test(scheduledTemplate.focus) ? "Hybrid" : "Strength"),
    level: trainingLevel as "Beginner" | "Intermediate" | "Advanced",
    exercises: customizedTodayPlan ? customizedTodayPlan.exercises.map(({ completed: _completed, ...exercise }) => exercise) : scheduledTemplate.exercises.map(exercise => ({
      ...exercise,
      sets: trainingLevel === "Advanced" ? 4 : trainingLevel === "Intermediate" ? 3 : 2,
    })),
  } : undefined;
  const beginnerPlans = workoutTemplates.filter(plan => plan.mode === workoutMode && plan.level === "Beginner");
  const startTemplate = (plan: typeof workoutTemplates[number]) => startWorkout({
    id: `template-${plan.id}`, name: plan.name, type: plan.type || (/conditioning/i.test(plan.focus) ? "Hybrid" : "Strength"),
    difficulty: plan.level === "Advanced" ? 3 : plan.level === "Intermediate" ? 2 : 1, mode: plan.mode,
    exercises: plan.exercises.map(exercise => ({ ...exercise, reps: exercise.durationMinutes != null ? 0 : exercise.reps, completed: 0 })), completed: false,
  });
  const customizeTemplate = (plan: typeof workoutTemplates[number]) => editWorkout({
    id: `template-${plan.id}`, name: plan.name, type: plan.type || (/conditioning/i.test(plan.focus) ? "Hybrid" : "Strength"), difficulty: plan.level === "Advanced" ? 3 : plan.level === "Intermediate" ? 2 : 1, mode: plan.mode,
    exercises: plan.exercises.map(exercise => ({ ...exercise, reps: exercise.durationMinutes != null ? 0 : exercise.reps, completed: 0 })), completed: false,
  });

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pb-28 pt-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">Train · step by step</p>
          <h1 className="mt-2 text-2xl font-bold">Your gym session</h1>
          <p className="mt-1 text-sm text-muted-foreground">Pick a plan, follow one exercise at a time, and finish when you’re done.</p>
        </div>
        <button onClick={() => setScreen("weekly")} aria-label="Workout history" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-foreground"><Clock size={18} /></button>
      </header>

      <div role="group" aria-label="Training location" className="flex w-fit rounded-xl bg-secondary p-1">
        {(["gym", "home"] as const).map(mode => <button key={mode} type="button" aria-pressed={workoutMode === mode} onClick={() => toggleWorkoutMode(mode)} className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${workoutMode === mode ? "bg-card text-foreground shadow" : "text-muted-foreground"}`}>{mode === "gym" ? "At the gym" : "At home"}</button>)}
      </div>

      <section aria-label="Weekly training schedule" className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Your weekly training schedule</h2>
          <span className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-medium text-muted-foreground">{scheduleDraftDays.length} / 7 days</span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{scheduleEditing ? "Set a focus for each weekday, then save your plan. Auto uses a balanced split. Keep at least one recovery day." : "Your saved week is ready. Use Edit to change a workout day or its focus."}</p>
        {scheduleEditing ? <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
          {WEEKDAYS.map(day => {
            const currentFocus = trainingFocusMap[day.index] || (scheduleDraftDays.includes(day.index) ? "auto" : "rest");
            const isTrainingDay = scheduleDraftDays.includes(day.index);
            return <div key={day.index} className={`min-w-0 rounded-lg border p-2 transition-colors ${isTrainingDay ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"}`}>
              <div className="mb-1 flex items-center justify-between gap-1"><span className="text-[10px] font-bold uppercase">{day.short}</span><span className="text-[8px] font-medium opacity-70">{isTrainingDay ? "Train" : "Rest"}</span></div>
              {scheduleEditing ? <select aria-label={`${day.name} workout focus`} value={currentFocus} onChange={event => setDayFocus(day.index, event.target.value as TrainingFocus)} className={`h-8 w-full min-w-0 rounded-md border px-1 text-[9px] font-medium ${isTrainingDay ? "border-background/20 bg-background/10 text-background" : "border-border bg-secondary text-foreground"}`}>
                <option value="rest">Rest & recovery</option><option value="auto">Auto suggested split</option><option value="mobility">Mobility & recovery</option><option value="conditioning">Conditioning</option><option value="legs">Leg day</option><option value="shoulders">Shoulders & arms</option><option value="push">Push · chest, shoulders, triceps</option><option value="pull">Pull · back, biceps</option><option value="upper">Upper body</option><option value="full">Full body</option>
              </select> : <span className="block truncate text-[9px] leading-8">{currentFocus === "rest" ? "Recovery" : currentFocus === "auto" ? getScheduleDayLabel(trainingDays, day.index, workoutMode).replace(`${day.name} · `, "") : ({ mobility: "Mobility", conditioning: "Conditioning", legs: "Leg day", shoulders: "Shoulders", push: "Push", pull: "Pull", upper: "Upper body", full: "Full body" } as Record<string, string>)[currentFocus] || "Recovery"}</span>}
            </div>;
          })}
        </div> : <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4">{WEEKDAYS.map(day => {
          const focus = trainingFocusMap[day.index] || (trainingDays.includes(day.index) ? "auto" : "rest");
          const isTrainingDay = trainingDays.includes(day.index);
          const specialty = focus === "rest" ? "Recovery" : focus === "auto" ? getScheduleDayLabel(trainingDays, day.index, workoutMode).replace(`${day.name} · `, "") : ({ mobility: "Mobility", conditioning: "Conditioning", legs: "Leg day", shoulders: "Shoulders & arms", push: "Push day", pull: "Pull day", upper: "Upper body", full: "Full body" } as Record<string, string>)[focus] || "Recovery";
          return <div key={day.index} className={`grid min-h-12 grid-cols-2 overflow-hidden rounded-lg border text-[10px] ${isTrainingDay ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"}`}><div className="flex items-center justify-between px-2"><span className="font-bold uppercase">{day.short}</span><span className="text-[8px] opacity-65">{isTrainingDay ? "Train" : "Rest"}</span></div><div className="flex items-center border-l border-current/15 px-2 font-medium"><span className="truncate">{specialty}</span></div></div>;
        })}</div>}
        <div className="flex items-center justify-end gap-2">{scheduleEditing ? <><button type="button" onClick={saveWeeklySchedule} disabled={!scheduleDirty} className="min-h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45">{scheduleDirty ? "Save schedule" : "Make a change to save"}</button>{localStorage.getItem("training_schedule_saved_v1") === "true" && <button type="button" onClick={cancelWeeklyScheduleEdit} className="min-h-10 rounded-xl border border-border px-4 text-sm font-semibold">Cancel</button>}</> : <button type="button" onClick={editWeeklySchedule} className="min-h-10 rounded-xl border border-border px-4 text-sm font-semibold">Edit schedule</button>}</div>
        {scheduleMessage && <p role="status" className="text-[10px] text-muted-foreground">{scheduleMessage}</p>}
        {scheduleDraftDays.length === 0 && <p className="rounded-lg bg-secondary/60 p-2.5 text-[10px] text-muted-foreground">All days are set to rest. Choose a day when you’re ready to train again.</p>}
      </section>



      <button onClick={() => navigate("/chat/quick-buddy")} className="flex w-full items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-left transition hover:border-primary/40">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><MessageCircle size={18} /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Ask your personal trainer</span><span className="mt-1 block text-xs text-muted-foreground">Chat about today’s plan, exercise setup, recovery, or food. Your saved training and profile context are included.</span></span>
        <ArrowRight size={16} className="shrink-0 text-muted-foreground" />
      </button>

      {isTodayRestDay ? <section role="status" className="space-y-3 rounded-3xl border border-border bg-card p-5">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-muted-foreground">Schedule · recovery</p>
        <h2 className="text-xl font-semibold tracking-tight">Today is a rest day</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">You don’t need seven different workouts. Rest supports your next session. An easy walk or gentle mobility is optional; don’t make up a missed workout today.</p>
        <p className="rounded-xl bg-secondary/50 p-3 text-xs font-medium">{nextTrainingDay === undefined ? "All days are currently set to rest." : `Next: ${getWeekdayName(nextTrainingDay)} · ${nextScheduledWorkout?.focus || "scheduled session"}.`}</p>
      </section> : <section className="overflow-hidden rounded-3xl border border-foreground bg-foreground p-5 text-background shadow-xl shadow-foreground/10">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-background/55">Today · {todaySchedule?.focus || "scheduled training"}</p>
        <h2 className="mt-3 text-xl font-semibold tracking-tight">{firstPlan?.name || "Full-body basics"}</h2>
        <p className="mt-2 text-xs leading-relaxed text-background/65">{firstPlan?.level} plan · session {todaySchedule ? todaySchedule.sessionNumber + 1 : 1} of {trainingDays.length} scheduled. Choose a comfortable load and move with control.</p>
        {firstPlan && <div className="mt-5 space-y-2">{firstPlan.exercises.map((exercise, index) => <div key={`${exercise.name}-${index}`} className="flex items-center gap-3 rounded-xl border border-background/10 bg-background/5 px-3 py-2.5"><span className="grid h-7 w-7 place-items-center rounded-lg bg-background text-[10px] font-semibold text-foreground">{String(index + 1).padStart(2, "0")}</span><span className="min-w-0 flex-1 text-xs font-medium">{exercise.name}</span><span className="text-[10px] text-background/55">{exercise.sets} × {firstPlan.type === "Cardio" ? `${exercise.durationMinutes ?? exercise.reps} min` : `${exercise.reps} reps`}</span></div>)}</div>}
        <div className="mt-5 grid grid-cols-[1fr_auto] gap-2"><button onClick={() => firstPlan && startTemplate(firstPlan)} disabled={!firstPlan} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-background px-4 text-sm font-semibold text-foreground transition hover:opacity-90 disabled:opacity-50"><Play size={15} /> Start workout</button><button type="button" onClick={() => firstPlan && customizeTemplate(firstPlan)} disabled={!firstPlan} aria-label={`Customize ${firstPlan?.name || "workout plan"}`} className="grid min-h-12 min-w-12 place-items-center rounded-xl border border-background/20 bg-background/10 text-background"><Edit3 size={16}/></button></div>
      </section>}

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">A few things to know</h2>
        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
          <li>• Rest about 1–2 minutes between sets, or until you feel ready.</li>
          <li>• You don’t need to lift to failure. Stop if you feel sharp pain or dizzy.</li>
          <li>• Ask gym staff to show you how to adjust unfamiliar equipment.</li>
        </ul>
      </section>

      {beginnerPlans.length > 1 && <section className="space-y-2">
        <h2 className="text-sm font-semibold">Other starter sessions</h2>
        {beginnerPlans.filter(plan => plan.id !== firstPlan?.id).slice(0, 6).map(plan => <div key={plan.id} className="flex items-center gap-2 rounded-xl border border-border bg-card p-3"><button onClick={() => startTemplate(plan)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><Dumbbell size={17} /></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{plan.name}</span><span className="mt-1 block text-[10px] text-muted-foreground">{plan.focus} · {plan.exercises.length} exercises</span></span><ArrowRight size={15} className="text-muted-foreground" /></button><button type="button" onClick={() => customizeTemplate(plan)} aria-label={`Customize ${plan.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-foreground"><Edit3 size={14}/></button></div>)}
      </section>}

      {(!auth.profile || auth.profile.age >= 18) && <details className="rounded-2xl border border-border bg-card p-4">
        <summary className="cursor-pointer text-sm font-semibold">Already comfortable? View all plans</summary>
        <div className="mt-3 space-y-2">{workoutTemplates.filter(plan => plan.mode === workoutMode && plan.level !== "Beginner").map(plan => <button key={plan.id} onClick={() => startTemplate(plan)} className="flex w-full items-center gap-3 rounded-xl bg-secondary/50 p-3 text-left"><span className="flex-1"><span className="block text-xs font-medium">{plan.name}</span><span className="mt-1 block text-[10px] text-muted-foreground">{plan.focus} · {plan.level}</span></span><Play size={14} className="text-primary" /></button>)}</div>
      </details>}

      {visibleWorkouts.length > 0 && <details className="rounded-2xl border border-border bg-card p-4">
        <summary className="cursor-pointer text-sm font-semibold">My saved workouts ({visibleWorkouts.length})</summary>
        <div className="mt-3 space-y-2">{visibleWorkouts.map(workout => <div key={workout.id} className="flex items-center gap-2 rounded-xl bg-secondary/50 p-3"><span className="min-w-0 flex-1"><span className="block text-xs font-medium">{workout.name}</span><span className="mt-1 block text-[10px] text-muted-foreground">{workout.exercises.length} exercises · {workout.type}</span></span><button onClick={() => editWorkout(workout)} aria-label={`Edit ${workout.name}`} className="grid h-9 w-9 place-items-center rounded-lg bg-background text-foreground"><Edit3 size={14} /></button><button onClick={() => startWorkout(workout)} aria-label={`Start ${workout.name}`} className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><Play size={14} /></button><button onClick={() => deleteWorkout(workout.id)} aria-label={`Delete ${workout.name}`} className="grid h-9 w-9 place-items-center rounded-lg bg-secondary text-muted-foreground"><X size={14} /></button></div>)}</div>
      </details>}

      <button onClick={() => setScreen("trainer")} className="flex w-full items-center gap-3 rounded-2xl border border-accent/20 bg-accent/5 p-4 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/10 text-accent"><Dumbbell size={18} /></span><span className="flex-1"><span className="block text-sm font-semibold">Exercise guide</span><span className="mt-1 block text-xs text-muted-foreground">See how movements work and which muscles they train.</span></span><ArrowRight size={16} className="text-muted-foreground" /></button>

      <button onClick={() => { setEditingWorkoutId(null); setExerciseNumberDrafts({}); setWorkoutFormError(""); setCustomExerciseInput(""); setNewName(""); setNewType("Strength"); setNewDifficulty(2); setWorkoutDayType("full_body"); setNewExercises([{ name: "", sets: 3, reps: 10, rest: 60, completed: 0 }]); setScreen("create"); }} className="w-full rounded-xl border border-dashed border-border px-4 py-3 text-xs font-medium text-muted-foreground transition hover:border-primary/40 hover:text-foreground">+ Build my own workout</button>

      {auth.profile && auth.profile.age < 18 && <p className="text-[10px] leading-relaxed text-muted-foreground">If you’re under 18, ask a trusted adult or qualified gym coach to supervise unfamiliar exercises.</p>}
      <p className="text-[9px] leading-relaxed text-muted-foreground">For healthy adults, ACSM’s 2026 guidance emphasizes consistency and simple plans over complicated routines. <a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noreferrer" className="underline underline-offset-2">Read the guidance</a>.</p>

      {showUpdateStats && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="presentation">
        <section role="dialog" aria-modal="true" aria-labelledby="measurement-dialog-title" className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div><h2 id="measurement-dialog-title" className="text-base font-semibold">Log body measurements</h2><p className="mt-1 text-xs text-muted-foreground">Use the same units each time. Entries replace earlier measurements from today.</p></div>
            <button type="button" aria-label="Close measurement form" onClick={() => setShowUpdateStats(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-muted-foreground">Height · cm<input autoFocus value={newHeight} onChange={event => { setNewHeight(event.target.value); setStatsInputError(""); }} type="number" min="120" max="230" step="0.1" inputMode="decimal" className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground" /></label>
            <label className="text-xs text-muted-foreground">Weight · kg<input value={newWeight} onChange={event => { setNewWeight(event.target.value); setStatsInputError(""); }} type="number" min="30" max="350" step="0.1" inputMode="decimal" className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground" /></label>
          </div>
          {statsInputError && <p role="alert" className="rounded-lg bg-destructive/10 p-2.5 text-xs text-destructive">{statsInputError}</p>}
          <p className="text-[10px] leading-relaxed text-muted-foreground">A new dated entry lets your coach compare measurements over time. It will not infer missing data, diagnose health conditions, or use BMI as a workout target.</p>
          <div className="flex gap-2"><button type="button" onClick={() => setShowUpdateStats(false)} className="min-h-11 flex-1 rounded-xl border border-border text-sm font-medium">Cancel</button><button type="button" onClick={saveUpdatedStats} className="min-h-11 flex-1 rounded-xl bg-foreground text-sm font-semibold text-background">Save measurements</button></div>
        </section>
      </div>}
    </main>
  );
};

// Collapsible section component
const CollapsibleSection = ({ title, icon, expanded, onToggle, children }: {
  title: string; icon: React.ReactNode; expanded: boolean; onToggle: () => void; children: React.ReactNode;
}) => (
  <div className="space-y-3">
    <button onClick={onToggle} className="w-full flex items-center justify-between">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      {expanded ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
    </button>
    {expanded && children}
  </div>
);

export default Gym;
