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

    const out = setTimeout(() => setPhase("out"), 1100);
    const done = setTimeout(() => setPhase("done"), 1500);
    return () => {
      clearTimeout(out);
      clearTimeout(done);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background transition-opacity duration-400 ease-out motion-reduce:transition-none"
      style={{ opacity: phase === "out" ? 0 : 1 }}
    >
      <div className="flex flex-col items-center gap-5 animate-fade-in motion-reduce:animate-none">
        <div className="relative h-14 w-14">
          {/* static faint ring */}
          <div className="absolute inset-0 rounded-full border border-border" />
          {/* rotating arc */}
          <div
            className="absolute inset-0 rounded-full border border-transparent border-t-foreground/70 motion-reduce:animate-none"
            style={{ animation: "spin 1.4s cubic-bezier(0.45,0,0.25,1) infinite" }}
          />
          {/* orbiting dot */}
          <div
            className="absolute inset-0 motion-reduce:animate-none"
            style={{ animation: "spin 2.8s linear infinite" }}
          >
            <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" />
          </div>
          {/* center mark */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="h-1.5 w-1.5 rounded-full bg-foreground/30" />
          </div>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
          Personal Finance
        </span>
      </div>
    </div>
  );
}