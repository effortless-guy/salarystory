import { useCallback, useEffect, useState } from "react";

export type AssetType =
  | "Savings Account"
  | "Cash"
  | "PPF"
  | "EPF"
  | "EPS"
  | "NPS"
  | "Stocks"
  | "Mutual Funds"
  | "Foreign Stocks"
  | "Gold"
  | "FD"
  | "RD"
  | "Crypto"
  | "Property"
  | "Vehicle"
  | "Other"
  | (string & {});

export const ASSET_TYPES: string[] = [
  "Savings Account",
  "Cash",
  "PPF",
  "EPF",
  "EPS",
  "NPS",
  "Stocks",
  "Mutual Funds",
  "Foreign Stocks",
  "Gold",
  "FD",
  "RD",
  "Crypto",
  "Property",
  "Vehicle",
  "Other",
];

/** month key format: YYYY-MM */
export type MonthEntry = {
  id: string;
  month: string;
  value: number;
  contribution?: number;
  notes?: string;
  /** auto-generated from a recurring rule, awaiting confirmation */
  pending?: boolean;
};

export type Recurring = {
  amount: number;
  /** day of month 1-28 */
  day: number;
  /** YYYY-MM */
  startMonth: string;
};

export type Asset = {
  id: string;
  name: string;
  type: string;
  notes?: string;
  archived?: boolean;
  recurring?: Recurring;
  entries: MonthEntry[];
  createdAt: string;
};

export type ActivityKind =
  | "asset_created"
  | "value_updated"
  | "contribution_confirmed"
  | "asset_archived"
  | "asset_deleted";

export type ActivityItem = {
  id: string;
  at: string;
  kind: ActivityKind;
  assetId?: string;
  assetName?: string;
  message: string;
};

export type NetWorthData = { assets: Asset[]; activity: ActivityItem[] };

const NW_KEY = "pft.networth.v1";

const uid = () => Math.random().toString(36).slice(2, 10);

export const monthKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, (m ?? 1) - 1 + delta, 1);
  return monthKey(d);
}

const MONTH_SHORT = [
  "Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec",
];

export function formatMonthKey(key: string) {
  const [y, m] = key.split("-").map(Number);
  if (!y || !m) return key;
  return `${MONTH_SHORT[m - 1]} ${y}`;
}

const sortedEntries = (a: Asset) =>
  [...a.entries].sort((x, y) => (x.month < y.month ? 1 : x.month > y.month ? -1 : 0));

/** Most recent (by month) entry. */
export const latestEntry = (a: Asset): MonthEntry | undefined => sortedEntries(a)[0];
export const currentValue = (a: Asset) => latestEntry(a)?.value ?? 0;

/** Change vs the previous month entry. */
export function monthlyChange(a: Asset): number | undefined {
  const list = sortedEntries(a);
  if (list.length < 2) return undefined;
  return list[0].value - list[1].value;
}

export function monthlyChangePct(a: Asset): number | undefined {
  const list = sortedEntries(a);
  if (list.length < 2 || !list[1].value) return undefined;
  return ((list[0].value - list[1].value) / Math.abs(list[1].value)) * 100;
}

function loadJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function seed(): NetWorthData {
  const now = new Date();
  const m0 = monthKey(now);
  const m1 = shiftMonth(m0, -1);
  const m2 = shiftMonth(m0, -2);
  const mk = (month: string, value: number, contribution?: number): MonthEntry => ({
    id: uid(),
    month,
    value,
    contribution,
  });
  const at = now.toISOString();
  return {
    assets: [
      {
        id: uid(),
        name: "Mutual Funds",
        type: "Mutual Funds",
        createdAt: at,
        recurring: { amount: 15000, day: 5, startMonth: m2 },
        entries: [mk(m2, 815000, 15000), mk(m1, 829500, 15000), mk(m0, 842000, 15000)],
      },
      {
        id: uid(),
        name: "PPF",
        type: "PPF",
        createdAt: at,
        recurring: { amount: 5000, day: 5, startMonth: m2 },
        entries: [mk(m2, 410000, 5000), mk(m1, 415500, 5000), mk(m0, 421000, 5000)],
      },
      {
        id: uid(),
        name: "Savings Account",
        type: "Savings Account",
        createdAt: at,
        entries: [mk(m1, 180000), mk(m0, 192000)],
      },
      {
        id: uid(),
        name: "Gold",
        type: "Gold",
        createdAt: at,
        entries: [mk(m1, 268000), mk(m0, 275000)],
      },
    ],
    activity: [],
  };
}

export function useNetWorth() {
  const [hydrated, setHydrated] = useState(false);
  const [data, setData] = useState<NetWorthData>(() => ({ assets: [], activity: [] }));

  useEffect(() => {
    setData(loadJSON<NetWorthData>(NW_KEY, seed()));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && typeof window !== "undefined")
      localStorage.setItem(NW_KEY, JSON.stringify(data));
  }, [data, hydrated]);

  const log = useCallback(
    (d: NetWorthData, kind: ActivityKind, asset: Asset | undefined, message: string) => ({
      ...d,
      activity: [
        {
          id: uid(),
          at: new Date().toISOString(),
          kind,
          assetId: asset?.id,
          assetName: asset?.name,
          message,
        },
        ...d.activity,
      ].slice(0, 200),
    }),
    [],
  );

  const assets = data.assets.filter((a) => !a.archived);
  const totalAssets = assets.reduce((sum, a) => sum + currentValue(a), 0);
  const netWorth = totalAssets;

  const addAsset = (input: {
    name: string;
    type: string;
    value: number;
    notes?: string;
    recurring?: Recurring;
  }) =>
    setData((d) => {
      const asset: Asset = {
        id: uid(),
        name: input.name,
        type: input.type,
        notes: input.notes,
        recurring: input.recurring,
        createdAt: new Date().toISOString(),
        entries: [{ id: uid(), month: monthKey(), value: input.value }],
      };
      return log(
        { ...d, assets: [...d.assets, asset] },
        "asset_created",
        asset,
        `Created ${asset.name}`,
      );
    });

  const updateAsset = (id: string, patch: Partial<Asset>) =>
    setData((d) => ({
      ...d,
      assets: d.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));

  const archiveAsset = (id: string) =>
    setData((d) => {
      const asset = d.assets.find((a) => a.id === id);
      return log(
        { ...d, assets: d.assets.map((a) => (a.id === id ? { ...a, archived: true } : a)) },
        "asset_archived",
        asset,
        `Archived ${asset?.name ?? "asset"}`,
      );
    });

  const deleteAsset = (id: string) =>
    setData((d) => {
      const asset = d.assets.find((a) => a.id === id);
      return log(
        { ...d, assets: d.assets.filter((a) => a.id !== id) },
        "asset_deleted",
        asset,
        `Deleted ${asset?.name ?? "asset"}`,
      );
    });

  /** Create or replace the entry for a given month. */
  const upsertEntry = (
    assetId: string,
    month: string,
    patch: { value?: number; contribution?: number; notes?: string; pending?: boolean },
  ) =>
    setData((d) => {
      const asset = d.assets.find((a) => a.id === assetId);
      if (!asset) return d;
      const existing = asset.entries.find((e) => e.month === month);
      const entries = existing
        ? asset.entries.map((e) => (e.month === month ? { ...e, ...patch } : e))
        : [
            ...asset.entries,
            {
              id: uid(),
              month,
              value: patch.value ?? currentValue(asset),
              contribution: patch.contribution,
              notes: patch.notes,
              pending: patch.pending,
            },
          ];
      return log(
        {
          ...d,
          assets: d.assets.map((a) => (a.id === assetId ? { ...a, entries } : a)),
        },
        patch.pending === false ? "contribution_confirmed" : "value_updated",
        asset,
        `${asset.name} · ${formatMonthKey(month)} updated`,
      );
    });

  const deleteEntry = (assetId: string, entryId: string) =>
    setData((d) => ({
      ...d,
      assets: d.assets.map((a) =>
        a.id === assetId ? { ...a, entries: a.entries.filter((e) => e.id !== entryId) } : a,
      ),
    }));

  /** Auto-generate pending contribution entries for the current month. */
  useEffect(() => {
    if (!hydrated) return;
    const m = monthKey();
    setData((d) => {
      let changed = false;
      const assets = d.assets.map((a) => {
        if (a.archived || !a.recurring || a.recurring.startMonth > m) return a;
        if (a.entries.some((e) => e.month === m)) return a;
        changed = true;
        return {
          ...a,
          entries: [
            ...a.entries,
            {
              id: uid(),
              month: m,
              value: currentValue(a) + a.recurring.amount,
              contribution: a.recurring.amount,
              pending: true,
            },
          ],
        };
      });
      return changed ? { ...d, assets } : d;
    });
  }, [hydrated]);

  const exportData = () => JSON.stringify(data, null, 2);
  const importData = (json: string) => {
    const parsed = JSON.parse(json) as NetWorthData;
    if (!parsed || !Array.isArray(parsed.assets)) throw new Error("Invalid backup file");
    setData({ assets: parsed.assets, activity: parsed.activity ?? [] });
  };

  return {
    hydrated,
    data,
    assets,
    allAssets: data.assets,
    activity: data.activity,
    totalAssets,
    netWorth,
    addAsset,
    updateAsset,
    archiveAsset,
    deleteAsset,
    upsertEntry,
    deleteEntry,
    exportData,
    importData,
  };
}