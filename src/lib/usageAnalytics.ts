/**
 * Lightweight in-app usage analytics. Stored in localStorage, capped at 500 events.
 * Used by the AI engine to power "tap-aware" insights on the Dashboard.
 */

export interface UsageEvent {
  id: string;
  ts: number;
  screen: string;
  action: string;
  meta?: Record<string, unknown>;
}

const KEY = "ld_usage_events_v1";
const MAX = 500;

function read(): UsageEvent[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function write(events: UsageEvent[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(events.slice(-MAX)));
  } catch {
    /* quota — ignore */
  }
}

export const usageAnalytics = {
  track(screen: string, action: string, meta?: Record<string, unknown>) {
    const events = read();
    events.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ts: Date.now(),
      screen,
      action,
      meta,
    });
    write(events);
  },
  getAll(): UsageEvent[] {
    return read();
  },
  /** Events from the last N days */
  getRecent(days: number): UsageEvent[] {
    const cutoff = Date.now() - days * 86400000;
    return read().filter((e) => e.ts >= cutoff);
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};
