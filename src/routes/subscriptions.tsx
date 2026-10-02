import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Trash2, Pencil, Check, X, Plus, Star } from "lucide-react";
import {
  useSubscriptions,
  useSettings,
  monthlyEquivalent,
  nextRenewal,
  formatMoney,
  type BillingCycle,
  type Subscription,
} from "../lib/finance-store";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { HeaderAction } from "../components/HeaderAction";

export const Route = createFileRoute("/subscriptions")({
  head: () => ({
    meta: [
      { title: "Subscriptions — Personal Finance" },
      { name: "description", content: "Track subscriptions with monthly-normalized costs." },
      { property: "og:title", content: "Subscriptions — Personal Finance" },
      { property: "og:description", content: "Track subscriptions with monthly-normalized costs." },
    ],
  }),
  component: SubscriptionsPage,
});

const CYCLE_LABEL: Record<BillingCycle, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  semiannual: "Semi-annual",
  yearly: "Yearly",
};

function SubscriptionsPage() {
  const { subs, add, update, remove, hydrated } = useSubscriptions();
  const { settings } = useSettings();
  const [adding, setAdding] = useState(false);

  const total = useMemo(
    () => subs.reduce((sum, s) => sum + monthlyEquivalent(s), 0),
    [subs],
  );

  if (!hydrated) return <div className="p-6 text-muted-foreground">Loading…</div>;

  return (
    <div>
      <header className="sticky top-0 z-10 bg-background/85 px-5 pt-8 pb-5 backdrop-blur-md">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold leading-none tracking-tight">
            Subscriptions
          </h1>
          <HeaderAction icon={Plus} label="Add Subscription" onClick={() => setAdding(true)} />
        </div>
        {(() => {
          const showWeekly = settings.showWeeklyTotal !== false;
          const showYearly = settings.showYearlyTotal !== false;
          return (
            <div className="grid grid-cols-3 items-end gap-3 rounded-2xl border border-border bg-muted/25 px-4 py-3">
              <div className="text-left">
                {showWeekly && (
                  <>
                    <span className="mb-0.5 block text-[9px] font-medium uppercase tracking-widest text-muted-foreground/70">
                      Weekly
                    </span>
                    <span className="num text-sm font-medium text-muted-foreground">
                      {formatMoney((total * 12) / 52, settings.currency)}
                    </span>
                  </>
                )}
              </div>
              <div className="text-center">
                <span className="mb-0.5 block text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                  Monthly
                </span>
                <span className="num text-2xl font-semibold tracking-tight">
                  {formatMoney(total, settings.currency)}
                </span>
              </div>
              <div className="text-right">
                {showYearly && (
                  <>
                    <span className="mb-0.5 block text-[9px] font-medium uppercase tracking-widest text-muted-foreground/70">
                      Yearly
                    </span>
                    <span className="num text-sm font-medium text-muted-foreground">
                      {formatMoney(total * 12, settings.currency)}
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })()}
      </header>

      <main className="px-5 pb-16 pt-1">
        <ul className="space-y-3">
          {subs.map((s) => (
            <SubRow
              key={s.id}
              sub={s}
              currency={settings.currency}
              onUpdate={(patch) => update(s.id, patch)}
              onRemove={() => remove(s.id)}
            />
          ))}
        </ul>
      </main>

      <NewSubDialog
        open={adding}
        onOpenChange={setAdding}
        currency={settings.currency}
        onSave={(sub) => {
          add(sub);
          setAdding(false);
        }}
      />
    </div>
  );
}

function SubRow({
  sub,
  currency,
  onUpdate,
  onRemove,
}: {
  sub: Subscription;
  currency: string;
  onUpdate: (patch: Partial<Subscription>) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(sub.name);
  const [price, setPrice] = useState(String(sub.price));
  const [cycle, setCycle] = useState<BillingCycle>(sub.cycle);
  const [lastPaid, setLastPaid] = useState(sub.lastPaid ?? "");
  const [notes, setNotes] = useState(sub.notes ?? "");

  const monthly = monthlyEquivalent(sub);
  const renewal = nextRenewal({ ...sub });

  if (editing) {
    return (
      <li className="space-y-2 rounded-2xl border border-border bg-muted/25 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} className="h-8 flex-1" />
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            aria-label="Save subscription"
            onClick={() => {
              const p = parseFloat(price);
              if (name.trim() && !Number.isNaN(p)) {
                onUpdate({
                  name: name.trim(),
                  price: p,
                  cycle,
                  lastPaid: lastPaid || undefined,
                  notes: notes.trim() || undefined,
                });
                setEditing(false);
              }
            }}
          >
            <Check className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            aria-label="Delete subscription"
            onClick={onRemove}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            aria-label="Cancel editing"
            onClick={() => setEditing(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            inputMode="decimal"
            className="h-8 w-24 text-right"
          />
          <Select value={cycle} onValueChange={(v) => setCycle(v as BillingCycle)}>
            <SelectTrigger className="h-8 flex-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              {(Object.keys(CYCLE_LABEL) as BillingCycle[]).map((c) => (
                <SelectItem key={c} value={c}>{CYCLE_LABEL[c]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Last payment
          </Label>
          <Input
            type="date"
            value={lastPaid}
            onChange={(e) => setLastPaid(e.target.value)}
            className="h-8"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Notes
          </Label>
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Account hint, renewal caveat…"
            className="h-8"
          />
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-muted/25 px-4 py-3.5">
      <button
        onClick={() => setEditing(true)}
        className="tap min-w-0 flex-1 text-left"
      >
        <p className="flex items-center gap-1.5 truncate text-[15px] font-semibold leading-tight tracking-tight">
          <span className="truncate">{sub.name}</span>
          {sub.notes && (
            <Star
              className="h-3 w-3 shrink-0 fill-amber-400/80 text-amber-400/80"
              aria-label="Has notes"
            />
          )}
        </p>
        <p className="num mt-1 text-[11px] leading-tight text-muted-foreground/80">
          {formatMoney(sub.price, currency)} · {CYCLE_LABEL[sub.cycle]}
        </p>
        {sub.notes && (
          <p className="mt-1 truncate text-[11px] leading-tight text-muted-foreground/60">
            {sub.notes}
          </p>
        )}
      </button>
      <button
        onClick={() => setEditing(true)}
        className="tap shrink-0 text-right"
      >
        <p className="flex items-baseline justify-end gap-1 leading-tight">
          <span className="num text-[15px] font-semibold tracking-tight">
            {formatMoney(monthly, currency)}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground/60">
            /mo
          </span>
        </p>
        <p className="num mt-1 text-[11px] leading-tight text-muted-foreground/60">
          Next: {renewal ? formatRenewalShort(renewal) : "--"}
        </p>
      </button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Edit subscription"
        className="icon-quiet tap -mr-1.5 h-7 w-7 shrink-0 hover:bg-accent/60"
        onClick={() => setEditing(true)}
      >
        <Pencil className="h-3 w-3" />
      </Button>
    </li>
  );
}

function formatRenewalShort(date: Date) {
  return date.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
}

function NewSubDialog({
  open,
  onOpenChange,
  currency,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currency: string;
  onSave: (s: Omit<Subscription, "id">) => void;
}) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [lastPaid, setLastPaid] = useState("");
  const [notes, setNotes] = useState("");

  const reset = () => {
    setName("");
    setPrice("");
    setCycle("monthly");
    setLastPaid("");
    setNotes("");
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
          <DialogTitle>New subscription</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">Name</Label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Service name"
            />
          </div>
          <div className="flex gap-3">
            <div className="w-28 space-y-1.5">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Price</Label>
              <Input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={`${currency}0.00`}
                inputMode="decimal"
                className="text-right"
              />
            </div>
            <div className="flex-1 space-y-1.5">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Cycle</Label>
              <Select value={cycle} onValueChange={(v) => setCycle(v as BillingCycle)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(CYCLE_LABEL) as BillingCycle[]).map((c) => (
                    <SelectItem key={c} value={c}>{CYCLE_LABEL[c]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">
              Last payment
            </Label>
            <Input
              type="date"
              value={lastPaid}
              onChange={(e) => setLastPaid(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">Notes</Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Account hint, renewal caveat…"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() => {
              const p = parseFloat(price);
              if (name.trim() && !Number.isNaN(p)) {
                onSave({
                  name: name.trim(),
                  price: p,
                  cycle,
                  lastPaid: lastPaid || undefined,
                  notes: notes.trim() || undefined,
                });
                reset();
              }
            }}
          >
            Add subscription
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}