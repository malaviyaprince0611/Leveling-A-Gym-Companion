import { useState, useRef } from "react";
import { Camera, Calendar, Flame, Trash2, ArrowLeft, Maximize2, X } from "lucide-react";
import { useXP } from "@/contexts/XPContext";
const MAX_PHOTO_FILE_BYTES = 8 * 1024 * 1024;
const MAX_PHOTO_PIXELS = 24_000_000;
const MAX_SAVED_PHOTO_CHARACTERS = 2_000_000;
const MAX_COMPRESSED_PHOTO_BYTES = 480 * 1024;

const compressPhoto = async (file) => {
    if (!file.type || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
        throw new Error("Choose a JPG, PNG, or WebP photo.");
    if (file.size <= 0 || file.size > MAX_PHOTO_FILE_BYTES)
        throw new Error("Choose an image smaller than 8 MB.");
    const imageUrl = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = imageUrl;
        await image.decode();
        const width = image.naturalWidth;
        const height = image.naturalHeight;
        if (!width || !height || width * height > MAX_PHOTO_PIXELS)
            throw new Error("This image is too large to process on this device.");
        const maxEdge = Math.min(1280, Math.max(width, height));
        const scale = maxEdge / Math.max(width, height);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const context = canvas.getContext("2d");
        if (!context)
            throw new Error("This browser cannot process the image.");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        let blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.78));
        if (!blob)
            throw new Error("This image could not be compressed.");
        if (blob.size > MAX_COMPRESSED_PHOTO_BYTES) {
            blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.58));
        }
        if (!blob || blob.size > MAX_COMPRESSED_PHOTO_BYTES)
            throw new Error("This image is still too large after compression. Choose another photo.");
        return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("This image could not be read."));
            reader.readAsDataURL(blob);
        });
    }
    finally {
        URL.revokeObjectURL(imageUrl);
    }
};
const TransformationTracker = () => {
    const [photos, setPhotos] = useState(() => {
        try {
            const saved = localStorage.getItem("transformation_photos");
            const parsed = saved ? JSON.parse(saved) : [];
            return Array.isArray(parsed) ? parsed.filter(photo => photo && typeof photo.id === "string" && typeof photo.dataUrl === "string" && /^data:image\/(?:jpeg|png|webp);base64,/i.test(photo.dataUrl)) : [];
        }
        catch {
            return [];
        }
    });
    const [showFull, setShowFull] = useState(false);
    const [compareMode, setCompareMode] = useState("first");
    const [fullscreenPhoto, setFullscreenPhoto] = useState(null);
    const [uploadError, setUploadError] = useState("");
    const fileRef = useRef(null);
    const xp = useXP();
    const savePhotos = (updated) => {
        try {
            localStorage.setItem("transformation_photos", JSON.stringify(updated));
            setPhotos(updated);
            return true;
        }
        catch {
            return false;
        }
    };
    const today = new Date().toDateString();
    const todayPhoto = photos.find(p => new Date(p.date).toDateString() === today);
    // Calculate streak
    const getStreak = () => {
        let streak = 0;
        const sorted = [...photos].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const checked = new Set();
        for (const p of sorted) {
            const d = new Date(p.date).toDateString();
            if (checked.has(d))
                continue;
            checked.add(d);
            const expected = new Date();
            expected.setDate(expected.getDate() - streak);
            if (expected.toDateString() === d) {
                streak++;
            }
            else
                break;
        }
        return streak;
    };
    const streak = getStreak();
    const handleUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        setUploadError("");
        try {
            const dataUrl = await compressPhoto(file);
            const currentCharacters = photos.reduce((total, photo) => total + photo.dataUrl.length, 0);
            if (currentCharacters + dataUrl.length > MAX_SAVED_PHOTO_CHARACTERS) {
                setUploadError("Local photo storage is full. Delete an older progress photo, then try again.");
                return;
            }
            const now = new Date();
            const entry = {
                id: Date.now().toString(),
                date: now.toISOString(),
                time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                dataUrl,
            };
            if (!savePhotos([...photos, entry])) {
                setUploadError("There is not enough browser storage for this photo. Delete an older photo or export a backup first.");
                return;
            }
            xp.addXP(10, "transformation_photo");
            if (streak > 0 && (streak + 1) % 7 === 0) {
                xp.addXP(50, "transformation_streak_bonus");
            }
        }
        catch (error) {
            setUploadError(error instanceof Error ? error.message : "This photo could not be processed.");
        }
        finally {
            e.target.value = "";
        }
    };
    const deletePhoto = (id) => {
        savePhotos(photos.filter(p => p.id !== id));
    };
    const getPhotoCheckInNote = () => `You have saved ${photos.length} progress ${photos.length === 1 ? "photo" : "photos"}. For a useful visual comparison, try to keep lighting, posture, distance, and time of day similar.`;
    const sortedPhotos = [...photos].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const latestPhoto = sortedPhotos[0];
    const yesterdayPhoto = sortedPhotos[1];
    const firstPhoto = sortedPhotos[sortedPhotos.length - 1];
    const comparePhoto = compareMode === "yesterday" ? yesterdayPhoto : firstPhoto;
    // Fullscreen overlay
    if (fullscreenPhoto) {
        return (<div className="fixed inset-0 z-50 bg-background/95 flex flex-col items-center justify-center p-4">
        <button onClick={() => setFullscreenPhoto(null)} className="absolute top-4 right-4 p-2 text-muted-foreground">
          <X size={24}/>
        </button>
        <img src={fullscreenPhoto} alt="Full view" className="max-w-full max-h-[85vh] rounded-xl object-contain"/>
      </div>);
    }
    // Expanded view
    if (showFull) {
        return (<div className="space-y-5">
        <div className="flex items-center justify-between">
          <button onClick={() => setShowFull(false)} className="flex items-center gap-2 text-muted-foreground text-sm">
            <ArrowLeft size={16}/> Back
          </button>
          <h2 className="text-base font-semibold">Transformation Tracker</h2>
          <div className="w-16"/>
        </div>

        {/* Upload */}
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={handleUpload}/>
        {uploadError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{uploadError}</p>}
        <button onClick={() => fileRef.current?.click()} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium glow-primary transition-all hover:opacity-90">
          <Camera size={16}/> Upload Today's Photo
        </button>

        {/* Streak */}
        {streak > 0 && (<div className="flex items-center justify-center gap-2 text-sm">
            <Flame size={16} className="text-energy"/>
            <span className="font-medium">{streak} day streak</span>
            <span className="text-[10px] text-xp font-medium">+10 XP/day</span>
          </div>)}

        {/* Today's Photo */}
        {todayPhoto && (<div className="bg-card rounded-xl p-4 card-shadow space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Today</h3>
              <span className="text-[10px] text-muted-foreground">{todayPhoto.time}</span>
            </div>
            <div className="relative rounded-lg overflow-hidden">
              <img src={todayPhoto.dataUrl} alt="Today" className="w-full aspect-[3/4] object-cover rounded-lg"/>
              <button onClick={() => setFullscreenPhoto(todayPhoto.dataUrl)} className="absolute top-2 right-2 p-1.5 rounded-lg bg-background/60 backdrop-blur-sm text-foreground">
                <Maximize2 size={14}/>
              </button>
            </div>
          </div>)}

        {/* Photo check-in guidance. The app does not analyze these images. */}
        {photos.length > 0 && (<div className="bg-card rounded-xl p-4 card-shadow space-y-2">
            <div className="flex items-center gap-2">
              <Camera size={14} className="text-accent"/>
              <h3 className="text-sm font-semibold">Photo check-in</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{getPhotoCheckInNote()}</p>
          </div>)}

        {/* Comparison */}
        {photos.length >= 2 && latestPhoto && comparePhoto && latestPhoto.id !== comparePhoto.id && (<div className="bg-card rounded-xl p-4 card-shadow space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Compare</h3>
              <div className="flex gap-1">
                <button onClick={() => setCompareMode("first")} className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${compareMode === "first" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  vs First
                </button>
                {yesterdayPhoto && yesterdayPhoto.id !== firstPhoto?.id && (<button onClick={() => setCompareMode("yesterday")} className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${compareMode === "yesterday" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                    vs Previous
                  </button>)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <img src={comparePhoto.dataUrl} alt="Before" className="w-full aspect-[3/4] object-cover rounded-lg" onClick={() => setFullscreenPhoto(comparePhoto.dataUrl)}/>
                <p className="text-[10px] text-center text-muted-foreground">
                  {compareMode === "first" ? "Day 1" : "Previous"}
                </p>
              </div>
              <div className="space-y-1">
                <img src={latestPhoto.dataUrl} alt="Now" className="w-full aspect-[3/4] object-cover rounded-lg" onClick={() => setFullscreenPhoto(latestPhoto.dataUrl)}/>
                <p className="text-[10px] text-center text-muted-foreground">Today</p>
              </div>
            </div>
          </div>)}

        {/* Timeline Gallery */}
        {sortedPhotos.length > 0 && (<div className="bg-card rounded-xl p-4 card-shadow space-y-3">
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-primary"/>
              <h3 className="text-sm font-semibold">Timeline</h3>
              <span className="text-[10px] text-muted-foreground ml-auto">{photos.length} photos</span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {sortedPhotos.map(p => (<div key={p.id} className="flex-shrink-0 w-20 space-y-1 group relative">
                  <img src={p.dataUrl} alt={p.date} className="w-20 h-28 object-cover rounded-lg cursor-pointer" onClick={() => setFullscreenPhoto(p.dataUrl)}/>
                  <p className="text-[9px] text-muted-foreground text-center">
                    {new Date(p.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </p>
                  <button onClick={() => deletePhoto(p.id)} className="absolute -top-1 -right-1 p-1 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 size={10}/>
                  </button>
                </div>))}
            </div>
          </div>)}
      </div>);
    }
    // Collapsed card on main Gym page
    return (<div className="bg-card rounded-xl p-5 card-shadow space-y-3">
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={handleUpload}/>
        {uploadError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{uploadError}</p>}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Camera size={16} className="text-primary"/>
          <h2 className="text-sm font-semibold">Transformation Tracker</h2>
        </div>
        {streak > 0 && (<div className="flex items-center gap-1 text-[10px] text-energy font-medium">
            <Flame size={12}/> {streak}🔥
          </div>)}
      </div>

      {photos.length === 0 ? (<div className="text-center py-4 space-y-3">
          <p className="text-xs text-muted-foreground">Track your transformation journey</p>
          <button onClick={() => fileRef.current?.click()} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium glow-primary">
            Start Tracking
          </button>
        </div>) : (<>
          {todayPhoto ? (<div className="flex items-center gap-3">
              <img src={todayPhoto.dataUrl} alt="Today" className="w-14 h-14 rounded-lg object-cover"/>
              <div className="flex-1">
                <p className="text-xs font-medium">Today's photo ✓</p>
                <p className="text-[10px] text-muted-foreground">{todayPhoto.time} · +10 XP earned</p>
              </div>
            </div>) : (<button onClick={() => fileRef.current?.click()} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary/15 text-primary text-xs font-medium">
              <Camera size={14}/> Upload Today's Photo
            </button>)}
          {photos.length > 0 && (<p className="text-[10px] text-muted-foreground">{getPhotoCheckInNote()}</p>)}
        </>)}

      <button onClick={() => setShowFull(true)} className="w-full text-center text-[10px] text-primary font-medium py-1">
        {photos.length > 0 ? "View Full Timeline →" : ""}
      </button>
    </div>);
};
export default TransformationTracker;
