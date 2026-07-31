/** Backup & restore for all Personal Finance modules (localStorage-backed). */

export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_APP = "personal-finance";
export const BACKUP_PREFIX = "pft.";

/** Every module key that must be present in a backup. */
export const MODULE_KEYS = {
  salary: "pft.salary.v1",
  subscriptions: "pft.subs.v1",
  khatabook: "pft.khatabook.v1",
  networth: "pft.networth.v1",
  settings: "pft.settings.v1",
} as const;

export type BackupFile = {
  app: typeof BACKUP_APP;
  schemaVersion: number;
  exportedAt: string;
  /** key -> parsed JSON value for every pft.* entry */
  data: Record<string, unknown>;
};

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

function allKeys(store: Store): string[] {
  const keys: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k && k.startsWith(BACKUP_PREFIX)) keys.push(k);
  }
  return keys.sort();
}

/** Snapshot every module into a single, versioned JSON document. */
export function createBackup(store: Store, now: Date = new Date()): BackupFile {
  const data: Record<string, unknown> = {};
  // Always include every known module key, even when the module has no data yet.
  const keys = new Set([...allKeys(store), ...Object.values(MODULE_KEYS)]);
  for (const key of keys) {
    const raw = store.getItem(key);
    if (raw === null) {
      data[key] = null;
      continue;
    }
    try {
      data[key] = JSON.parse(raw);
    } catch {
      // Corrupted local value: preserve the raw string rather than losing it.
      data[key] = raw;
    }
  }
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data,
  };
}

export function serializeBackup(file: BackupFile): string {
  return JSON.stringify(file, null, 2);
}

export function backupFileName(now: Date = new Date()): string {
  return `personal-finance-backup-${now.toISOString().slice(0, 10)}.json`;
}

export class BackupError extends Error {}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Parse + validate a backup file. Accepts the v1 envelope and the legacy
 * flat `{ "pft.x": "<json string>" }` dump produced by earlier versions.
 */
export function parseBackup(text: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupError("This file isn't valid JSON.");
  }
  if (!isRecord(parsed)) throw new BackupError("This file isn't a Personal Finance backup.");

  // Versioned envelope
  if ("schemaVersion" in parsed || "data" in parsed) {
    const { app, schemaVersion, exportedAt, data } = parsed as Partial<BackupFile>;
    if (app !== undefined && app !== BACKUP_APP)
      throw new BackupError("This backup is from a different app.");
    if (typeof schemaVersion !== "number" || !Number.isFinite(schemaVersion))
      throw new BackupError("This backup is missing a schema version.");
    if (schemaVersion > BACKUP_SCHEMA_VERSION)
      throw new BackupError(
        `This backup was made by a newer version of the app (schema ${schemaVersion}).`,
      );
    if (!isRecord(data)) throw new BackupError("This backup has no data.");
    const entries = Object.entries(data).filter(([k]) => k.startsWith(BACKUP_PREFIX));
    if (entries.length === 0) throw new BackupError("This backup contains no app data.");
    return {
      app: BACKUP_APP,
      schemaVersion,
      exportedAt: typeof exportedAt === "string" ? exportedAt : new Date(0).toISOString(),
      data: Object.fromEntries(entries),
    };
  }

  // Legacy flat dump: values are JSON strings.
  const entries = Object.entries(parsed).filter(
    ([k, v]) => k.startsWith(BACKUP_PREFIX) && typeof v === "string",
  );
  if (entries.length === 0) throw new BackupError("This file isn't a Personal Finance backup.");
  const data: Record<string, unknown> = {};
  for (const [k, v] of entries) {
    try {
      data[k] = JSON.parse(v as string);
    } catch {
      throw new BackupError(`Backup entry "${k}" is corrupted.`);
    }
  }
  return {
    app: BACKUP_APP,
    schemaVersion: 0,
    exportedAt: new Date(0).toISOString(),
    data,
  };
}

/**
 * Replace app state with the backup contents. Removes existing pft.* keys
 * first so restore is exact — no leftover or duplicated records.
 */
export function applyBackup(store: Store, file: BackupFile): number {
  for (const key of allKeys(store)) store.removeItem(key);
  let restored = 0;
  for (const [key, value] of Object.entries(file.data)) {
    if (!key.startsWith(BACKUP_PREFIX)) continue;
    if (value === null || value === undefined) continue; // module had no data
    store.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
    restored++;
  }
  return restored;
}
