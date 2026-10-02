import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, Plus, Trash2, Archive } from "lucide-react";
import { useSettings, formatMoney } from "../lib/finance-store";
import {
  useNetWorth,
  currentValue,
  monthlyChange,
  monthKey,
  formatMonthKey,
} from "../lib/networth-store";
import { getAssetIcon } from "../lib/asset-icons";
import { HeaderAction } from "../components/HeaderAction";
import { SummaryMetrics } from "../components/SummaryMetrics";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";

export const Route = createFileRoute("/networth/$assetId")({
  head: () => ({
    meta: [
      { title: "Asset — Net Worth" },
      { name: "description", content: "Asset value, monthly history and contributions." },
      { property: "og:title", content: "Asset — Net Worth" },
      {
        property: "og:description",
        content: "Asset value, monthly history and contributions.",
      },
    ],
  }),
  component: AssetDetailPage,
});

function AssetDetailPage() {
  const { assetId } = Route.useParams();
  const nw = useNetWorth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [entryOpen, setEntryOpen] = useState(false);

  if (!nw.hydrated)
    return <div className="p-6 text-muted-foreground">Loading…</div>;

  const asset = nw.allAssets.find((a) => a.id === assetId);
  if (!asset)
    return (
      <div className="px-5 pt-10 text-sm text-muted-foreground">
        Asset not found.{" "}
        <Link to="/networth" className="underline">
          Back to Net Worth
        </Link>
      </div>
    );

  const Icon = getAssetIcon(asset.type);
  const change = monthlyChange(asset);
  const history = [...asset.entries].sort((a, b) => (a.month < b.month ? 1 : -1));

  return (
    <div>
      <header className="sticky top-0 z-10 bg-background/85 px-5 pt-8 pb-5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/networth"
              aria-label="Back"
              className="tap -ml-1.5 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
            <h1 className="truncate text-2xl font-semibold leading-none tracking-tight">
              {asset.name}
            </h1>
          </div>
          <HeaderAction icon={Plus} label="Add Entry" onClick={() => setEntryOpen(true)} />
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-4">
          <span className="text-[11px] text-muted-foreground/70">{asset.type}</span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Archive asset"
              className="icon-quiet tap h-7 w-7 hover:bg-accent/60"
              onClick={() => {
                nw.archiveAsset(asset.id);
                navigate({ to: "/networth" });
              }}
            >
              <Archive className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete asset"
              className="icon-quiet tap h-7 w-7 hover:bg-accent/60"
              onClick={() => {
                nw.deleteAsset(asset.id);
                navigate({ to: "/networth" });
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        <SummaryMetrics
          className="mt-4"
          left={{
            label: "Current Value",
            value: formatMoney(currentValue(asset), settings.currency),
          }}
          right={{
            label: "This Month",
            value:
              change === undefined
                ? "--"
                : `${change >= 0 ? "+" : "-"}${formatMoney(Math.abs(change), settings.currency)}`,
            tone: change === undefined ? "muted" : change < 0 ? "negative" : "positive",
          }}
        />
      </header>

      <main className="space-y-3 px-5 pb-16 pt-1">
        {asset.recurring && (
          <section className="rounded-2xl border border-border bg-muted/25 px-4 py-3.5">
            <h2 className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              Recurring contribution
            </h2>
            <p className="mt-1.5 text-[15px] font-semibold tracking-tight">
              {formatMoney(asset.recurring.amount, settings.currency)}
              <span className="ml-2 text-[11px] font-normal text-muted-foreground/70">
                every month on day {asset.recurring.day}
              </span>
            </p>
          </section>
        )}

        <section className="rounded-2xl border border-border bg-muted/25 px-4 py-3.5">
          <h2 className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            Monthly history
          </h2>
          <ul className="mt-2 space-y-0.5">
            {history.length === 0 && (
              <li className="py-4 text-center text-sm text-muted-foreground/70">
                No entries yet.
              </li>
            )}
            {history.map((e) => (
              <li
                key={e.id}
                className="tap -mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-accent/50"
              >
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">
                    {formatMonthKey(e.month)}
                    {e.pending && (
                      <span className="ml-2 text-[10px] uppercase tracking-widest text-amber-600 dark:text-amber-400">
                        Pending
                      </span>
                    )}
                  </p>
                  {(e.contribution || e.notes) && (
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground/60">
                      {e.contribution
                        ? `Contribution ${formatMoney(e.contribution, settings.currency)}`
                        : ""}
                      {e.contribution && e.notes ? " · " : ""}
                      {e.notes ?? ""}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <span className="money text-sm font-semibold">
                    {formatMoney(e.value, settings.currency)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete entry"
                    className="icon-quiet tap h-7 w-7 hover:bg-accent/60"
                    onClick={() => nw.deleteEntry(asset.id, e.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {asset.notes && (
          <section className="rounded-2xl border border-border bg-muted/25 px-4 py-3.5">
            <h2 className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              Notes
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{asset.notes}</p>
          </section>
        )}
      </main>

      <EntryDialog
        open={entryOpen}
        onOpenChange={setEntryOpen}
        defaultValue={currentValue(asset)}
        defaultContribution={asset.recurring?.amount}
        onSave={(month, value, contribution, notes) =>
          nw.upsertEntry(asset.id, month, {
            value,
            contribution,
            notes,
            pending: false,
          })
        }
      />
    </div>
  );
}

function EntryDialog({
  open,
  onOpenChange,
  defaultValue,
  defaultContribution,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultValue: number;
  defaultContribution?: number;
  onSave: (
    month: string,
    value: number,
    contribution: number | undefined,
    notes: string | undefined,
  ) => void;
}) {
  const [month, setMonth] = useState(monthKey());
  const [value, setValue] = useState(String(defaultValue));
  const [contribution, setContribution] = useState(
    defaultContribution ? String(defaultContribution) : "",
  );
  const [notes, setNotes] = useState("");

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (v) {
          setMonth(monthKey());
          setValue(String(defaultValue));
          setContribution(defaultContribution ? String(defaultContribution) : "");
          setNotes("");
        }
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Monthly entry</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="Month">
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </Field>
          <Field label="Current value">
            <Input
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Field>
          <Field label="Contribution">
            <Input
              inputMode="decimal"
              value={contribution}
              onChange={(e) => setContribution(e.target.value)}
              placeholder="Optional"
            />
          </Field>
          <Field label="Notes">
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onSave(
                month,
                Number(value) || 0,
                contribution ? Number(contribution) : undefined,
                notes.trim() || undefined,
              );
              onOpenChange(false);
            }}
          >
            Save entry
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-widest text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}