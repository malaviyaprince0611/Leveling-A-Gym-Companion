import { useState, useEffect, useMemo } from "react";
import { Brain, Zap, RefreshCw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getExercisesForGoal } from "@/lib/exerciseDatabase";
import { coachProviders } from "@/lib/offlineCoachProvider";
import { getAgeBand, type CoachRequest } from "@/lib/growthTypes";
import { getCoachPayload } from "@/lib/contextBuilder";

const AICustomizedPlan = ({ workoutMode, trainingDays, onStartPlan }: {
  workoutMode: "home" | "gym";
  trainingDays: number[];
  onStartPlan: (plan: { name: string; sets: number; reps: number; xp: number }[]) => void;
}) => {
  const auth = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [hasSent, setHasSent] = useState(false);

  const goal = auth.profile?.goal || "Maintain";
  const level = auth.profile?.activityLevel || "Beginner";
  const dietType = auth.profile?.dietType || "nonveg";
  const dayType = auth.profile?.workoutDayType || "full_body";
  const isRestDay = !trainingDays.includes(new Date().getDay());

  const profileContext = auth.profile;

  const plan = useMemo(() => {
    return getExercisesForGoal(goal, level, workoutMode, refreshKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal, level, workoutMode, refreshKey]);

  const totalXP = plan.reduce((a, p) => a + p.xp, 0);

  const aiTip = useMemo(() => {
    const tips: Record<string, string[]> = {
      "Fat loss": [
        "Focus on compound movements for max calorie burn",
        "Keep rest periods under 60s for elevated heart rate",
        "Superset upper and lower body for efficiency",
      ],
      "Muscle gain": [
        "Progressive overload is key — increase reps weekly",
        "Focus on mind-muscle connection each rep",
        "Ensure adequate protein intake post-workout",
      ],
      "Maintain": [
        "Mix strength and cardio for balanced fitness",
        "Consistency beats intensity — show up daily",
        "Focus on form over speed for longevity",
      ],
      "Self improvement": [
        "Challenge yourself with one harder exercise today",
        "Track your progress to see growth over time",
        "Build discipline through consistent training",
      ],
    };
    const goalTips = tips[goal] || tips["Maintain"];
    return goalTips[refreshKey % goalTips.length];
  }, [goal, refreshKey]);

  // Request a personalized AI coaching tip on mount (only once)
  useEffect(() => {
    if (isRestDay) {
      setAiResponse("Today is a planned rest day. Recovery is part of your schedule; an easy walk is optional, and you do not need to make up missed training.");
      return;
    }
    if (hasSent) return;
    setHasSent(true);
    const savedContext = getCoachPayload(profileContext);
    const request: CoachRequest = {
      ...savedContext,
      message: `Give me a brief, practical coaching tip for ${goal} goal, level ${level}, ${dietType} diet. Keep it under 30 words. No diagnosis or supplement prescription.`,
      conversation: [],
      domain: "fitness",
      ageBand: getAgeBand(auth.profile?.age ?? 18),
      locale: "en",
      personaId: "quick-buddy",
      workoutMode,
      profileContext,
      activityContext: `${savedContext.activityContext || "No saved activity context."} Today is a scheduled training day. User is on ${workoutMode} workout mode with goal ${goal} and day type ${dayType}`,
    };
    coachProviders.reply(request).then(answer => setAiResponse(answer)).catch(() => setAiResponse(null));
  }, [goal, level, dietType, workoutMode, refreshKey, hasSent, auth.profile?.age, dayType, profileContext, isRestDay]);

  return (
    <div className="bg-card rounded-lg p-5 card-shadow space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain size={16} className="text-accent" />
          <h2 className="text-sm font-semibold">{isRestDay ? "Today's recovery plan" : "Today's recommended plan"}</h2>
        </div>
        {!isRestDay && <button onClick={() => { setHasSent(false); setAiResponse(null); setRefreshKey(k => k + 1); }}
          className="p-1.5 rounded-lg bg-accent/15 text-accent transition-all hover:bg-accent/25">
          <RefreshCw size={14} />
        </button>}
      </div>

      <div>
        <p className="text-[10px] text-muted-foreground mb-2">Built for your selected setup and profile</p>
        <div className="flex gap-2">
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/15 text-primary">{goal}</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-xp/15 text-xp">{level}</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">{workoutMode === "home" ? "Home · bodyweight" : "Gym · equipment"}</span>
        </div>
      </div>

      {isRestDay ? (
        <div role="status" className="rounded-xl border border-border bg-secondary/45 p-4 text-xs leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">Scheduled rest day</p>
          <p className="mt-1">No workout is assigned today. Rest, or choose gentle movement if it feels good. Your next workout appears on the next selected training day.</p>
        </div>
      ) : <>
      {/* AI coaching tip (personalized) */}
      {aiResponse ? (
        <div className="flex items-start gap-2 bg-primary/5 rounded-lg p-2.5">
          <Brain size={12} className="text-accent mt-0.5 flex-shrink-0" />
          <p className="text-[10px] text-primary leading-relaxed">{aiResponse}</p>
        </div>
      ) : (
        <div className="flex items-start gap-2 bg-secondary/50 rounded-lg p-2.5">
          <Brain size={12} className="text-accent mt-0.5 flex-shrink-0" />
          <p className="text-[10px] text-muted-foreground leading-relaxed">{aiTip}</p>
        </div>
      )}

      {/* Exercise list */}
      <div className="space-y-2">
        {plan.map((ex, i) => (
          <div key={i} className="flex items-center justify-between bg-secondary/40 rounded-lg px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[10px] font-semibold">
                {i + 1}
              </div>
              <div>
                <p className="text-xs font-medium">{ex.name}</p>
                <p className="text-[10px] text-muted-foreground">{ex.sets} × {ex.reps}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-xp">
              <Zap size={10} />
              <span className="text-[10px] font-medium">+{ex.xp} XP</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-border">
        <span className="text-[10px] text-muted-foreground">Total estimated reward</span>
        <span className="text-xs font-semibold text-xp flex items-center gap-1">
          <Zap size={12} /> {totalXP} XP
        </span>
      </div>

      <button type="button" onClick={() => onStartPlan(plan)}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground glow-primary transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
        <Zap size={16} /> Start this plan
      </button>
      </>}
    </div>
  );
};

export default AICustomizedPlan;
