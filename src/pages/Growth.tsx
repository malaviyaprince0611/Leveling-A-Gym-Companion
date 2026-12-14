import { useState } from "react";
import { ArrowRight, Check, CirclePlus, Flame, Sparkles, Target, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useXP } from "@/contexts/XPContext";
import { getQuestPeriod, growthDB } from "@/lib/localDatabase";
import { getAgeBand, type GrowthDomain, type GrowthGoal } from "@/lib/growthTypes";
import { goalTemplates, growthDomains, questTemplates } from "@/lib/growthTemplates";

const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const Growth = () => {
  const auth = useAuth();
  const xp = useXP();
  const navigate = useNavigate();
  const ageBand = getAgeBand(auth.profile?.age || 18);
  const [domain, setDomain] = useState<GrowthDomain>("fitness");
  const [saved, setSaved] = useState(() => growthDB.getState());
  const [customGoal, setCustomGoal] = useState("");
  const [questCadence, setQuestCadence] = useState<"daily" | "weekly">("daily");
  const [goalError, setGoalError] = useState("");
  const domainInfo = growthDomains.find(item => item.id === domain)!;
  const activeGoals = saved.goals.filter(goal => !goal.completedAt);
  const completedToday = saved.completions.filter(item => item.period === getQuestPeriod("daily")).length;

  const completeQuest = (id: string) => {
    const quest = questTemplates.find(item => item.id === id);
    if (!quest || !growthDB.completeQuest(quest)) return;
    xp.addXP(quest.xp, `growth_quest_${quest.domain}`);
    setSaved(growthDB.getState());
  };

  const addGoal = (title: string, description: string, cadence: "daily" | "weekly") => {
    const goal: GrowthGoal = { id: newId(), title, description, domain, cadence, createdAt: new Date().toISOString(), ageBand };
    growthDB.addGoal(goal);
    setCustomGoal("");
    setGoalError("");
    setSaved(growthDB.getState());
  };

  const completeGoal = (id: string) => {
    growthDB.completeGoal(id);
    xp.addXP(30, "growth_goal_complete");
    setSaved(growthDB.getState());
  };

  return (
    <main className="px-4 pt-6 pb-28 space-y-5 max-w-3xl mx-auto">
      <header className="space-y-1">
        <p className="text-[10px] uppercase tracking-[0.22em] text-primary font-semibold flex items-center gap-2"><Sparkles size={12} /> System · Quest board</p>
        <h1 className="text-2xl font-bold">Choose your next level</h1>
        <p className="text-sm text-muted-foreground">Small, repeatable quests build a life you are proud of. Rest days count too.</p>
      </header>

      <section className="relative overflow-hidden rounded-2xl border border-primary/25 bg-card p-5 card-shadow">
        <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Current rank</p>
            <p className="mt-1 text-xl font-bold">{ageBand === "child" ? "Rookie Explorer" : ageBand === "teen" ? "Rising Hunter" : "Awakening"}</p>
            <p className="mt-1 text-xs text-muted-foreground">Level {xp.level} · {xp.totalXP.toLocaleString()} total XP</p>
          </div>
          <div className="grid h-16 w-16 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary"><Zap size={30} /></div>
        </div>
        <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-secondary" aria-label={`${Math.round(xp.xpProgress * 100)} percent to next level`}>
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(xp.xpProgress * 100, 100)}%` }} />
        </div>
        <div className="relative mt-2 flex justify-between text-[10px] text-muted-foreground"><span>{xp.currentXP} / {xp.requiredXP} XP</span><span>{xp.xpToNextLevel} XP to next level</span></div>
        <p className="relative mt-3 rounded-lg bg-secondary/60 px-3 py-2 text-[10px] text-muted-foreground">Next milestone: reach level {xp.level + 1} to advance your rank.</p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card p-4"><div className="flex items-center gap-2 text-primary"><Target size={16} /><span className="text-xs font-semibold">Active goals</span></div><p className="mt-2 text-2xl font-bold">{activeGoals.length}</p><p className="text-[10px] text-muted-foreground">Across your life domains</p></div>
        <div className="rounded-xl border border-border bg-card p-4"><div className="flex items-center gap-2 text-xp"><Flame size={16} /><span className="text-xs font-semibold">Quests cleared</span></div><p className="mt-2 text-2xl font-bold">{completedToday}</p><p className="text-[10px] text-muted-foreground">Today · no penalty for a rest day</p></div>
      </div>

      <section className="space-y-3">
        <div><h2 className="text-base font-semibold">Choose a domain</h2><p className="text-xs text-muted-foreground mt-1">Pick one area to focus on now. You can switch anytime.</p></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {growthDomains.map(item => (
            <button key={item.id} onClick={() => setDomain(item.id)} aria-pressed={domain === item.id}
              className={`min-h-24 rounded-xl border p-3 text-left transition-all ${domain === item.id ? "border-primary bg-primary/10 ring-1 ring-primary/60" : "border-border bg-card hover:border-primary/40"}`}>
              <span className="text-xl" aria-hidden="true">{item.icon}</span><span className={`block mt-2 text-xs font-semibold ${domain === item.id ? "text-primary" : ""}`}>{item.label}</span><span className="block mt-1 text-[10px] leading-relaxed text-muted-foreground">{item.description}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 space-y-4">
        <div className="flex items-end justify-between gap-2"><div><p className="text-[10px] uppercase tracking-wider text-primary font-semibold">{domainInfo.icon} {domainInfo.label}</p><h2 className="text-base font-semibold mt-1">Available quests</h2><p className="text-xs text-muted-foreground mt-1">Rewards celebrate effort. You never lose XP for skipping a quest.</p></div><div className="flex rounded-lg bg-secondary p-1"><button onClick={() => setQuestCadence("daily")} className={`rounded px-2 py-1 text-[10px] ${questCadence === "daily" ? "bg-card text-foreground" : "text-muted-foreground"}`}>Daily</button><button onClick={() => setQuestCadence("weekly")} className={`rounded px-2 py-1 text-[10px] ${questCadence === "weekly" ? "bg-card text-foreground" : "text-muted-foreground"}`}>Weekly</button></div></div>
        <div className="space-y-2">
          {questTemplates.filter(quest => quest.domain === domain && quest.cadence === questCadence && quest.ageBands.includes(ageBand)).map(quest => {
            const done = growthDB.isQuestComplete(quest);
            return <article key={quest.id} className="flex items-center gap-3 rounded-xl bg-secondary/50 p-3">
              <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{quest.title}</p><p className="text-[10px] text-muted-foreground mt-1">{quest.cadence === "daily" ? "Daily" : "Weekly"} · {quest.xp} XP</p></div>
              <button onClick={() => completeQuest(quest.id)} disabled={done} aria-label={done ? `${quest.title} completed` : `Complete ${quest.title}`}
                className={`min-h-10 min-w-10 rounded-lg grid place-items-center text-xs font-semibold ${done ? "bg-primary/15 text-primary" : "bg-primary text-primary-foreground hover:opacity-90"}`}>{done ? <Check size={17} /> : "Clear"}</button>
            </article>;
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 space-y-4">
        <div><h2 className="text-base font-semibold">Set a goal</h2><p className="text-xs text-muted-foreground mt-1">Pick a starter or write your own. Make it small enough to begin.</p></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {goalTemplates.filter(goal => goal.domain === domain).map(goal => <button key={goal.id} onClick={() => addGoal(goal.title, goal.description, goal.cadence)} className="rounded-xl border border-border bg-secondary/40 p-3 text-left hover:border-primary/50"><p className="text-xs font-semibold">{goal.title}</p><p className="mt-1 text-[10px] text-muted-foreground">{goal.description}</p></button>)}
        </div>
        <form className="flex gap-2" onSubmit={event => { event.preventDefault(); if (customGoal.trim()) addGoal(customGoal.trim(), `A personal ${domainInfo.label.toLowerCase()} goal`, "weekly"); else setGoalError("Enter a goal first."); }}>
          <input value={customGoal} onChange={event => { setCustomGoal(event.target.value); setGoalError(""); }} maxLength={80} aria-label="Custom goal" placeholder="Add a goal of your own" className="min-w-0 flex-1 rounded-xl bg-secondary px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary" />
          <button className="grid min-h-10 min-w-10 place-items-center rounded-xl bg-primary text-primary-foreground" aria-label="Add custom goal"><CirclePlus size={18} /></button>
        </form>
        {goalError && <p role="alert" className="text-xs text-destructive">{goalError}</p>}
        {activeGoals.filter(goal => goal.domain === domain).length > 0 && <div className="space-y-2"><p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Your active goals</p>{activeGoals.filter(goal => goal.domain === domain).map(goal => <div key={goal.id} className="flex items-center gap-3 rounded-xl border border-border p-3"><div className="min-w-0 flex-1"><p className="text-xs font-semibold">{goal.title}</p><p className="text-[10px] text-muted-foreground mt-1">{goal.description}</p></div><button onClick={() => completeGoal(goal.id)} className="flex items-center gap-1 rounded-lg bg-primary/15 px-3 py-2 text-[10px] font-semibold text-primary">Done <ArrowRight size={12} /></button></div>)}</div>}
      </section>

      <div className="rounded-xl bg-accent/10 border border-accent/20 p-4 text-xs leading-relaxed text-muted-foreground"><strong className="text-foreground">Offline by default.</strong> Your goals and quest history stay on this device. The coaches are educational guides, not medical, financial, or mental-health professionals. For anything serious, involve a trusted adult or qualified professional.</div>
      <div className="flex gap-2"><button onClick={() => navigate("/chats")} className="flex-1 rounded-xl border border-border bg-card py-3 text-xs font-semibold">Meet your coaches</button><button onClick={() => navigate("/habits")} className="flex-1 rounded-xl border border-border bg-card py-3 text-xs font-semibold">Open habit tracker</button></div>
    </main>
  );
};

export default Growth;
