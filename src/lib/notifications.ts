/**
 * Local-only reminder engine. Everything is derived from data already in
 * localStorage — no server, no push service. Delivery uses the browser
 * Notification API when granted, with an in-app toast fallback.
 */
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  type Settings,
  type Subscription,
  formatMoney,
  nextRenewal,
} from "./finance-store";
import { type Asset, currentValue, monthKey } from "./networth-store";

export const NOTIFY_KEY = "pft.notifications.v1";
export const LEAD_DAY_OPTIONS = [1, 2, 3, 5, 7] as const;
export const DEFAULT_LEAD_DAYS = 3;
/** Reminders older than this are dropped from the dedupe ledger. */
const LEDGER_TTL_DAYS = 120;
const CHECK_INTERVAL_MS = 30 * 60 * 1000;

export type Reminder = {
  /** stable identity: one reminder per source per due date */
  key: string;
  title: string;
  body: string;
  /** YYYY-MM-DD */
  dueDate: string;
  daysUntil: number;
};

/** Persisted dedupe ledger: reminder key -> ISO timestamp it was delivered. */
export type NotifyLedger = { sent: Record<string, string> };

export const toDateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const daysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);

/** Subscription renewals falling inside the lead window (including today). */
export function subscriptionReminders(
  subs: Subscription[],
  now: Date,
  leadDays: number,
  currency: string,
): Reminder[] {
  const out: Reminder[] = [];
  for (const s of subs) {
    const due = nextRenewal(s, now);
    if (!due) continue;
    const daysUntil = daysBetween(now, due);
    if (daysUntil < 0 || daysUntil > leadDays) continue;
    out.push({
      key: `sub:${s.id}:${toDateKey(due)}`,
      title:
        daysUntil === 0
          ? `${s.name} renews today`
          : `${s.name} renews in ${daysUntil} day${daysUntil === 1 ? "" : "s"}`,
      body: `${formatMoney(s.price, currency)} · ${s.cycle}`,
      dueDate: toDateKey(due),
      daysUntil,
    });
  }
  return out;
}

/** Recurring net-worth contributions due this month and not yet confirmed. */
export function contributionReminders(
  assets: Asset[],
  now: Date,
  leadDays: number,
  currency: string,
): Reminder[] {
  const out: Reminder[] = [];
  const month = monthKey(now);
  for (const a of assets) {
    if (a.archived || !a.recurring || a.recurring.startMonth > month) continue;
    const entry = a.entries.find((e) => e.month === month);
    // Already confirmed for this month — nothing to nudge about.
    if (entry && !entry.pending) continue;
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const due = new Date(
      now.getFullYear(),
      now.getMonth(),
      Math.min(a.recurring.day, lastDay),
    );
    const daysUntil = daysBetween(now, due);
    if (daysUntil > leadDays) continue; // still too far out
    out.push({
      key: `contrib:${a.id}:${month}`,
      title:
        daysUntil > 0
          ? `${a.name} contribution in ${daysUntil} day${daysUntil === 1 ? "" : "s"}`
          : `${a.name} contribution due`,
      body: `${formatMoney(a.recurring.amount, currency)} · balance ${formatMoney(currentValue(a), currency)}`,
      dueDate: toDateKey(due),
      daysUntil,
    });
  }
  return out;
}

export function collectReminders(input: {
  subs: Subscription[];
  assets: Asset[];
  now: Date;
  leadDays: number;
  currency: string;
}): Reminder[] {
  const { subs, assets, now, leadDays, currency } = input;
  return [
    ...subscriptionReminders(subs, now, leadDays, currency),
    ...contributionReminders(assets, now, leadDays, currency),
  ].sort((a, b) => a.daysUntil - b.daysUntil || a.key.localeCompare(b.key));
}

/** Drop reminders already delivered — dedupe survives reloads via localStorage. */
export function filterUndelivered(reminders: Reminder[], ledger: NotifyLedger): Reminder[] {
  const seen = new Set<string>();
  return reminders.filter((r) => {
    if (ledger.sent[r.key] || seen.has(r.key)) return false;
    seen.add(r.key);
    return true;
  });
}

export function markDelivered(
  ledger: NotifyLedger,
  reminders: Reminder[],
  now: Date,
): NotifyLedger {
  const sent = { ...ledger.sent };
  for (const r of reminders) sent[r.key] = now.toISOString();
  return { sent: pruneLedger(sent, now) };
}

function pruneLedger(sent: Record<string, string>, now: Date): Record<string, string> {
  const cutoff = now.getTime() - LEDGER_TTL_DAYS * 86_400_000;
  const out: Record<string, string> = {};
  for (const [key, at] of Object.entries(sent)) {
    const t = Date.parse(at);
    if (Number.isFinite(t) && t >= cutoff) out[key] = at;
  }
  return out;
}

export function readLedger(): NotifyLedger {
  if (typeof window === "undefined") return { sent: {} };
  try {
    const raw = localStorage.getItem(NOTIFY_KEY);
    const parsed = raw ? (JSON.parse(raw) as NotifyLedger) : null;
    return parsed && typeof parsed.sent === "object" && parsed.sent !== null
      ? { sent: parsed.sent }
      : { sent: {} };
  } catch {
    return { sent: {} };
  }
}

export function writeLedger(ledger: NotifyLedger) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NOTIFY_KEY, JSON.stringify(ledger));
  } catch {
    /* storage full or blocked — reminders simply repeat next session */
  }
}

export const notificationsSupported = () =>
  typeof window !== "undefined" && "Notification" in window;

export const notificationPermission = (): NotificationPermission | "unsupported" =>
  notificationsSupported() ? Notification.permission : "unsupported";

export async function requestNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (!notificationsSupported()) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

function deliver(reminder: Reminder) {
  if (notificationsSupported() && Notification.permission === "granted") {
    try {
      // tag collapses any OS-level duplicate of the same reminder
      new Notification(reminder.title, {
        body: reminder.body,
        tag: reminder.key,
        icon: "/icon-192.png",
      });
      return;
    } catch {
      /* fall through to the in-app toast */
    }
  }
  toast(reminder.title, { description: reminder.body, id: reminder.key, duration: 8000 });
}

export function getLeadDays(settings: Settings) {
  const value = settings.reminderLeadDays;
  return typeof value === "number" && value > 0 ? value : DEFAULT_LEAD_DAYS;
}

/** Runs the reminder check on launch, on tab focus, and every 30 minutes. */
export function useReminders(input: {
  enabled: boolean;
  leadDays: number;
  currency: string;
  subs: Subscription[];
  assets: Asset[];
  ready: boolean;
}) {
  const latest = useRef(input);
  latest.current = input;

  useEffect(() => {
    if (!input.ready || !input.enabled) return;

    const run = () => {
      const { enabled, ready, subs, assets, leadDays, currency } = latest.current;
      if (!enabled || !ready) return;
      const now = new Date();
      const due = filterUndelivered(
        collectReminders({ subs, assets, now, leadDays, currency }),
        readLedger(),
      );
      if (due.length === 0) return;
      for (const r of due) deliver(r);
      writeLedger(markDelivered(readLedger(), due, now));
    };

    const timeout = setTimeout(run, 1200); // let the splash finish first
    const interval = setInterval(run, CHECK_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [input.ready, input.enabled]);
}
