import { useEffect, useState } from "react";
import { Activity, Footprints, Moon, RefreshCw, Watch, X } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { Health } from "@capgo/capacitor-health";
import { getTodayActivity, connectHealthData, localDateKey } from "@/lib/activityHealth";
import { wearableDB, wearableConnectionDB } from "@/lib/localDatabase";
import { getWorkoutHistory } from "@/lib/workoutUtils";
import { getEstimatedWorkoutCalories } from "@/lib/activityHealth";
export default function ActivityStatsCard({ profile }) {
    const [stats, setStats] = useState(() => getTodayActivity());
    const [connected, setConnected] = useState(() => wearableConnectionDB.get());
    const [available, setAvailable] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [steps, setSteps] = useState("");
    const [minutes, setMinutes] = useState("");
    const [sleep, setSleep] = useState("");
    const [calories, setCalories] = useState("");
    const isNative = Capacitor.isNativePlatform();
    useEffect(() => {
        if (isNative)
            void Health.isAvailable().then(result => setAvailable(result.available)).catch(() => setAvailable(false));
    }, [isNative]);
    const sync = async () => {
        setBusy(true);
        setError("");
        try {
            setStats(await connectHealthData());
            setConnected(wearableConnectionDB.get());
        }
        catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not read activity from your device.");
        }
        finally {
            setBusy(false);
        }
    };
    const saveManual = () => {
        const numeric = [steps, minutes, sleep, calories].filter(value => value !== "").map(Number);
        if (numeric.some(value => !Number.isFinite(value) || value < 0) || (steps !== "" && Number(steps) > 200000) || (minutes !== "" && Number(minutes) > 1440) || (sleep !== "" && Number(sleep) > 24) || (calories !== "" && Number(calories) > 10000)) {
            setError("Enter valid daily totals; sleep must be 0–24 hours and active calories up to 10,000 kcal.");
            return;
        }
        const entry = { ...stats, date: localDateKey(), source: "manual", updatedAt: new Date().toISOString(), ...(steps !== "" ? { steps: Number(steps) } : {}), ...(minutes !== "" ? { activeMinutes: Number(minutes) } : {}), ...(sleep !== "" ? { sleepHours: Number(sleep) } : {}), ...(calories !== "" ? { activeCaloriesKcal: Number(calories) } : {}) };
        wearableDB.save(entry);
        setStats(entry);
        setError("");
    };
    const todayLogs = getWorkoutHistory().filter(item => item.date.slice(0, 10) === localDateKey());
    const estimatedSessionLogs = todayLogs.filter(item => item.type !== "Cardio");
    const lastDuration = estimatedSessionLogs.reduce((sum, item) => sum + (Number(item.duration) || 0), 0);
    const estimate = !stats?.activeCaloriesKcal && lastDuration ? getEstimatedWorkoutCalories(lastDuration, profile?.weight, profile?.age) : null;
    const label = stats?.source === "healthkit" ? "Apple Health" : stats?.source === "health-connect" ? "Health Connect" : stats?.source === "manual" ? "Manual entry" : "Not connected";
    return <section className="rounded-2xl border border-border bg-card p-4" aria-label="Today's activity">
    <div className="flex items-start justify-between gap-3">
      <div><p className="flex items-center gap-2 text-sm font-semibold"><Activity size={16} className="text-primary"/>Today’s activity</p><p className="mt-1 text-[11px] text-muted-foreground">{stats?.source === "manual" ? "Manual entry · saved on this device" : `${label} · read only`}</p></div>
      {isNative && <button onClick={() => void sync()} disabled={busy || !available} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium disabled:opacity-50">{busy ? <RefreshCw size={13} className="animate-spin"/> : <Watch size={13}/>}{connected ? "Sync" : "Connect"}</button>}
    </div>
    {!isNative && <div className="mt-3 grid grid-cols-2 gap-2">
      <label className="text-[10px] text-muted-foreground">Steps<input inputMode="numeric" type="number" min="0" value={steps || (stats?.steps ?? "")} onChange={e => setSteps(e.target.value)} placeholder="e.g. 6200" className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-2 text-sm text-foreground"/></label>
      <label className="text-[10px] text-muted-foreground">Exercise min<input inputMode="numeric" type="number" min="0" max="1440" value={minutes || (stats?.activeMinutes ?? "")} onChange={e => setMinutes(e.target.value)} placeholder="e.g. 35" className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-2 text-sm text-foreground"/></label>
      <label className="text-[10px] text-muted-foreground">Active kcal<input inputMode="numeric" type="number" min="0" max="10000" value={calories || (stats?.activeCaloriesKcal ?? "")} onChange={e => setCalories(e.target.value)} placeholder="optional" className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-2 text-sm text-foreground"/></label>
      <label className="text-[10px] text-muted-foreground">Sleep hours<input inputMode="decimal" type="number" min="0" max="24" step="0.1" value={sleep || (stats?.sleepHours ?? "")} onChange={e => setSleep(e.target.value)} placeholder="e.g. 7.5" className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-2 text-sm text-foreground"/></label>
      <button onClick={saveManual} className="col-span-2 h-10 self-end rounded-lg bg-secondary px-3 text-xs font-semibold">Save activity</button>
    </div>}
    {isNative && !available && <p className="mt-3 rounded-lg bg-secondary/60 p-3 text-xs text-muted-foreground">Health data isn’t available on this device. You can still use the workout log below.</p>}
    {(stats || todayLogs.length > 0) && <div className="mt-4 grid grid-cols-2 gap-2">
      <Metric icon={<Footprints size={14}/>} label="Steps" value={stats?.steps?.toLocaleString() ?? "—"}/>
      <Metric icon={<Activity size={14}/>} label="Exercise minutes" value={stats?.activeMinutes != null ? `${stats.activeMinutes} min` : "—"}/>
      <Metric icon={<Activity size={14}/>} label="Device active calories" value={stats?.activeCaloriesKcal != null ? `${stats.activeCaloriesKcal} kcal` : "—"}/>
      <Metric icon={<Watch size={14}/>} label="Workouts · today" value={String(stats?.workoutSessions ?? todayLogs.length)}/>
      <Metric icon={<Moon size={14}/>} label="Sleep · last night" value={stats?.sleepHours != null ? `${stats.sleepHours} h` : "—"}/>
    </div>}
    {estimate && <p className="mt-3 rounded-lg border border-border bg-secondary/30 p-3 text-[10px] leading-relaxed text-muted-foreground">Estimated workout burn: about {estimate.low}–{estimate.high} kcal from your {lastDuration} min logged session. This is a broad estimate, separate from device active calories, and never changes your food target.</p>}
    <p className="mt-3 text-[9px] leading-relaxed text-muted-foreground">Device totals appear only after you grant access and sync. A compatible watch must sync its data to Apple Health or Health Connect first. Active-calorie and sleep values are device-reported estimates.</p>
    {connected && <button onClick={() => { wearableConnectionDB.clear(); setConnected(null); setStats(null); }} className="mt-3 inline-flex items-center gap-1 text-[10px] text-muted-foreground"><X size={12}/> Disconnect and clear saved activity</button>}
    {error && <p role="status" className="mt-3 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">{error}</p>}
  </section>;
}
function Metric({ icon, label, value }) { return <div className="rounded-xl bg-secondary/45 p-3"><p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">{icon}{label}</p><p className="mt-1.5 text-lg font-semibold">{value}</p></div>; }
