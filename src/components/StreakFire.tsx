import { Flame } from "lucide-react";

const StreakFire = ({ streak }: { streak: number }) => {
  // Intensity levels: 0-2 = dim, 3-6 = normal, 7-13 = hot, 14+ = blazing
  const intensity = streak < 3 ? 0 : streak < 7 ? 1 : streak < 14 ? 2 : 3;

  const colors = [
    "text-muted-foreground",
    "text-orange-400",
    "text-orange-500",
    "text-red-500",
  ];

  const glows = [
    "",
    "",
    "drop-shadow(0 0 4px hsl(30 90% 55% / 0.5))",
    "drop-shadow(0 0 8px hsl(0 70% 55% / 0.6)) drop-shadow(0 0 16px hsl(30 90% 55% / 0.3))",
  ];

  const sizes = [12, 14, 16, 18];

  return (
    <span
      className={`inline-flex items-center gap-0.5 ${intensity >= 2 ? "animate-pulse" : ""}`}
      style={{ filter: glows[intensity] }}
    >
      <Flame size={sizes[intensity]} className={colors[intensity]} />
      <span className={`text-[10px] font-medium ${colors[intensity]}`}>{streak}</span>
    </span>
  );
};

export default StreakFire;
