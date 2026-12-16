import { useEffect, useState } from "react";
import { ArrowLeft, Apple, Settings, Save, UserRound } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
const goals = ["Learn gym basics", "Build strength", "Build muscle", "Gain weight gradually (Bulk)", "Maintain weight", "Lose weight gradually"];
const diets = [
    { value: "veg", label: "Vegetarian" },
    { value: "nonveg", label: "I eat both" },
    { value: "vegan", label: "Vegan" },
];
const goalModes = ["maintain", "gain", "loss"];
const profileGoalLabel = (goal, age) => {
    const options = age !== undefined && age < 18 ? ["Learn to move safely", "Build healthy routines", "Improve general fitness"] : goals;
    if (options.includes(goal || ""))
        return goal;
    if (age !== undefined && age < 18)
        return options[0];
    if (goal === "Muscle Gain")
        return "Build muscle";
    if (goal === "Fat Loss")
        return "Lose weight gradually";
    if (goal === "Maintain")
        return "Maintain weight";
    if (goal === "Self Improvement" || goal === "Improve general fitness")
        return "Train for fitness or fun";
    if (goal === "Bulk")
        return "Gain weight gradually (Bulk)";
    if (goal === "Lose Weight")
        return "Lose weight gradually";
    return options[0];
};
const Profile = () => {
    const auth = useAuth();
    const navigate = useNavigate();
    const profile = auth.profile;
    const [goal, setGoal] = useState(profileGoalLabel(profile?.goal, profile?.age));
    const [diet, setDiet] = useState(profile?.dietType || "nonveg");
    const [goalMode, setGoalMode] = useState(() => {
        const mode = profile?.goal?.toLowerCase();
        if (/fat loss|weight loss|lose weight|cut/.test(mode))
            return "loss";
        if (/build muscle|muscle gain|gain weight|weight gain|bulk/.test(mode))
            return "gain";
        return "maintain";
    });
    const [saved, setSaved] = useState(false);
    useEffect(() => {
        setGoal(profileGoalLabel(profile?.goal, profile?.age));
        setDiet(profile?.dietType || "nonveg");
        setGoalMode(profile?.goalMode || "maintain");
    }, [profile?.goal, profile?.dietType, profile?.goalMode, profile?.age]);
    const savePreferences = () => {
        auth.updateProfile({ goal, dietType: diet, goalMode });
        setSaved(true);
    };
    return (<main className="mx-auto max-w-xl space-y-5 px-4 pb-28 pt-6">
      <button onClick={() => navigate("/")} className="flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={16}/> Home</button>
      <header>
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><UserRound size={22}/></div>
        <h1 className="mt-3 text-2xl font-bold">Your profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">{profile?.name || "Gym member"}{profile?.age ? ` · ${profile.age} years old` : ""}</p>
      </header>

      <section className="space-y-4 rounded-2xl border border-border bg-card p-4">
        <label className="block text-xs font-medium text-muted-foreground">What are you working toward?
          <select value={goal} onChange={event => { setGoal(event.target.value); setSaved(false); }} className="mt-2 w-full rounded-xl bg-secondary px-3 py-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary">
            {(profile && profile.age < 18 ? ["Learn to move safely", "Build healthy routines", "Improve general fitness"] : goals).map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <fieldset>
          <legend className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Apple size={14}/>Food preference</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {diets.map(item => <button key={item.value} type="button" aria-pressed={diet === item.value} onClick={() => { setDiet(item.value); setSaved(false); }} className={`min-h-11 rounded-xl border px-2 py-2 text-[11px] font-medium transition ${diet === item.value ? "border-primary bg-primary/10 text-primary" : "border-border bg-secondary/50 text-muted-foreground"}`}>{item.label}</button>)}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Fuel uses this preference to filter foods and meal ideas. Vegetarian and vegan choices exclude incompatible foods.</p>
        </fieldset>
        <div className="mt-3">
          <label className="block text-xs font-medium text-muted-foreground">Goal mode</label>
          <select value={goalMode} onChange={event => { setGoalMode(event.target.value); setSaved(false); }} className="mt-2 w-full rounded-xl bg-secondary px-3 py-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary">
            {goalModes.map(mode => <option key={mode} value={mode}>{mode === "gain" ? "Bulk" : mode === "loss" ? "Lose Weight" : "Maintain"}</option>)}
          </select>
        </div>
        <button onClick={savePreferences} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"><Save size={15}/>{saved ? "Preferences saved" : "Save preferences"}</button>
      </section>

      <button onClick={() => navigate("/settings")} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-muted-foreground"><Settings size={18}/></span><span className="flex-1"><span className="block text-sm font-semibold">Settings & backup</span><span className="mt-1 block text-xs text-muted-foreground">Export your data, adjust units, or reset this local demo.</span></span><ArrowLeft size={15} className="rotate-180 text-muted-foreground"/></button>

      <p className="text-[10px] leading-relaxed text-muted-foreground">This prototype stores your profile and activity on this device. There is no shared account or cloud sync.</p>
    </main>);
};
export default Profile;
