import { useEffect, useState } from "react";
import { Zap, Bell, Flame, Dumbbell, Target } from "lucide-react";

interface XPEvent {
  amount: number;
  type: string;
  id: number;
}

interface AppNotif {
  type: string;
  title: string;
  message: string;
  id: number;
}

const XPNotification = () => {
  const [events, setEvents] = useState<XPEvent[]>([]);
  const [appNotifs, setAppNotifs] = useState<AppNotif[]>([]);

  useEffect(() => {
    const handler = (e: CustomEvent<{ amount: number; type: string }>) => {
      const id = Date.now() + Math.random();
      setEvents(prev => [...prev, { ...e.detail, id }]);
      setTimeout(() => {
        setEvents(prev => prev.filter(ev => ev.id !== id));
      }, 2000);
    };
    window.addEventListener("xp_change", handler as EventListener);
    return () => window.removeEventListener("xp_change", handler as EventListener);
  }, []);

  // Listen for in-app notifications
  useEffect(() => {
    const handler = (e: CustomEvent<{ type: string; title: string; message: string }>) => {
      const id = Date.now() + Math.random();
      setAppNotifs(prev => [...prev, { ...e.detail, id }]);
      setTimeout(() => {
        setAppNotifs(prev => prev.filter(n => n.id !== id));
      }, 5000);
    };
    window.addEventListener("app_notification", handler as EventListener);
    return () => window.removeEventListener("app_notification", handler as EventListener);
  }, []);

  const getNotifIcon = (type: string) => {
    if (type === "habit") return <Flame size={14} className="text-primary" />;
    if (type === "workout") return <Dumbbell size={14} className="text-energy" />;
    return <Target size={14} className="text-accent" />;
  };

  return (
    <>
      {/* XP Floating Notifications */}
      {events.length > 0 && (
        <div className="fixed top-20 right-4 z-40 space-y-2 pointer-events-none">
          {events.map(ev => (
            <div
              key={ev.id}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold animate-fade-in"
              style={{
                background: ev.amount >= 0
                  ? "hsl(145 70% 50% / 0.2)"
                  : "hsl(0 70% 55% / 0.2)",
                color: ev.amount >= 0
                  ? "hsl(145 70% 50%)"
                  : "hsl(0 70% 55%)",
                animation: "xp-float 2s ease-out forwards",
              }}
            >
              <Zap size={12} />
              <span>{ev.amount >= 0 ? "+" : ""}{ev.amount} XP</span>
            </div>
          ))}
        </div>
      )}

      {/* In-App Notification Banners */}
      {appNotifs.length > 0 && (
        <div className="fixed top-4 left-4 right-4 z-50 space-y-2 pointer-events-auto">
          {appNotifs.map(n => (
            <div key={n.id}
              className="bg-card border border-border rounded-xl p-3 card-shadow flex items-start gap-3 animate-in slide-in-from-top duration-300 cursor-pointer"
              onClick={() => setAppNotifs(prev => prev.filter(x => x.id !== n.id))}>
              <div className={`p-2 rounded-lg ${
                n.type === "habit" ? "bg-primary/15" : n.type === "workout" ? "bg-energy/15" : "bg-accent/15"
              }`}>
                {getNotifIcon(n.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">{n.title}</p>
                <p className="text-xs text-foreground mt-0.5 truncate">{n.message}</p>
              </div>
              <Bell size={10} className="text-muted-foreground mt-1 shrink-0" />
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes xp-float {
          0% { opacity: 1; transform: translateY(0); }
          70% { opacity: 1; }
          100% { opacity: 0; transform: translateY(-40px); }
        }
      `}</style>
    </>
  );
};

export default XPNotification;
