import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronDown, Plus, Trash2, Pencil, Check, X, FolderPlus, Copy } from "lucide-react";
import {
  useSalary,
  useSettings,
  formatMoney,
  MONTH_NAMES,
  type Category,
} from "../lib/finance-store";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../components/ui/popover";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { getCategoryIcon } from "../lib/category-icons";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Salary — Ledger" },
      { name: "description", content: "Track monthly income and expenses by category." },
      { property: "og:title", content: "Salary — Ledger" },
      { property: "og:description", content: "Track monthly income and expenses by category." },
    ],
  }),
  component: SalaryPage,
});

function SalaryPage() {
  const s = useSalary();
  const { settings } = useSettings();
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [salaryOpen, setSalaryOpen] = useState(false);
  const [salaryInput, setSalaryInput] = useState("");
  const income = s.currentMonth.income;

  const monthTotal = useMemo(
    () =>
      s.currentMonth.categories.reduce(
        (sum, c) => sum + c.transactions.reduce((a, t) => a + t.amount, 0),
        0,
      ),
    [s.currentMonth],
  );

  if (!s.hydrated) return <div className="p-6 text-muted-foreground">Loading…</div>;

  return (
    <div>
      <header className="sticky top-0 z-10 bg-background/85 px-5 pt-8 pb-5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-4">
          <PeriodPicker
            year={s.year}
            month={s.month}
            years={s.years}
            months={s.months}
            onMonthChange={(m) => {
              s.ensureYearMonth(s.year, m);
              s.setMonth(m);
            }}
            onYearChange={s.setYear}
            onAddYear={s.addYear}
          />
          <div className="-mr-1 flex shrink-0 items-center gap-1">
            <ImportTemplate onImport={s.importMonthTemplate} data={s.data} currentY={s.year} />
            <button
              type="button"
              aria-label="Add category"
              onClick={() => setAddCatOpen(true)}
              className="tap flex size-9 items-center justify-center rounded-full border border-border bg-muted/25 text-foreground transition-colors duration-300 ease-out hover:bg-accent/60"
            >
              <Plus className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSalaryOpen(true)}
          className="tap mt-2.5 -ml-1 flex items-baseline gap-2 rounded-lg px-1 py-0.5 text-left hover:bg-accent/50"
        >
          <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            Salary
          </span>
          <span className="num text-sm font-medium">
            {income === undefined ? "Set salary" : formatMoney(income, settings.currency)}
          </span>
          <Pencil className="icon-quiet h-3 w-3" />
        </button>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-muted/25 px-4 py-3">
            <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              Spend
            </p>
            <p className="num mt-1.5 text-xl font-semibold tracking-tight">
              {formatMoney(monthTotal, settings.currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSalaryOpen(true)}
            className="tap rounded-2xl border border-border bg-muted/25 px-4 py-3 text-left hover:bg-accent/50"
          >
            <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              Remaining
            </p>
            <p className="num mt-1.5 text-xl font-semibold tracking-tight">
              {income === undefined
                ? "--"
                : formatMoney(income - monthTotal, settings.currency)}
            </p>
          </button>
        </div>
      </header>

      <main className="space-y-3 px-5 pb-16 pt-1">
        {s.currentMonth.categories.map((c) => (
          <CategoryBlock key={c.id} category={c} currency={settings.currency} api={s} />
        ))}
      </main>

      <Dialog
        open={salaryOpen}
        onOpenChange={(v) => {
          if (v) setSalaryInput(income === undefined ? "" : String(income));
          setSalaryOpen(v);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Monthly salary</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">
              Amount
            </Label>
            <Input
              autoFocus
              inputMode="decimal"
              value={salaryInput}
              onChange={(e) => setSalaryInput(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                s.setIncome(undefined);
                setSalaryOpen(false);
              }}
            >
              Clear
            </Button>
            <Button
              onClick={() => {
                const v = parseFloat(salaryInput);
                s.setIncome(Number.isNaN(v) ? undefined : v);
                setSalaryOpen(false);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={addCatOpen}
        onOpenChange={(v) => {
          if (!v) setNewCatName("");
          setAddCatOpen(v);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New category</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">Name</Label>
            <Input
              autoFocus
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="e.g. Groceries"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAddCatOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (newCatName.trim()) {
                  s.addCategory(newCatName.trim());
                  setNewCatName("");
                  setAddCatOpen(false);
                }
              }}
            >
              Add category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoryBlock({
  category,
  currency,
  api,
}: {
  category: Category;
  currency: string;
  api: ReturnType<typeof useSalary>;
}) {
  const total = category.transactions.reduce((a, t) => a + t.amount, 0);
  const Icon = getCategoryIcon(category.name);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [addOpen, setAddOpen] = useState(false);
  const [txName, setTxName] = useState("");
  const [txAmount, setTxAmount] = useState("");

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-muted/25 px-4 py-3.5">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => !editing && api.toggleCategory(category.id)}
          className="tap group flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left"
        >
          <div className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors duration-300 ease-out group-hover:bg-accent/60">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <ChevronDown
              className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-background text-muted-foreground transition-transform duration-300 ease-out ${
                category.collapsed ? "-rotate-90" : "rotate-0"
              }`}
            />
          </div>
          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="flex items-center gap-1">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-7 w-40"
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (name.trim()) api.renameCategory(category.id, name.trim());
                    setEditing(false);
                  }}
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : (
              <>
                <h2 className="truncate text-[15px] font-semibold leading-tight tracking-tight">
                  {category.name}
                </h2>
                <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                  {category.transactions.length}{" "}
                  {category.transactions.length === 1 ? "transaction" : "transactions"}
                </p>
              </>
            )}
          </div>
        </button>
        <div className="flex shrink-0 items-center gap-0.5">
          <span className="money text-[15px] font-semibold tracking-tight">
            {formatMoney(total, currency)}
          </span>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Category options"
                className="icon-quiet tap h-7 w-7 hover:bg-accent/60"
              >
                <Pencil className="h-3 w-3" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-40 p-1">
              <button
                onClick={() => setEditing(true)}
                className="tap flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent/70"
              >
                <Pencil className="h-3.5 w-3.5" /> Rename
              </button>
              <button
                onClick={() => api.deleteCategory(category.id)}
                className="tap flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-destructive hover:bg-accent/70"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          category.collapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-0.5 border-t border-border pl-12 pr-[30px] pt-2">
          {category.transactions.map((t) => (
            <TransactionRow
              key={t.id}
              currency={currency}
              name={t.name}
              amount={t.amount}
              onSave={(name, amount) => api.updateTransaction(category.id, t.id, { name, amount })}
              onDelete={() => api.deleteTransaction(category.id, t.id)}
            />
          ))}

          {addOpen ? (
            <div className="flex min-h-11 items-center gap-2">
              <Input
                placeholder="Name"
                value={txName}
                onChange={(e) => setTxName(e.target.value)}
                className="h-8 flex-1"
                autoFocus
              />
              <Input
                placeholder="0.00"
                inputMode="decimal"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                className="h-8 w-24 text-right"
              />
              <Button
                size="icon"
                className="h-8 w-8"
                onClick={() => {
                  const a = parseFloat(txAmount);
                  if (txName.trim() && !Number.isNaN(a)) {
                    api.addTransaction(category.id, txName.trim(), a);
                    setTxName("");
                    setTxAmount("");
                    setAddOpen(false);
                  }
                }}
              >
                <Check className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <button
              onClick={() => setAddOpen(true)}
              className="tap flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3 w-3" /> Add transaction
            </button>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}

function TransactionRow({
  name,
  amount,
  currency,
  onSave,
  onDelete,
}: {
  name: string;
  amount: number;
  currency: string;
  onSave: (name: string, amount: number) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [n, setN] = useState(name);
  const [a, setA] = useState(String(amount));

  if (editing) {
    return (
      <div className="flex min-h-11 items-center gap-2">
        <Input value={n} onChange={(e) => setN(e.target.value)} className="h-8 flex-1" />
        <Input
          value={a}
          onChange={(e) => setA(e.target.value)}
          className="h-8 w-24 text-right"
          inputMode="decimal"
        />
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7"
          onClick={() => {
            const num = parseFloat(a);
            if (n.trim() && !Number.isNaN(num)) {
              onSave(n.trim(), num);
              setEditing(false);
            }
          }}
        >
          <Check className="h-3.5 w-3.5" />
        </Button>
        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onDelete}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }
  return (
    <button
      onClick={() => setEditing(true)}
      className="tap -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-4 rounded-lg px-2 py-1.5 text-left hover:bg-accent/50"
    >
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{name}</span>
      <span className="money shrink-0 text-sm text-foreground/80">
        {formatMoney(amount, currency)}
      </span>
    </button>
  );
}

function PeriodPicker({
  year,
  month,
  years,
  months,
  onMonthChange,
  onYearChange,
  onAddYear,
}: {
  year: string;
  month: string;
  years: string[];
  months: string[];
  onMonthChange: (m: string) => void;
  onYearChange: (y: string) => void;
  onAddYear: (y: string) => void;
}) {
  const [newYear, setNewYear] = useState("");
  const idx = parseInt(month, 10) - 1;
  const monthLabel = MONTH_NAMES[idx] ?? month;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="group flex items-center gap-2 text-left">
          <h1 className="text-2xl font-semibold leading-none tracking-tight">
            {monthLabel}{" "}
            <span className="text-muted-foreground/70">{year}</span>
          </h1>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-3">
        <div className="mb-2 flex items-center gap-1 overflow-x-auto">
          {years.map((y) => (
            <button
              key={y}
              onClick={() => onYearChange(y)}
              className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold tracking-wide transition-colors ${
                y === year
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
        <div className="mb-3 grid grid-cols-3 gap-1">
          {MONTH_NAMES.map((name, i) => {
            const mkey = String(i + 1).padStart(2, "0");
            const has = months.includes(mkey);
            return (
              <button
                key={mkey}
                onClick={() => onMonthChange(mkey)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                  mkey === month
                    ? "bg-primary text-primary-foreground"
                    : has
                      ? "hover:bg-accent"
                      : "text-muted-foreground hover:bg-accent"
                }`}
              >
                {name.slice(0, 3)}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1 border-t border-border pt-2">
          <Input
            placeholder="Add year"
            value={newYear}
            onChange={(e) => setNewYear(e.target.value)}
            className="h-8"
          />
          <Button
            size="icon"
            className="h-8 w-8"
            onClick={() => {
              if (/^\d{4}$/.test(newYear)) {
                onAddYear(newYear);
                setNewYear("");
              }
            }}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ImportTemplate({
  onImport,
  data,
  currentY,
}: {
  onImport: (y: string, m: string) => void;
  data: ReturnType<typeof useSalary>["data"];
  currentY: string;
}) {
  const [open, setOpen] = useState(false);
  const [y, setY] = useState(currentY);
  const [m, setM] = useState("");
  const years = Object.keys(data.years).sort();
  const months = data.years[y] ? Object.keys(data.years[y].months).sort() : [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Import month template"
          className="tap flex size-9 items-center justify-center rounded-full border border-transparent text-muted-foreground transition-colors duration-300 ease-out hover:bg-accent/60 hover:text-foreground"
        >
          <Copy className="h-[17px] w-[17px]" strokeWidth={1.75} />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Import month template</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">From year</Label>
            <Select value={y} onValueChange={setY}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {years.map((yy) => (
                  <SelectItem key={yy} value={yy}>{yy}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">From month</Label>
            <Select value={m} onValueChange={setM}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>
                {months.map((mm) => (
                  <SelectItem key={mm} value={mm}>{MONTH_NAMES[parseInt(mm, 10) - 1]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">
            Copies category structure & transactions into the currently selected month.
          </p>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              if (y && m) {
                onImport(y, m);
                setOpen(false);
              }
            }}
            disabled={!y || !m}
          >
            <FolderPlus className="mr-1.5 h-4 w-4" /> Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
