import { ArrowLeft, MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { personaList } from "@/lib/aiPersonas";
import { chatDB } from "@/lib/localDatabase";
import { useEffect, useState } from "react";
import { usageAnalytics } from "@/lib/usageAnalytics";

function relativeTime(ts: string | number): string {
  const d = typeof ts === "string" ? new Date(ts).getTime() : ts;
  if (!d) return "";
  const diff = Date.now() - d;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d`;
  return new Date(d).toLocaleDateString();
}

const ChatList = () => {
  const navigate = useNavigate();
  const [, force] = useState(0);

  useEffect(() => {
    usageAnalytics.track("chats", "open_list");
    force((n) => n + 1);
  }, []);

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate("/")} className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 transition-all">
          <ArrowLeft size={18} className="text-foreground" />
        </button>
        <div>
          <h1 className="text-base font-semibold flex items-center gap-2">
            <MessageSquare size={16} className="text-primary" /> Offline Coaches
          </h1>
          <p className="text-[10px] text-muted-foreground">Pick a coach. Each one specializes differently.</p>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-2">
        {personaList.map((p) => {
          const Icon = p.icon;
          const last = chatDB.getLastMessage(p.id);
          const lastOpened = chatDB.getLastOpened(p.id);
          const lastTs = last ? new Date(last.timestamp).getTime() : 0;
          const unread = !!last && last.role === "assistant" && lastTs > lastOpened;
          const preview = last
            ? last.content.replace(/\*\*/g, "").replace(/\n/g, " ").slice(0, 60) + (last.content.length > 60 ? "…" : "")
            : `Tap to start chatting with ${p.name}`;

          return (
            <button
              key={p.id}
              onClick={() => navigate(`/chat/${p.id}`)}
              className="w-full bg-card hover:bg-card/80 border border-border rounded-xl p-3 flex items-center gap-3 text-left transition-all card-shadow"
            >
              <div className={`w-12 h-12 rounded-full ${p.accentBg} flex items-center justify-center flex-shrink-0`}>
                <Icon size={22} className={p.accentText} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground truncate">{p.name}</h3>
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">{last ? relativeTime(last.timestamp) : ""}</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <p className="text-xs text-muted-foreground truncate">{preview}</p>
                  {unread && <span className={`w-2 h-2 rounded-full ${p.accentBg.replace("/20", "")} flex-shrink-0`} />}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="px-4 mt-6">
        <div className="bg-secondary/40 border border-border rounded-xl p-4 text-xs text-muted-foreground leading-relaxed">
          💡 Coaching works offline by default. The built-in coach handles saved totals and safety rules; optionally enable Qwen in Settings for open-ended on-device replies. Chat context stays on this device and is grounded in your saved profile, training, fuel, wearable, and goal data when available.
        </div>
      </div>
    </div>
  );
};

export default ChatList;
