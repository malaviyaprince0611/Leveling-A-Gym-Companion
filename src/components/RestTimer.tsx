import { useState, useEffect, useCallback, useRef } from "react";
import { Timer, Pause, Play, RotateCcw } from "lucide-react";

interface RestTimerProps {
  defaultTime: number;
  onComplete: () => void;
  autoStart?: boolean;
}

const RestTimer = ({ defaultTime, onComplete, autoStart = true }: RestTimerProps) => {
  const [timeLeft, setTimeLeft] = useState(defaultTime);
  const [isRunning, setIsRunning] = useState(autoStart);
  const [selectedTime, setSelectedTime] = useState(defaultTime);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const playBeep = useCallback(() => {
    try {
      if (!audioRef.current) audioRef.current = new AudioContext();
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.value = 0.3;
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {
      // Audio is optional; keep the timer usable when browser audio is unavailable.
    }
  }, []);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setIsRunning(false);
            playBeep();
            onComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, timeLeft, onComplete, playBeep]);

  const reset = (time: number) => {
    setSelectedTime(time);
    setTimeLeft(time);
    setIsRunning(true);
  };

  const progress = selectedTime > 0 ? ((selectedTime - timeLeft) / selectedTime) * 100 : 0;
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  return (
    <div className="bg-secondary/50 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Timer size={14} className="text-energy" />
          <span className="text-xs font-semibold">Rest Timer</span>
        </div>
        <span className="text-2xl font-bold tabular-nums text-foreground">
          {mins}:{secs.toString().padStart(2, "0")}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
        <div
          className="h-full rounded-full bg-energy transition-all duration-1000 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {[30, 60, 90].map(t => (
            <button
              key={t}
              onClick={() => reset(t)}
              className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${
                selectedTime === t && isRunning
                  ? "bg-energy text-primary-foreground"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              {t}s
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className="p-1.5 rounded-lg bg-secondary text-foreground"
          >
            {isRunning ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            onClick={() => reset(selectedTime)}
            className="p-1.5 rounded-lg bg-secondary text-muted-foreground"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestTimer;
