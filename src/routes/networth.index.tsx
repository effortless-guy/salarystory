import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, ListChecks, ChevronRight } from "lucide-react";
import { useSettings, formatMoney } from "../lib/finance-store";
import {
  useNetWorth,
  ASSET_TYPES,
  currentValue,
  monthlyChange,
  monthKey,
  formatMonthKey,
  type Asset,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

export const Route = createFileRoute("/networth/")({
  head: () => ({
    meta: [
      { title: "Net Worth — Personal Finance" },
      {
        name: "description",
        content: "Track assets, monthly contributions and net worth by hand.",
      },
      { property: "og:title", content: "Net Worth — Personal Finance" },
      {
        property: "og:description",
        content: "Track assets, monthly contributions and net worth by hand.",
      },
    ],
  }),
  component: NetWorthPage,
});

function NetWorthPage() {
  const nw = useNetWorth();
  const { settings } = useSettings();
  const [addOpen, setAddOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);

  if (!nw.hydrated)
    return <div className="p-6 text-muted-foreground">Loading…</div>;

  return (
    <div>
      <header className="sticky top-0 z-10 bg-background/85 px-5 pt-8 pb-5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold leading-none tracking-tight">
            Net Worth
          </h1>
          <HeaderAction icon={Plus} label="Add Asset" onClick={() => setAddOpen(true)} />
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-4">
          <span className="text-[11px] text-muted-foreground/70">
            {formatMonthKey(monthKey())} · {nw.assets.length} assets
          </span>
          <HeaderAction
            icon={ListChecks}
            label="Monthly Update"
            variant="quiet"
            onClick={() => setUpdateOpen(true)}
          />
        </div>
        <SummaryMetrics
          className="mt-4"
          left={{ label: "Assets", value: formatMoney(nw.totalAssets, settings.currency) }}
          right={{
            label: "Net Worth",
            value: formatMoney(nw.netWorth, settings.currency),
            tone: nw.netWorth < 0 ? "negative" : "positive",
          }}
        />
      </header>

      <main className="space-y-3 px-5 pb-16 pt-1">
        {nw.assets.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground/70">
            No assets yet. Add one to start tracking your net worth.
          </p>
        )}
        {nw.assets.map((a) => (
          <AssetCard key={a.id} asset={a} currency={settings.currency} />
        ))}
      </main>

      <AddAssetDialog open={addOpen} onOpenChange={setAddOpen} api={nw} />
      <MonthlyUpdateDialog open={updateOpen} onOpenChange={setUpdateOpen} api={nw} />
    </div>
  );
}

function AssetCard({ asset, currency }: { asset: Asset; currency: string }) {
  const Icon = getAssetIcon(asset.type);
  const change = monthlyChange(asset);
  const pending = asset.entries.some((e) => e.month === monthKey() && e.pending);

  return (
    <Link
      to="/networth/$assetId"
      params={{ assetId: asset.id }}
      className="tap group flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-border bg-muted/25 px-4 py-3.5 transition-colors duration-300 ease-out hover:bg-accent/40"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors duration-300 ease-out group-hover:bg-accent/60">
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold leading-tight tracking-tight">
            {asset.name}
          </h2>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground/70">
            {pending
              ? "Pending update this month"
              : change === undefined
                ? asset.type
                : `${change >= 0 ? "+" : "-"}${formatMoney(Math.abs(change), currency)} this month`}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className="money text-[15px] font-semibold tracking-tight">
          {formatMoney(currentValue(asset), currency)}
        </span>
        <ChevronRight className="icon-quiet h-3.5 w-3.5" />
      </div>
    </Link>
  );
}

function AddAssetDialog({
  open,
  onOpenChange,
  api,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  api: ReturnType<typeof useNetWorth>;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<string>("Savings Account");
  const [customType, setCustomType] = useState("");
  const [value, setValue] = useState("");
  const [recurringAmount, setRecurringAmount] = useState("");
  const [day, setDay] = useState("5");

  const reset = () => {
    setName("");
    setType("Savings Account");
    setCustomType("");
    setValue("");
    setRecurringAmount("");
    setDay("5");
  };

  const submit = () => {
    const finalType = type === "__custom" ? customType.trim() || "Other" : type;
    if (!name.trim() && !finalType) return;
    const amount = Number(recurringAmount);
    api.addAsset({
      name: name.trim() || finalType,
      type: finalType,
      value: Number(value) || 0,
      recurring: amount
        ? { amount, day: Number(day) || 1, startMonth: monthKey() }
        : undefined,
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add asset</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="Type">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSET_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
                <SelectItem value="__custom">Custom…</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {type === "__custom" && (
            <Field label="Custom type">
              <Input
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                placeholder="e.g. Startup Equity"
              />
            </Field>
          )}
          <Field label="Name">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Index Portfolio"
            />
          </Field>
          <Field label="Current value">
            <Input
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="0"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Monthly contribution">
              <Input
                inputMode="decimal"
                value={recurringAmount}
                onChange={(e) => setRecurringAmount(e.target.value)}
                placeholder="Optional"
              />
            </Field>
            <Field label="Day">
              <Input
                inputMode="numeric"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit}>Add asset</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MonthlyUpdateDialog({
  open,
  onOpenChange,
  api,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  api: ReturnType<typeof useNetWorth>;
}) {
  const month = monthKey();
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, string>>({});

  const rows = useMemo(
    () =>
      api.assets.map((a) => {
        const entry = a.entries.find((e) => e.month === month);
        return {
          asset: a,
          suggested: entry?.value ?? currentValue(a),
          contribution: entry?.contribution ?? a.recurring?.amount,
          pending: entry?.pending ?? true,
        };
      }),
    [api.assets, month],
  );

  const confirmAll = () => {
    for (const r of rows) {
      if (checked[r.asset.id] === false) continue;
      const raw = values[r.asset.id];
      api.upsertEntry(r.asset.id, month, {
        value: raw !== undefined && raw !== "" ? Number(raw) : r.suggested,
        contribution: r.contribution,
        pending: false,
      });
    }
    setValues({});
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{formatMonthKey(month)} update</DialogTitle>
        </DialogHeader>
        <div className="max-h-[50vh] space-y-1 overflow-y-auto">
          {rows.map((r) => {
            const isOn = checked[r.asset.id] !== false;
            return (
              <div
                key={r.asset.id}
                className="flex items-center gap-3 rounded-xl px-1 py-2"
              >
                <button
                  type="button"
                  aria-pressed={isOn}
                  onClick={() =>
                    setChecked((c) => ({ ...c, [r.asset.id]: !isOn }))
                  }
                  className={`tap flex size-5 shrink-0 items-center justify-center rounded-md border text-[11px] transition-colors duration-300 ease-out ${
                    isOn
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-transparent"
                  }`}
                >
                  ✓
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.asset.name}</p>
                  {r.contribution ? (
                    <p className="text-[11px] text-muted-foreground/70">
                      Contribution {r.contribution}
                    </p>
                  ) : null}
                </div>
                <Input
                  inputMode="decimal"
                  disabled={!isOn}
                  className="h-8 w-28 text-right"
                  value={values[r.asset.id] ?? String(r.suggested)}
                  onChange={(e) =>
                    setValues((v) => ({ ...v, [r.asset.id]: e.target.value }))
                  }
                />
              </div>
            );
          })}
          {rows.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground/70">
              No assets to update.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={confirmAll} disabled={rows.length === 0}>
            Confirm all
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