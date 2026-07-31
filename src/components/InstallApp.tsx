import { useState } from "react";
import { Share, Plus, Smartphone, X } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { useInstallPrompt } from "../lib/use-install-prompt";

function IOSDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle>Add to Home Screen</DialogTitle>
          <DialogDescription>
            Install Personal Finance for a full-screen, app-like experience.
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-3 text-sm text-muted-foreground">
          <li className="flex items-center gap-3">
            <Share className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            Tap the Share button in your browser toolbar
          </li>
          <li className="flex items-center gap-3">
            <Plus className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            Choose “Add to Home Screen”
          </li>
          <li className="flex items-center gap-3">
            <Smartphone className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            Open Personal Finance from your home screen
          </li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}

/** Full-width install button, used in Settings. */
export function InstallAppButton() {
  const { available, installed, isIOS, promptInstall } = useInstallPrompt();
  const [showIOS, setShowIOS] = useState(false);

  if (installed) {
    return (
      <p className="px-4 py-3.5 text-[11px] text-muted-foreground/70">
        Personal Finance is installed on this device.
      </p>
    );
  }

  return (
    <div className="space-y-3 px-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">Install app</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground/70">
          Add Personal Finance to your home screen for a full-screen experience
        </p>
      </div>
      <Button
        className="tap h-11 w-full rounded-xl"
        onClick={() => (available ? void promptInstall() : setShowIOS(true))}
      >
        <Smartphone className="h-4 w-4" />
        Install app
      </Button>
      <IOSDialog open={showIOS} onOpenChange={setShowIOS} />
    </div>
  );
}

const DISMISS_KEY = "pft.installBannerDismissed";

/** Subtle dismissible banner shown near the top of the app. */
export function InstallBanner() {
  const { available, installed, isIOS, promptInstall } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  });
  const [showIOS, setShowIOS] = useState(false);

  if (installed || dismissed || (!available && !isIOS)) return null;

  const dismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <div className="mx-5 mt-4 flex items-center gap-3 rounded-2xl border border-border bg-muted/25 px-4 py-3">
      <Smartphone className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-tight">Install Personal Finance</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground/70">
          Add it to your home screen
        </p>
      </div>
      <button
        type="button"
        onClick={() => (available ? void promptInstall() : setShowIOS(true))}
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
      <IOSDialog open={showIOS} onOpenChange={setShowIOS} />
    </div>
  );
}