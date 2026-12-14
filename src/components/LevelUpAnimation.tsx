import { useEffect, useState } from "react";
import { useXP } from "@/contexts/XPContext";
import { Zap, Trophy } from "lucide-react";

const LevelUpAnimation = () => {
  const xp = useXP();
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [displayLevel, setDisplayLevel] = useState(0);

  useEffect(() => {
    const handler = (e: CustomEvent<{ level: number }>) => {
      setDisplayLevel(e.detail.level);
      setShowLevelUp(true);
      setTimeout(() => setShowLevelUp(false), 3000);
    };
    window.addEventListener("levelup", handler as EventListener);
    return () => window.removeEventListener("levelup", handler as EventListener);
  }, []);

  if (!showLevelUp) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-background/80 animate-fade-in" />

      {/* Particles */}
      <div className="absolute inset-0 overflow-hidden">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              backgroundColor: i % 3 === 0
                ? "hsl(145 70% 50%)"
                : i % 3 === 1
                ? "hsl(45 90% 55%)"
                : "hsl(270 60% 60%)",
              animation: `particle-float ${1.5 + Math.random() * 1.5}s ease-out forwards`,
              animationDelay: `${Math.random() * 0.5}s`,
              opacity: 0,
            }}
          />
        ))}
      </div>

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center gap-4 animate-scale-in">
        <div className="w-20 h-20 rounded-full bg-xp/20 flex items-center justify-center glow-primary"
          style={{ boxShadow: "0 0 40px hsl(45 90% 55% / 0.4), 0 0 80px hsl(45 90% 55% / 0.2)" }}>
          <Trophy size={36} className="text-xp" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-xs font-medium text-xp uppercase tracking-widest">Level Up!</p>
          <p className="text-4xl font-bold">Level {displayLevel}</p>
          <p className="text-sm text-muted-foreground">Keep pushing! 🔥</p>
        </div>
        <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-xp/15 text-xp text-xs font-medium">
          <Zap size={12} />
          <span>New challenges unlocked</span>
        </div>
      </div>

      <style>{`
        @keyframes particle-float {
          0% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-120px) scale(0); }
        }
      `}</style>
    </div>
  );
};

export default LevelUpAnimation;
