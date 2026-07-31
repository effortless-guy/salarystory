import { useEffect, useState } from "react";
import { Smartphone, X } from "lucide-react";
import { useInstallPrompt } from "../lib/use-install-prompt";

const DISMISS_KEY = "pft.installBannerDismissed";

/**
 * Small dismissible banner shown only when the browser reports the app is
 * installable (beforeinstallprompt). Hidden forever once installed or dismissed.
 */
export function InstallBanner() {
  const { available, installed, promptInstall } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
  }, []);

  if (!available || installed || dismissed) return null;

  const dismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <div className="mx-5 mt-4 flex items-center gap-3 rounded-2xl border border-border bg-muted/25 px-4 py-3">
      <Smartphone className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-tight">Install app</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground/70">Add it to your home screen</p>
      </div>
      <button
        type="button"
        onClick={() => {
          void promptInstall().then(() => setDismissed(true));
        }}
        className="tap inline-flex h-8 shrink-0 items-center rounded-full bg-primary px-3 text-[12px] font-medium text-primary-foreground transition-colors duration-300 ease-out hover:bg-primary/90"
      >
        Install
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="tap shrink-0 rounded-full p-1 text-muted-foreground/60 transition-colors hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
