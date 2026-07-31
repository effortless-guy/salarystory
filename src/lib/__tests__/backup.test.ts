import { describe, expect, it } from "vitest";
import {
  BACKUP_SCHEMA_VERSION,
  BackupError,
  MODULE_KEYS,
  applyBackup,
  createBackup,
  parseBackup,
  serializeBackup,
} from "../backup";

class MemStore {
  map = new Map<string, string>();
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}

const roundTrip = (store: MemStore) => {
  const target = new MemStore();
  applyBackup(target, parseBackup(serializeBackup(createBackup(store))));
  return target;
};

const seedAll = (store: MemStore) => {
  store.setItem(MODULE_KEYS.salary, JSON.stringify({ amount: 100000, categories: [{ id: "a", name: "Rent", items: [] }] }));
  store.setItem(MODULE_KEYS.subscriptions, JSON.stringify([{ id: "s1", name: "Netflix", price: 499, cycle: 1 }]));
  store.setItem(MODULE_KEYS.khatabook, JSON.stringify([{ id: "p1", name: "Alex", entries: [{ id: "e1", amount: 45, type: "lent" }] }]));
  store.setItem(MODULE_KEYS.networth, JSON.stringify({ assets: [{ id: "n1", name: "PPF", entries: [] }], activity: [] }));
  store.setItem(MODULE_KEYS.settings, JSON.stringify({ currency: "₹", theme: "dark" }));
};

describe("createBackup", () => {
  it("includes envelope metadata", () => {
    const b = createBackup(new MemStore(), new Date("2026-07-31T00:00:00Z"));
    expect(b.app).toBe("personal-finance");
    expect(b.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(b.exportedAt).toBe("2026-07-31T00:00:00.000Z");
  });

  it("includes every module even with empty data", () => {
    const b = createBackup(new MemStore());
    for (const k of Object.values(MODULE_KEYS)) expect(k in b.data).toBe(true);
  });

  it("captures all modules when populated", () => {
    const s = new MemStore();
    seedAll(s);
    const b = createBackup(s);
    expect(Object.values(MODULE_KEYS).every((k) => b.data[k] !== null)).toBe(true);
  });

  it("ignores non-app keys", () => {
    const s = new MemStore();
    s.setItem("other.key", "x");
    expect(Object.keys(createBackup(s).data)).not.toContain("other.key");
  });

  it("preserves locally corrupted values as raw strings", () => {
    const s = new MemStore();
    s.setItem(MODULE_KEYS.salary, "{not json");
    expect(createBackup(s).data[MODULE_KEYS.salary]).toBe("{not json");
  });
});

describe("restore round-trip", () => {
  it("recreates full state exactly", () => {
    const s = new MemStore();
    seedAll(s);
    const out = roundTrip(s);
    for (const k of Object.values(MODULE_KEYS))
      expect(JSON.parse(out.getItem(k)!)).toEqual(JSON.parse(s.getItem(k)!));
  });

  it("handles empty data with no phantom keys", () => {
    const out = roundTrip(new MemStore());
    expect(out.length).toBe(0);
  });

  it("handles partial data (only some modules present)", () => {
    const s = new MemStore();
    s.setItem(MODULE_KEYS.settings, JSON.stringify({ currency: "$" }));
    const out = roundTrip(s);
    expect(out.length).toBe(1);
    expect(JSON.parse(out.getItem(MODULE_KEYS.settings)!)).toEqual({ currency: "$" });
  });

  it("clears pre-existing data so restore is exact (no leftovers/duplicates)", () => {
    const src = new MemStore();
    src.setItem(MODULE_KEYS.settings, JSON.stringify({ currency: "€" }));
    const target = new MemStore();
    seedAll(target);
    applyBackup(target, parseBackup(serializeBackup(createBackup(src))));
    expect(target.length).toBe(1);
    expect(target.getItem(MODULE_KEYS.subscriptions)).toBeNull();
  });

  it("is idempotent — restoring twice yields identical state", () => {
    const s = new MemStore();
    seedAll(s);
    const file = serializeBackup(createBackup(s));
    const t = new MemStore();
    applyBackup(t, parseBackup(file));
    const first = JSON.stringify([...t.map.entries()].sort());
    applyBackup(t, parseBackup(file));
    expect(JSON.stringify([...t.map.entries()].sort())).toBe(first);
  });

  it("handles a large dataset without loss or corruption", () => {
    const s = new MemStore();
    const assets = Array.from({ length: 500 }, (_, i) => ({
      id: `a${i}`,
      name: `Asset ${i}`,
      type: "Stocks",
      createdAt: new Date().toISOString(),
      entries: Array.from({ length: 24 }, (_, m) => ({ id: `e${i}-${m}`, month: `2025-${String((m % 12) + 1).padStart(2, "0")}`, value: i * 1000 + m })),
    }));
    s.setItem(MODULE_KEYS.networth, JSON.stringify({ assets, activity: [] }));
    const out = roundTrip(s);
    const restored = JSON.parse(out.getItem(MODULE_KEYS.networth)!);
    expect(restored.assets).toHaveLength(500);
    expect(restored.assets.flatMap((a: { entries: unknown[] }) => a.entries)).toHaveLength(12000);
    expect(restored).toEqual({ assets, activity: [] });
    expect(new Set(restored.assets.map((a: { id: string }) => a.id)).size).toBe(500);
  });

  it("preserves unicode and special characters", () => {
    const s = new MemStore();
    s.setItem(MODULE_KEYS.khatabook, JSON.stringify([{ id: "1", name: "प्रिया 😀 \"quote\"", entries: [] }]));
    expect(roundTrip(s).getItem(MODULE_KEYS.khatabook)).toBe(s.getItem(MODULE_KEYS.khatabook));
  });
});

describe("parseBackup validation", () => {
  const bad = (text: string) => () => parseBackup(text);
  it("rejects invalid JSON", () => expect(bad("{oops")).toThrow(BackupError));
  it("rejects truncated files", () => expect(bad('{"schemaVersion":1,"data":{"pft.salary.v1"')).toThrow(BackupError));
  it("rejects non-objects", () => expect(bad("[1,2,3]")).toThrow(BackupError));
  it("rejects other apps", () => expect(bad('{"app":"other","schemaVersion":1,"data":{"pft.x":1}}')).toThrow(/different app/));
  it("rejects missing schema version", () => expect(bad('{"data":{"pft.x":1}}')).toThrow(/schema version/));
  it("rejects newer schema versions", () => expect(bad('{"app":"personal-finance","schemaVersion":99,"data":{"pft.x":1}}')).toThrow(/newer version/));
  it("rejects empty data", () => expect(bad('{"app":"personal-finance","schemaVersion":1,"data":{}}')).toThrow(/no app data/));
  it("rejects files with no app keys", () => expect(bad('{"foo":"bar"}')).toThrow(BackupError));
  it("accepts legacy flat dumps", () => {
    const parsed = parseBackup(JSON.stringify({ [MODULE_KEYS.settings]: JSON.stringify({ currency: "₹" }) }));
    expect(parsed.schemaVersion).toBe(0);
    expect(parsed.data[MODULE_KEYS.settings]).toEqual({ currency: "₹" });
  });
  it("rejects corrupted legacy entries", () => {
    expect(bad(JSON.stringify({ [MODULE_KEYS.settings]: "{broken" }))).toThrow(/corrupted/);
  });
  it("drops foreign keys from the envelope", () => {
    const parsed = parseBackup('{"app":"personal-finance","schemaVersion":1,"data":{"pft.settings.v1":{},"evil":1}}');
    expect(Object.keys(parsed.data)).toEqual(["pft.settings.v1"]);
  });
});
