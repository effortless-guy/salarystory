import { useSettings, useSubscriptions } from "../lib/finance-store";
import { useNetWorth } from "../lib/networth-store";
import { getLeadDays, useReminders } from "../lib/notifications";

/** Headless: runs the local reminder engine for the whole app. */
export function Reminders() {
  const { settings, hydrated } = useSettings();
  const { subs, hydrated: subsReady } = useSubscriptions();
  const { assets, hydrated: nwReady } = useNetWorth();

  useReminders({
    enabled: hydrated && settings.notifications !== false,
    leadDays: getLeadDays(settings),
    currency: settings.currency,
    subs,
    assets,
    ready: hydrated && subsReady && nwReady,
  });

  return null;
}
