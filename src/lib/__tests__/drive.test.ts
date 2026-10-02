import { describe, expect, it } from "vitest";
import { driveBackupFileName, driveBackupLabel, type DriveBackupFile } from "../drive";

describe("driveBackupFileName", () => {
  it("formats date and time with zero padding", () => {
    const d = new Date(2026, 1, 3, 9, 5); // 3 Feb 2026 09:05
    expect(driveBackupFileName(d)).toBe("personal-finance-backup-2026-02-03-0905.json");
  });

  it("pads single-digit months, days, hours and minutes", () => {
    const d = new Date(2026, 9, 2, 14, 35); // 2 Oct 2026 14:35
    expect(driveBackupFileName(d)).toBe("personal-finance-backup-2026-10-02-1435.json");
  });

  it("produces unique names for different minutes", () => {
    const a = driveBackupFileName(new Date(2026, 0, 1, 10, 0));
    const b = driveBackupFileName(new Date(2026, 0, 1, 10, 1));
    expect(a).not.toBe(b);
  });
});

describe("driveBackupLabel", () => {
  const file = (createdTime: string): DriveBackupFile => ({
    id: "x",
    name: "personal-finance-backup-2026-10-02-1435.json",
    createdTime,
  });

  it("renders a readable date for valid timestamps", () => {
    const label = driveBackupLabel(file("2026-10-02T14:35:00.000Z"));
    expect(label).toContain("2026");
    expect(label.length).toBeGreaterThan(5);
  });

  it("falls back to the file name for invalid timestamps", () => {
    expect(driveBackupLabel(file("not-a-date"))).toBe(
      "personal-finance-backup-2026-10-02-1435.json",
    );
  });
});
