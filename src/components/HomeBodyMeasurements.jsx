import { useEffect, useState } from "react";
import { Ruler, Weight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { bodyStatsHistoryDB } from "@/lib/localDatabase";
import { getLocalDateKey } from "@/lib/foodDatabase";
export default function HomeBodyMeasurements() {
    const { profile, updateProfile } = useAuth();
    const [editing, setEditing] = useState(false);
    const [weight, setWeight] = useState(String(profile?.weight || ""));
    const [height, setHeight] = useState(String(profile?.height || ""));
    const [error, setError] = useState("");
    useEffect(() => {
        if (profile?.weight && profile.height && bodyStatsHistoryDB.getAll().length === 0)
            bodyStatsHistoryDB.add({ date: getLocalDateKey(), weight: profile.weight, height: profile.height });
    }, [profile?.weight, profile?.height]);
    const w = Number(profile?.weight || 0), h = Number(profile?.height || 0);
    const latest = bodyStatsHistoryDB.getAll().at(-1);
    const save = () => {
        const nextWeight = Number(weight), nextHeight = Number(height);
        if (!Number.isFinite(nextWeight) || nextWeight < 30 || nextWeight > 350 || !Number.isFinite(nextHeight) || nextHeight < 120 || nextHeight > 230) {
            setError("Enter weight from 30–350 kg and height from 120–230 cm.");
            return;
        }
        bodyStatsHistoryDB.add({ date: getLocalDateKey(), weight: nextWeight, height: nextHeight });
        updateProfile({ weight: nextWeight, height: nextHeight });
        setEditing(false);
        setError("");
    };
    if (profile && profile.age < 18)
        return null;
    return <section aria-label="Body measurements and progress" className="space-y-3 rounded-2xl border border-border bg-card p-4">
    <div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Body measurements</h2><p className="mt-1 text-[10px] text-muted-foreground">Optional · saved on this device</p></div><button type="button" onClick={() => { setWeight(String(w || "")); setHeight(String(h || "")); setEditing(value => !value); }} className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold">{editing ? "Close" : w && h ? "Log update" : "Add stats"}</button></div>
    <div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-secondary/45 p-3"><p className="flex items-center gap-1 text-[9px] text-muted-foreground"><Ruler size={11}/> Height</p><p className="mt-1 text-lg font-semibold">{h >= 120 && h <= 230 ? `${h} cm` : "Not set"}</p></div><div className="rounded-xl bg-secondary/45 p-3"><p className="flex items-center gap-1 text-[9px] text-muted-foreground"><Weight size={11}/> Current weight</p><p className="mt-1 text-lg font-semibold">{w >= 30 && w <= 350 ? `${w} kg` : "Not set"}</p></div></div>
    <p className="text-[10px] text-muted-foreground">{latest ? `Last logged ${latest.date}` : "Log updates on different days to see your trend."}</p>
    {editing && <div className="grid grid-cols-2 gap-2"><label className="text-[10px] text-muted-foreground">Weight (kg)<input type="number" min="30" max="350" step="0.1" value={weight} onChange={e => setWeight(e.target.value)} className="mt-1 w-full rounded-lg bg-secondary px-3 py-2 text-xs text-foreground"/></label><label className="text-[10px] text-muted-foreground">Height (cm)<input type="number" min="120" max="230" step="0.1" value={height} onChange={e => setHeight(e.target.value)} className="mt-1 w-full rounded-lg bg-secondary px-3 py-2 text-xs text-foreground"/></label><button type="button" onClick={save} className="col-span-2 min-h-10 rounded-lg bg-primary text-xs font-semibold text-primary-foreground">Save measurements</button>{error && <p role="alert" className="col-span-2 text-xs text-destructive">{error}</p>}</div>}
  </section>;
}
