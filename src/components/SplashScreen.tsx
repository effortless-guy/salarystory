import { useEffect, useState } from "react";

/**
 * Lightweight launch splash. Renders as an overlay above the already-mounted
 * app (so it never delays loading) and fades itself out after ~850ms.
 */
export function SplashScreen() {
  const [phase, setPhase] = useState<"in" | "out" | "done">("in");

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      const t = setTimeout(() => setPhase("done"), 400);
      return () => clearTimeout(t);
    }

    const out = setTimeout(() => setPhase("out"), 600);
    const done = setTimeout(() => setPhase("done"), 900);
    return () => {
      clearTimeout(out);
      clearTimeout(done);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background transition-opacity duration-300 ease-out motion-reduce:transition-none"
      style={{ opacity: phase === "out" ? 0 : 1 }}
    >
      <div className="flex flex-col items-center gap-4 animate-fade-in motion-reduce:animate-none">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-muted/40">
          <svg
            viewBox="0 0 24 24"
            className="h-7 w-7 text-foreground"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19v16H6.5A2.5 2.5 0 0 1 4 17.5z" />
            <path d="M8 8.5h7M8 12h7M8 15.5h4" />
          </svg>
        </div>
        <span className="text-sm font-semibold uppercase tracking-[0.28em] text-muted-foreground">
          Ledger
        </span>
      </div>
    </div>
  );
}