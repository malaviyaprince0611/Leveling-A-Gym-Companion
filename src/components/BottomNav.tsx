import { Apple, Dumbbell, LayoutDashboard, MessageCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const tabs = [
  { path: "/", label: "Home", icon: LayoutDashboard },
  { path: "/gym", label: "Train", icon: Dumbbell },
  { path: "/nutrition", label: "Fuel", icon: Apple },
  { path: "/chat/quick-buddy", label: "Coach", icon: MessageCircle },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-lg">
      <div className="flex items-center justify-around px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {tabs.map((tab) => {
          const active = tab.path === "/" ? location.pathname === "/" : tab.path.startsWith("/chat") ? location.pathname.startsWith("/chat") : location.pathname.startsWith(tab.path);
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center gap-1 px-2 sm:px-4 py-2 rounded-lg transition-all ${
                active
                  ? "text-primary glow-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon size={22} strokeWidth={active ? 2.5 : 2} />
              <span className="text-[11px] font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
