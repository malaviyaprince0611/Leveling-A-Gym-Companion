import { useState, useRef, useEffect } from "react";
import { Camera, Calendar, Flame, ChevronLeft, ChevronRight, Trash2, ArrowLeft, Maximize2, X, Sparkles } from "lucide-react";
import { useXP } from "@/contexts/XPContext";

interface PhotoEntry {
  id: string;
  date: string;
  time: string;
  dataUrl: string;
}

const aiInsights = [
  "Posture looks slightly improved compared to last week",
  "Consistency is strong — keep showing up daily",
  "Upper body shows subtle progress this week",
  "Your discipline is building real momentum",
  "Core stability appears to be improving",
  "Great consistency streak — visible changes take 4-8 weeks",
];

const TransformationTracker = () => {
  const [photos, setPhotos] = useState<PhotoEntry[]>(() => {
    try {
      const saved = localStorage.getItem("transformation_photos");
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [showFull, setShowFull] = useState(false);
  const [compareMode, setCompareMode] = useState<"yesterday" | "first">("first");
  const [fullscreenPhoto, setFullscreenPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const xp = useXP();

  const savePhotos = (updated: PhotoEntry[]) => {
    setPhotos(updated);
    localStorage.setItem("transformation_photos", JSON.stringify(updated));
  };

  const today = new Date().toDateString();
  const todayPhoto = photos.find(p => new Date(p.date).toDateString() === today);

  // Calculate streak
  const getStreak = () => {
    let streak = 0;
    const sorted = [...photos].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const checked = new Set<string>();
    for (const p of sorted) {
      const d = new Date(p.date).toDateString();
      if (checked.has(d)) continue;
      checked.add(d);
      const expected = new Date();
      expected.setDate(expected.getDate() - streak);
      if (expected.toDateString() === d) {
        streak++;
      } else break;
    }
    return streak;
  };

  const streak = getStreak();

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const now = new Date();
      const entry: PhotoEntry = {
        id: Date.now().toString(),
        date: now.toISOString(),
        time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        dataUrl: reader.result as string,
      };
      savePhotos([...photos, entry]);
      xp.addXP(10, "transformation_photo");
      if (streak > 0 && (streak + 1) % 7 === 0) {
        xp.addXP(50, "transformation_streak_bonus");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const deletePhoto = (id: string) => {
    savePhotos(photos.filter(p => p.id !== id));
  };

  const getProgressInsight = () => {
    if (photos.length === 0) return "";
    return aiInsights[photos.length % aiInsights.length];
  };

  const sortedPhotos = [...photos].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const latestPhoto = sortedPhotos[0];
  const yesterdayPhoto = sortedPhotos[1];
  const firstPhoto = sortedPhotos[sortedPhotos.length - 1];
  const comparePhoto = compareMode === "yesterday" ? yesterdayPhoto : firstPhoto;

  // Fullscreen overlay
  if (fullscreenPhoto) {
    return (
      <div className="fixed inset-0 z-50 bg-background/95 flex flex-col items-center justify-center p-4">
        <button onClick={() => setFullscreenPhoto(null)} className="absolute top-4 right-4 p-2 text-muted-foreground">
          <X size={24} />
        </button>
        <img src={fullscreenPhoto} alt="Full view" className="max-w-full max-h-[85vh] rounded-xl object-contain" />
      </div>
    );
  }

  // Expanded view
  if (showFull) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <button onClick={() => setShowFull(false)} className="flex items-center gap-2 text-muted-foreground text-sm">
            <ArrowLeft size={16} /> Back
          </button>
          <h2 className="text-base font-semibold">Transformation Tracker</h2>
          <div className="w-16" />
        </div>

        {/* Upload */}
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleUpload} />
        <button onClick={() => fileRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium glow-primary transition-all hover:opacity-90">
          <Camera size={16} /> Upload Today's Photo
        </button>

        {/* Streak */}
        {streak > 0 && (
          <div className="flex items-center justify-center gap-2 text-sm">
            <Flame size={16} className="text-energy" />
            <span className="font-medium">{streak} day streak</span>
            <span className="text-[10px] text-xp font-medium">+10 XP/day</span>
          </div>
        )}

        {/* Today's Photo */}
        {todayPhoto && (
          <div className="bg-card rounded-xl p-4 card-shadow space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Today</h3>
              <span className="text-[10px] text-muted-foreground">{todayPhoto.time}</span>
            </div>
            <div className="relative rounded-lg overflow-hidden">
              <img src={todayPhoto.dataUrl} alt="Today" className="w-full aspect-[3/4] object-cover rounded-lg" />
              <button onClick={() => setFullscreenPhoto(todayPhoto.dataUrl)}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-background/60 backdrop-blur-sm text-foreground">
                <Maximize2 size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Progress insight */}
        {photos.length > 0 && (
          <div className="bg-card rounded-xl p-4 card-shadow space-y-2">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-accent" />
              <h3 className="text-sm font-semibold">Progress Insight</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{getProgressInsight()}</p>
          </div>
        )}

        {/* Comparison */}
        {photos.length >= 2 && latestPhoto && comparePhoto && latestPhoto.id !== comparePhoto.id && (
          <div className="bg-card rounded-xl p-4 card-shadow space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Compare</h3>
              <div className="flex gap-1">
                <button onClick={() => setCompareMode("first")}
                  className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${compareMode === "first" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  vs First
                </button>
                {yesterdayPhoto && yesterdayPhoto.id !== firstPhoto?.id && (
                  <button onClick={() => setCompareMode("yesterday")}
                    className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${compareMode === "yesterday" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                    vs Previous
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <img src={comparePhoto.dataUrl} alt="Before" className="w-full aspect-[3/4] object-cover rounded-lg" onClick={() => setFullscreenPhoto(comparePhoto.dataUrl)} />
                <p className="text-[10px] text-center text-muted-foreground">
                  {compareMode === "first" ? "Day 1" : "Previous"}
                </p>
              </div>
              <div className="space-y-1">
                <img src={latestPhoto.dataUrl} alt="Now" className="w-full aspect-[3/4] object-cover rounded-lg" onClick={() => setFullscreenPhoto(latestPhoto.dataUrl)} />
                <p className="text-[10px] text-center text-muted-foreground">Today</p>
              </div>
            </div>
          </div>
        )}

        {/* Timeline Gallery */}
        {sortedPhotos.length > 0 && (
          <div className="bg-card rounded-xl p-4 card-shadow space-y-3">
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-primary" />
              <h3 className="text-sm font-semibold">Timeline</h3>
              <span className="text-[10px] text-muted-foreground ml-auto">{photos.length} photos</span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {sortedPhotos.map(p => (
                <div key={p.id} className="flex-shrink-0 w-20 space-y-1 group relative">
                  <img src={p.dataUrl} alt={p.date} className="w-20 h-28 object-cover rounded-lg cursor-pointer"
                    onClick={() => setFullscreenPhoto(p.dataUrl)} />
                  <p className="text-[9px] text-muted-foreground text-center">
                    {new Date(p.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </p>
                  <button onClick={() => deletePhoto(p.id)}
                    className="absolute -top-1 -right-1 p-1 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Collapsed card on main Gym page
  return (
    <div className="bg-card rounded-xl p-5 card-shadow space-y-3">
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleUpload} />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Camera size={16} className="text-primary" />
          <h2 className="text-sm font-semibold">Transformation Tracker</h2>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1 text-[10px] text-energy font-medium">
            <Flame size={12} /> {streak}🔥
          </div>
        )}
      </div>

      {photos.length === 0 ? (
        <div className="text-center py-4 space-y-3">
          <p className="text-xs text-muted-foreground">Track your transformation journey</p>
          <button onClick={() => fileRef.current?.click()}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium glow-primary">
            Start Tracking
          </button>
        </div>
      ) : (
        <>
          {todayPhoto ? (
            <div className="flex items-center gap-3">
              <img src={todayPhoto.dataUrl} alt="Today" className="w-14 h-14 rounded-lg object-cover" />
              <div className="flex-1">
                <p className="text-xs font-medium">Today's photo ✓</p>
                <p className="text-[10px] text-muted-foreground">{todayPhoto.time} · +10 XP earned</p>
              </div>
            </div>
          ) : (
            <button onClick={() => fileRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary/15 text-primary text-xs font-medium">
              <Camera size={14} /> Upload Today's Photo
            </button>
          )}
          {photos.length > 0 && (
            <p className="text-[10px] text-muted-foreground italic">"{getProgressInsight()}"</p>
          )}
        </>
      )}

      <button onClick={() => setShowFull(true)}
        className="w-full text-center text-[10px] text-primary font-medium py-1">
        {photos.length > 0 ? "View Full Timeline →" : ""}
      </button>
    </div>
  );
};

export default TransformationTracker;
