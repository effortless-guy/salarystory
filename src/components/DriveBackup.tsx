import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CloudUpload, CloudDownload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  downloadDriveBackup,
  getDriveStatus,
  listDriveBackups,
  uploadDriveBackup,
} from "../lib/drive.functions";
import { driveBackupLabel, type DriveBackupFile } from "../lib/drive";
import { BackupError, applyBackup, createBackup, parseBackup, serializeBackup } from "../lib/backup";

function useOnline(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

export function DriveBackup() {
  const online = useOnline();
  const [busy, setBusy] = useState<"backup" | "restore" | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [backups, setBackups] = useState<DriveBackupFile[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const status = useQuery({
    queryKey: ["drive-status"],
    queryFn: () => getDriveStatus(),
    enabled: online,
    staleTime: 60_000,
    retry: false,
  });

  const connected = online && status.data?.connected === true;

  const backUp = async () => {
    setBusy("backup");
    try {
      const content = serializeBackup(createBackup(localStorage));
      const file = await uploadDriveBackup({ data: { content } });
      toast.success(`Backed up to Drive as ${file.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Backup to Drive failed.");
    } finally {
      setBusy(null);
    }
  };

  const openPicker = async () => {
    setPickerOpen(true);
    setBackups(null);
    setSelected(null);
    try {
      const { backups: list } = await listDriveBackups();
      setBackups(list);
    } catch (err) {
      setPickerOpen(false);
      toast.error(err instanceof Error ? err.message : "Couldn't load Drive backups.");
    }
  };

  const restoreSelected = async () => {
    if (!selected) return;
    setBusy("restore");
    try {
      const { content } = await downloadDriveBackup({ data: { fileId: selected } });
      const parsed = parseBackup(content);
      applyBackup(localStorage, parsed);
      location.reload();
    } catch (err) {
      setBusy(null);
      toast.error(
        err instanceof BackupError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Restore from Drive failed.",
      );
    }
  };

  const note = !online
    ? "Needs internet — you're offline."
    : status.data && !status.data.connected
      ? "Google Drive isn't linked to this app yet."
      : connected && status.data?.email
        ? `Connected as ${status.data.email}`
        : "Keep a copy of everything safe in your Google Drive";

  return (
    <div className="space-y-3 px-4 py-3.5">
      <div className="min-w-0">
        <Label className="text-sm font-medium">Google Drive</Label>
        <p className="mt-0.5 text-[11px] text-muted-foreground/70">{note}</p>
      </div>
      <div className="space-y-2">
        <Button
          onClick={backUp}
          disabled={!connected || busy !== null}
          className="tap h-11 w-full rounded-xl"
        >
          {busy === "backup" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CloudUpload className="h-4 w-4" />
          )}
          Back up to Drive
        </Button>
        <Button
          variant="outline"
          onClick={openPicker}
          disabled={!connected || busy !== null}
          className="tap h-11 w-full rounded-xl"
        >
          <CloudDownload className="h-4 w-4" />
          Restore from Drive
        </Button>
      </div>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Restore from Drive</DialogTitle>
            <DialogDescription>
              Pick a backup. This replaces everything currently stored on this device.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-72 space-y-1.5 overflow-y-auto">
            {backups === null ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : backups.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No backups in Drive yet.
              </p>
            ) : (
              backups.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelected(b.id)}
                  className={`tap flex w-full flex-col rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    selected === b.id
                      ? "border-foreground/60 bg-muted/60"
                      : "border-border bg-transparent"
                  }`}
                >
                  <span className="text-sm font-medium">{driveBackupLabel(b)}</span>
                  <span className="text-[11px] text-muted-foreground/70">{b.name}</span>
                </button>
              ))
            )}
          </div>
          <DialogFooter>
            <Button
              onClick={restoreSelected}
              disabled={!selected || busy !== null}
              className="tap h-11 w-full rounded-xl"
            >
              {busy === "restore" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudDownload className="h-4 w-4" />
              )}
              Restore this backup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
