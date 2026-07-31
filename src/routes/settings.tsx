import { createFileRoute } from "@tanstack/react-router";
import { useSettings } from "../lib/finance-store";
import { Label } from "../components/ui/label";
import { Switch } from "../components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Moon, Sun, Download, Upload } from "lucide-react";
import { Button } from "../components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../components/ui/alert-dialog";
import {
  BackupError,
  applyBackup,
  backupFileName,
  createBackup,
  parseBackup,
  serializeBackup,
} from "../lib/backup";
import { toast } from "sonner";
import {
  DEFAULT_LEAD_DAYS,
  LEAD_DAY_OPTIONS,
  getLeadDays,
  notificationPermission,
  requestNotificationPermission,
} from "../lib/notifications";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Personal Finance" },
      { name: "description", content: "Customize currency, theme, language and notifications." },
      { property: "og:title", content: "Settings — Personal Finance" },
      { property: "og:description", content: "Customize currency, theme, language and notifications." },
    ],
  }),
  component: SettingsPage,
});

const CURRENCIES = [
  { code: "₹", label: "INR ₹" },
  { code: "$", label: "USD $" },
  { code: "€", label: "EUR €" },
  { code: "£", label: "GBP £" },
  { code: "¥", label: "JPY ¥" },
  { code: "₩", label: "KRW ₩" },
  { code: "₽", label: "RUB ₽" },
  { code: "CHF", label: "CHF" },
  { code: "A$", label: "AUD A$" },
  { code: "C$", label: "CAD C$" },
];

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "ja", label: "日本語" },
  { code: "hi", label: "हिन्दी" },
];

function SettingsPage() {
  const { settings, setSettings, hydrated } = useSettings();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    "default",
  );

  useEffect(() => setPermission(notificationPermission()), []);

  const toggleNotifications = async (checked: boolean) => {
    if (checked && notificationPermission() === "default") {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result === "denied") {
        toast.error("Notifications are blocked in your browser settings.");
      }
    }
    setSettings({ ...settings, notifications: checked });
  };

  const permissionNote =
    permission === "denied"
      ? "Blocked by the browser — reminders show inside the app instead."
      : permission === "unsupported"
        ? "This browser can't show system notifications — reminders show inside the app."
        : "Subscription renewals and recurring contributions";

  const backup = () => {
    const now = new Date();
    const file = serializeBackup(createBackup(localStorage, now));
    const blob = new Blob([file], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName(now);
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded");
  };

  const restore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = parseBackup(await file.text());
      applyBackup(localStorage, parsed);
      location.reload();
    } catch (err) {
      toast.error(
        err instanceof BackupError
          ? err.message
          : "That file isn't a valid Personal Finance backup.",
      );
    }
  };

  if (!hydrated) return <div className="p-6 text-muted-foreground">Loading…</div>;

  return (
    <div>
      <header className="sticky top-0 z-10 bg-background/85 px-5 pt-8 pb-5 backdrop-blur-md">
        <h1 className="text-2xl font-semibold leading-none tracking-tight">Settings</h1>
      </header>

      <main className="space-y-8 px-5 pb-16 pt-1">
        <Section title="Display">
          <Row label="Currency">
            <Select
              value={settings.currency}
              onValueChange={(v) => setSettings({ ...settings, currency: v })}
            >
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
          <Row label="Theme">
            <div className="flex items-center gap-3">
              {settings.theme === "dark" ? (
                <Moon className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Sun className="h-4 w-4 text-muted-foreground" />
              )}
              <Switch
                checked={settings.theme === "dark"}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, theme: checked ? "dark" : "light" })
                }
              />
            </div>
          </Row>
          <Row label="Language">
            <Select
              value={settings.language}
              onValueChange={(v) => setSettings({ ...settings, language: v })}
            >
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
        </Section>

        <Section title="App">
          <Row label="Reminders" description={permissionNote}>
            <Switch
              checked={settings.notifications !== false}
              onCheckedChange={toggleNotifications}
            />
          </Row>
          <Row
            label="Remind me"
            description="How early to warn before a due date"
          >
            <Select
              value={String(getLeadDays(settings))}
              onValueChange={(v) =>
                setSettings({ ...settings, reminderLeadDays: Number(v) || DEFAULT_LEAD_DAYS })
              }
            >
              <SelectTrigger className="w-36" disabled={settings.notifications === false}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEAD_DAY_OPTIONS.map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {d} day{d === 1 ? "" : "s"} before
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
        </Section>

        <Section title="Subscriptions">
          <Row label="Show weekly total" description="Display weekly total in Subscriptions header">
            <Switch
              checked={settings.showWeeklyTotal !== false}
              onCheckedChange={(checked) =>
                setSettings({ ...settings, showWeeklyTotal: checked })
              }
            />
          </Row>
          <Row label="Show yearly total" description="Display yearly total in Subscriptions header">
            <Switch
              checked={settings.showYearlyTotal !== false}
              onCheckedChange={(checked) =>
                setSettings({ ...settings, showYearlyTotal: checked })
              }
            />
          </Row>
        </Section>

        <Section title="Data">
          <div className="space-y-3 px-4 py-3.5">
            <div className="min-w-0">
              <Label className="text-sm font-medium">Backup & restore</Label>
              <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                Export everything (salary, subscriptions, KhataBook, net worth) as a file
              </p>
            </div>
            <div className="space-y-2">
              <Button onClick={backup} className="tap h-11 w-full rounded-xl">
                <Download className="h-4 w-4" />
                Backup
              </Button>
              <Button
                asChild
                variant="outline"
                className="tap h-11 w-full rounded-xl"
              >
                <label className="cursor-pointer">
                  <Upload className="h-4 w-4" />
                  Restore
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={restore}
                  />
                </label>
              </Button>
            </div>
          </div>
        </Section>

        <section className="space-y-2.5">
          <h2 className="px-1 text-[10px] font-semibold uppercase tracking-widest text-destructive/80">
            Danger zone
          </h2>
          <div className="space-y-3 overflow-hidden rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3.5">
            <div className="min-w-0">
              <Label className="text-sm font-medium text-destructive">Reset all data</Label>
              <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                Permanently deletes everything stored on this device. This cannot be undone.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="tap h-11 w-full rounded-xl">
                  Reset all data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all data?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes salary, subscriptions, KhataBook and net worth
                    data stored on this device. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="tap rounded-xl">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="tap rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={() => {
                      localStorage.clear();
                      location.reload();
                    }}
                  >
                    Reset
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </section>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h2 className="px-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </h2>
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-muted/25">
        {children}
      </div>
    </section>
  );
}

function Row({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 px-4 py-3.5">
      <div className="min-w-0">
        <Label className="text-sm font-medium">{label}</Label>
        {description && (
          <p className="mt-0.5 text-[11px] text-muted-foreground/70">{description}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}