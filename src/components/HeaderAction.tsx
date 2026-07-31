import type { LucideIcon } from "lucide-react";

export function HeaderAction({
  icon: Icon,
  label,
  onClick,
  variant = "primary",
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  variant?: "primary" | "quiet";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tap inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium tracking-tight transition-colors duration-300 ease-out ${
        variant === "primary"
          ? "bg-primary text-primary-foreground hover:bg-primary/90"
          : "border border-border bg-muted/25 text-muted-foreground hover:bg-accent/60 hover:text-foreground"
      }`}
    >
      <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
      {label}
    </button>
  );
}