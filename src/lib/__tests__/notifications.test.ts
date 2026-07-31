import { describe, expect, it } from "vitest";
import type { Subscription } from "../finance-store";
import type { Asset } from "../networth-store";
import {
  collectReminders,
  contributionReminders,
  daysBetween,
  filterUndelivered,
  getLeadDays,
  markDelivered,
  subscriptionReminders,
} from "../notifications";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const NOW = new Date(2026, 6, 15); // 15 Jul 2026
const monthsAgo = (n: number, day = 15) => iso(new Date(2026, 6 - n, day));

const sub = (over: Partial<Subscription> = {}): Subscription => ({
  id: "s1",
  name: "Netflix",
  price: 499,
  cycle: "monthly",
  lastPaid: monthsAgo(1),
  ...over,
});

const asset = (over: Partial<Asset> = {}): Asset => ({
  id: "a1",
  name: "PPF",
  type: "PPF",
  createdAt: NOW.toISOString(),
  entries: [],
  ...over,
});

describe("subscriptionReminders", () => {
  it("fires within the lead window", () => {
    const r = subscriptionReminders([sub({ lastPaid: monthsAgo(1, 17) })], NOW, 3, "₹");
    expect(r).toHaveLength(1);
    expect(r[0].daysUntil).toBe(2);
    expect(r[0].title).toContain("renews in 2 days");
  });

  it("ignores renewals beyond the lead window", () => {
    expect(subscriptionReminders([sub({ lastPaid: monthsAgo(1, 25) })], NOW, 3, "₹")).toHaveLength(0);
  });

  it("fires on the due date itself", () => {
    const r = subscriptionReminders([sub({ lastPaid: monthsAgo(1, 15) })], NOW, 3, "₹");
    expect(r[0].daysUntil).toBe(0);
    expect(r[0].title).toContain("renews today");
  });

  it("respects a wider lead setting", () => {
    expect(subscriptionReminders([sub({ lastPaid: monthsAgo(1, 21) })], NOW, 3, "₹")).toHaveLength(0);
    expect(subscriptionReminders([sub({ lastPaid: monthsAgo(1, 21) })], NOW, 7, "₹")).toHaveLength(1);
  });

  it("skips subscriptions without a last payment date", () => {
    expect(subscriptionReminders([sub({ lastPaid: undefined })], NOW, 3, "₹")).toHaveLength(0);
  });

  it("handles yearly cycles", () => {
    const s = sub({ cycle: "yearly", lastPaid: "2025-07-17" });
    expect(subscriptionReminders([s], NOW, 3, "₹")).toHaveLength(1);
  });

  it("keys reminders by subscription and due date", () => {
    const [r] = subscriptionReminders([sub({ lastPaid: monthsAgo(1, 16) })], NOW, 3, "₹");
    expect(r.key).toBe("sub:s1:2026-07-16");
  });
});

describe("contributionReminders", () => {
  it("reminds about an unconfirmed recurring contribution", () => {
    const a = asset({ recurring: { amount: 5000, day: 17, startMonth: "2026-01" } });
    const r = contributionReminders([a], NOW, 3, "₹");
    expect(r).toHaveLength(1);
    expect(r[0].key).toBe("contrib:a1:2026-07");
  });

  it("skips confirmed months", () => {
    const a = asset({
      recurring: { amount: 5000, day: 17, startMonth: "2026-01" },
      entries: [{ id: "e", month: "2026-07", value: 1, pending: false }],
    });
    expect(contributionReminders([a], NOW, 3, "₹")).toHaveLength(0);
  });

  it("still reminds when the entry is pending", () => {
    const a = asset({
      recurring: { amount: 5000, day: 17, startMonth: "2026-01" },
      entries: [{ id: "e", month: "2026-07", value: 1, pending: true }],
    });
    expect(contributionReminders([a], NOW, 3, "₹")).toHaveLength(1);
  });

  it("skips archived assets, non-recurring assets and future start months", () => {
    const rec = { amount: 1, day: 17, startMonth: "2026-01" };
    expect(contributionReminders([asset({ recurring: rec, archived: true })], NOW, 3, "₹")).toHaveLength(0);
    expect(contributionReminders([asset()], NOW, 3, "₹")).toHaveLength(0);
    expect(
      contributionReminders([asset({ recurring: { ...rec, startMonth: "2026-09" } })], NOW, 3, "₹"),
    ).toHaveLength(0);
  });

  it("clamps day 31 to the last day of a short month", () => {
    const feb = new Date(2026, 1, 26);
    const a = asset({ recurring: { amount: 1, day: 31, startMonth: "2026-01" } });
    expect(contributionReminders([a], feb, 3, "₹")[0].dueDate).toBe("2026-02-28");
  });

  it("does not fire for contributions still outside the lead window", () => {
    const a = asset({ recurring: { amount: 1, day: 25, startMonth: "2026-01" } });
    expect(contributionReminders([a], NOW, 3, "₹")).toHaveLength(0);
  });
});

describe("deduplication", () => {
  const reminders = () =>
    collectReminders({
      subs: [sub({ lastPaid: monthsAgo(1, 16) })],
      assets: [asset({ recurring: { amount: 1, day: 16, startMonth: "2026-01" } })],
      now: NOW,
      leadDays: 3,
      currency: "₹",
    });

  it("collects from every source, sorted by urgency", () => {
    expect(reminders().map((r) => r.key)).toEqual(["contrib:a1:2026-07", "sub:s1:2026-07-16"]);
  });

  it("suppresses reminders already delivered", () => {
    const first = filterUndelivered(reminders(), { sent: {} });
    expect(first).toHaveLength(2);
    const ledger = markDelivered({ sent: {} }, first, NOW);
    expect(filterUndelivered(reminders(), ledger)).toHaveLength(0);
  });

  it("dedupe survives a restart because the ledger is serializable", () => {
    const ledger = markDelivered({ sent: {} }, reminders(), NOW);
    const reloaded = JSON.parse(JSON.stringify(ledger));
    expect(filterUndelivered(reminders(), reloaded)).toHaveLength(0);
  });

  it("re-notifies for the next billing period (new due date, new key)", () => {
    const ledger = markDelivered({ sent: {} }, reminders(), NOW);
    const nextCycle = new Date(2026, 7, 14); // a month later
    const next = collectReminders({
      subs: [sub({ lastPaid: monthsAgo(1, 16) })],
      assets: [],
      now: nextCycle,
      leadDays: 3,
      currency: "₹",
    });
    expect(filterUndelivered(next, ledger)).toHaveLength(1);
  });

  it("drops duplicates inside a single batch", () => {
    const one = reminders()[0];
    expect(filterUndelivered([one, { ...one }], { sent: {} })).toHaveLength(1);
  });

  it("prunes ledger entries older than the retention window", () => {
    const stale = { sent: { "sub:old:2020-01-01": new Date(2020, 0, 1).toISOString() } };
    const pruned = markDelivered(stale, [], NOW);
    expect(pruned.sent).toEqual({});
  });
});

describe("settings", () => {
  const base = { currency: "₹", theme: "light" as const, language: "en", notifications: true };
  it("defaults lead time to 3 days", () => expect(getLeadDays(base)).toBe(3));
  it("honours a configured lead time", () =>
    expect(getLeadDays({ ...base, reminderLeadDays: 7 })).toBe(7));
  it("ignores invalid lead times", () =>
    expect(getLeadDays({ ...base, reminderLeadDays: 0 })).toBe(3));
  it("counts whole days across a DST-style boundary", () =>
    expect(daysBetween(new Date(2026, 2, 28, 23), new Date(2026, 2, 31, 1))).toBe(3));
});
