export type MetricTone = "default" | "positive" | "negative" | "muted";

export type Metric = {
  label: string;
  value: string;
  tone?: MetricTone;
  onClick?: () => void;
};

const toneClass: Record<MetricTone, string> = {
  default: "text-foreground",
  positive: "text-emerald-600 dark:text-emerald-400",
  negative: "text-rose-600 dark:text-rose-400",
  muted: "text-muted-foreground",
};

export function SummaryMetrics({
  left,
  right,
  className = "",
}: {
  left: Metric;
  right: Metric;
  className?: string;
}) {
  return (
    <div
      className={`flex w-full items-start justify-between gap-6 rounded-2xl border border-border bg-muted/25 px-4 py-3 ${className}`}
    >
      <MetricCell metric={left} align="left" />
      <MetricCell metric={right} align="right" />
    </div>
  );
}

function MetricCell({
  metric,
  align,
}: {
  metric: Metric;
  align: "left" | "right";
}) {
  const alignment = align === "left" ? "text-left items-start" : "text-right items-end";
  const content = (
    <>
      <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
        {metric.label}
      </span>
      <span
        className={`num mt-1.5 text-[17px] font-semibold leading-none tracking-tight ${
          toneClass[metric.tone ?? "default"]
        }`}
      >
        {metric.value}
      </span>
    </>
  );

  if (metric.onClick) {
    return (
      <button
        type="button"
        onClick={metric.onClick}
        className={`tap flex min-w-0 flex-1 flex-col ${alignment} rounded-lg`}
      >
        {content}
      </button>
    );
  }
  return <div className={`flex min-w-0 flex-1 flex-col ${alignment}`}>{content}</div>;
}