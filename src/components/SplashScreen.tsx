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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background transition-opacity duration-500 ease-out"
      style={{ opacity: phase === "out" ? 0 : 1 }}
    >
      <div
        className="flex flex-col items-center gap-6"
        style={{ animation: "splash-rise 420ms cubic-bezier(0.22,1,0.36,1) both" }}
      >
        {/* Rotating arc loader */}
        <svg
          viewBox="0 0 48 48"
          className="h-12 w-12"
          style={{ animation: "splash-spin 1.6s linear infinite" }}
        >
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-border"
          />
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="text-foreground"
            style={{
              transformOrigin: "center",
              animation: "splash-dash 1.4s cubic-bezier(0.45,0,0.25,1) infinite",
            }}
          />
        </svg>

        <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
          Personal Finance
        </span>
      </div>
    </div>
  );
}