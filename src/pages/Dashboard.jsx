import { Apple, ArrowRight, CalendarDays, Dumbbell, MessageCircle, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { getLocalDateKey, normalizeFoodEntries } from "@/lib/foodDatabase";
import { getWorkoutHistory } from "@/lib/workoutUtils";
import LevelUpAnimation from "@/components/LevelUpAnimation";
import XPNotification from "@/components/XPNotification";
import ActivityStatsCard from "@/components/ActivityStatsCard";
import HomeBodyMeasurements from "@/components/HomeBodyMeasurements";
import { getSupplementTotals } from "@/lib/localDatabase";
import { getCalorieGoalBlockReason, getDailyCalorieGoal, getProteinGoal } from "@/lib/calorieGoals";
const Dashboard = () => {
    const { profile } = useAuth();
    const navigate = useNavigate();
    const today = getLocalDateKey();
    const weekStart = useMemo(() => {
        const date = new Date(`${today}T00:00:00`);
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - 6);
        return date;
    }, [today]);
    const workoutHistory = getWorkoutHistory().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const workoutsThisWeek = workoutHistory.filter(log => new Date(log.date) >= weekStart).length;
    const todayMeals = (() => {
        try {
            return normalizeFoodEntries(JSON.parse(localStorage.getItem("nutrition_foods") || "[]"), today)
                .filter(food => food.date === today && food.checked);
        }
        catch {
            return [];
        }
    })();
    const foodMacros = todayMeals.reduce((sum, food) => ({ calories: sum.calories + (food.calories || 0), protein: sum.protein + food.protein, carbs: sum.carbs + food.carbs }), { calories: 0, protein: 0, carbs: 0 });
    const supplementTotals = profile?.age && profile.age >= 18 ? getSupplementTotals(today) : { proteinGrams: 0, creatineGrams: 0 };
    const proteinLogged = foodMacros.protein + supplementTotals.proteinGrams;
    const proteinTarget = getProteinGoal(profile);
    const calorieGoal = getDailyCalorieGoal(profile);
    const hasNutritionTargetBlock = Boolean(getCalorieGoalBlockReason(profile));
    const carbTarget = !hasNutritionTargetBlock && profile?.carbsGoal && profile.carbsGoal >= 50 && profile.carbsGoal <= 700 ? profile.carbsGoal : !hasNutritionTargetBlock && calorieGoal && proteinTarget ? Math.max(50, Math.round((calorieGoal.targetCalories - proteinTarget * 4 - calorieGoal.targetCalories * 0.3) / 4)) : null;
    const firstName = profile?.name?.trim().split(/\s+/)[0]?.replace(/[.,!?]+$/, "") || "there";
    const lastWorkout = workoutHistory[0];
    const lastWorkoutLabel = lastWorkout
        ? new Date(lastWorkout.date).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })
        : "Your first session is next";
    return (<main className="mx-auto max-w-3xl space-y-5 px-4 pb-28 pt-6">
      <LevelUpAnimation />
      <XPNotification />

      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary"><Sparkles size={12}/> Your gym companion</p>
          <h1 className="mt-2 text-2xl font-bold">Hey {firstName}.</h1>
          <p className="mt-1 text-sm text-muted-foreground">Let’s make your next gym visit feel simple.</p>
        </div>
        <button onClick={() => navigate("/profile")} className="rounded-full border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground">Profile</button>
      </header>

      <section className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 via-card to-card p-5 card-shadow">
        <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-primary/10 blur-3xl"/>
        <div className="relative">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Your next step</p>
          <h2 className="mt-2 max-w-sm text-xl font-bold">Start with a beginner full-body workout</h2>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground">A short, guided plan. No fitness experience or complicated split needed. Choose a comfortable weight and learn as you go.</p>
          <button onClick={() => navigate("/gym")} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
            <Dumbbell size={17}/> See today’s workout <ArrowRight size={15}/>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3" aria-label="Training snapshot">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground"><CalendarDays size={15}/><span className="text-[10px]">Sessions · last 7 days</span></div>
          <p className="mt-2 text-2xl font-bold">{workoutsThisWeek}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">No streaks or missed-day penalties</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground"><Dumbbell size={15}/><span className="text-[10px]">Last workout</span></div>
          <p className="mt-2 text-sm font-semibold">{lastWorkoutLabel}</p>
          {lastWorkout && <p className="mt-1 truncate text-[10px] text-muted-foreground">{lastWorkout.workoutName}</p>}
        </div>
      </section>

      <ActivityStatsCard profile={profile}/>

      <HomeBodyMeasurements />

      <section aria-label="Today's nutrition and supplements" className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Fuel today</p><h2 className="mt-1 text-sm font-semibold">Protein, carbs & creatine</h2></div><button onClick={() => navigate("/nutrition")} className="text-[10px] font-semibold text-primary">Open Fuel →</button></div>
        <div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-secondary/40 p-3"><div className="flex justify-between text-[10px]"><span>Protein</span><span className="font-semibold">{Math.round(proteinLogged)}{proteinTarget ? ` / ${proteinTarget}` : ""} g{!proteinTarget ? " logged" : ""}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-foreground" style={{ width: proteinTarget ? `${Math.min(100, proteinLogged / proteinTarget * 100)}%` : "0%" }}/></div><p className="mt-1 text-[9px] text-muted-foreground">{proteinTarget ? "Food + protein label grams" : "Logged only · no personal target"}</p></div><div className="rounded-xl bg-secondary/40 p-3"><div className="flex justify-between text-[10px]"><span>Carbs</span><span className="font-semibold">{Math.round(foodMacros.carbs)}{carbTarget ? ` / ${carbTarget}` : ""} g{!carbTarget ? " logged" : ""}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-foreground/70" style={{ width: carbTarget ? `${Math.min(100, foodMacros.carbs / carbTarget * 100)}%` : "0%" }}/></div><p className="mt-1 text-[9px] text-muted-foreground">From food log{carbTarget ? " · broad guide" : " · no target"}</p></div></div>
        <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-[10px]"><span className="text-muted-foreground">Creatine · logged amount</span><span className="font-semibold">{supplementTotals.creatineGrams} g</span></div>
        <p className="text-[9px] text-muted-foreground">Optional tracking estimates. Creatine is not protein. Food details and label amounts are recorded in Fuel.</p>
      </section>

      <button onClick={() => navigate("/nutrition")} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left transition hover:border-primary/40">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Apple size={20}/></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Fuel your training</span><span className="mt-1 block text-xs text-muted-foreground">{todayMeals.length ? `${new Set(todayMeals.map(food => food.meal)).size} meal times logged today` : "Simple meal ideas and a food log that fits your diet"}</span></span>
        <ArrowRight size={17} className="shrink-0 text-muted-foreground"/>
      </button>

      <section className="rounded-2xl border border-border bg-secondary/35 p-4">
        <p className="text-sm font-semibold">New to the gym?</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Ask staff to show you how to adjust a machine. Start lighter than you think, move with control, and stop if something hurts sharply.</p>
      </section>

      <button onClick={() => navigate("/chat/quick-buddy")} className="flex w-full items-center gap-3 rounded-2xl border border-accent/20 bg-accent/5 p-4 text-left transition hover:border-accent/40">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><MessageCircle size={19}/></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Ask your personal trainer</span><span className="mt-1 block text-xs text-muted-foreground">Get help with a workout, exercise, or what to eat around training.</span></span>
        <ArrowRight size={17} className="shrink-0 text-muted-foreground"/>
      </button>
    </main>);
};
export default Dashboard;
