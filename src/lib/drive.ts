/** Shared Google Drive backup helpers (client-safe). */

export const DRIVE_FOLDER_NAME = "Personal Finance Backups";

/** personal-finance-backup-2026-10-02-1435.json */
export function driveBackupFileName(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `personal-finance-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}` +
    `-${p(now.getHours())}${p(now.getMinutes())}.json`
  );
}

export type DriveBackupFile = {
  id: string;
  name: string;
  createdTime: string;
  size?: string;
};

/** Human label for a backup row, e.g. "2 Oct 2026, 14:35". */
export function driveBackupLabel(file: DriveBackupFile): string {
  const d = new Date(file.createdTime);
  if (Number.isNaN(d.getTime())) return file.name;
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
