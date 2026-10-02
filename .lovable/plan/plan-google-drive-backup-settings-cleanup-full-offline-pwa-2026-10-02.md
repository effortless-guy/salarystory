# Plan: Google Drive backup, settings cleanup, full offline PWA

## 1. Remove the Reminders section from Settings

The reminder system is being dropped as requested.

- Remove the "App" section (Reminders toggle + "Remind me" selector) from the Settings page.
- Delete the reminder engine entirely: `src/components/Reminders.tsx`, `src/lib/notifications.ts`, and its test file.
- Remove the `<Reminders />` mount from the root layout and the now-unused `notifications` / `reminderLeadDays` settings fields.
- The Install banner stays as-is.

## 2. Google Drive backup & restore (per-user, plain JSON)

Each user connects their own Google account inside the app; backups go to their own Drive. Files are plain JSON — the same format the existing Backup button produces, so a Drive backup can also be downloaded and restored manually and vice versa.

**Settings → Data section gains a "Google Drive" block:**

- **Not connected:** a "Connect Google Drive" button that opens Google's sign-in/consent screen.
- **Connected:** shows the connected account, plus two stacked buttons — "Back up to Drive" (primary) and "Restore from Drive" (outlined) — and a quiet "Disconnect" link.
- **Back up:** uploads the full backup JSON (salary, subscriptions, Khata, net worth, settings — same as the existing export) into a "Personal Finance Backups" folder in the user's Drive, named `personal-finance-backup-YYYY-MM-DD-HHmm.json`.
- **Restore:** lists previous backups from that folder (name + date), the user picks one, confirms, the file is downloaded, validated with the existing backup parser, and applied — same exact-restore behavior as file restore.
- The existing local Backup / Restore file buttons remain untouched.
- Drive actions require network: when offline they're disabled with a short "Needs internet" note.

## 3. Fully offline-capable PWA

Offline support already exists (service worker generated at build time, registered only in the published app). This step hardens and verifies it:

- Add caching for the Google Fonts stylesheet and font files so typography renders correctly offline after the first visit.
- Confirm every screen (Salary, Subscriptions, Khata, Net Worth, Settings) works with no network: all data is already stored on the device, so the app remains fully usable — adding spends, editing assets, monthly updates, local backup/restore all work offline.
- Drive backup is the only feature that needs internet; it degrades gracefully (disabled buttons with a note).
- Verify with an offline browser test: load the app, cut the network, navigate all tabs, add a transaction, reload — everything persists.

## Technical details

- **Per-user Google sign-in:** uses Lovable's Google Drive App User Connector (`google_drive`). Linking it to the project opens a setup card where you pick or create the OAuth client; the app then redirects each user through Google's consent screen (scope: `drive.file` — access only to files the app creates, not the whole Drive).
- **Drive API calls** go through the connector gateway from server functions (`src/lib/drive.functions.ts`): create folder, upload file (multipart), list backups, download file. The user's OAuth token is handled by the gateway — no tokens stored in the app.
- **Offline fonts:** add two `runtimeCaching` entries in `vite.config.ts` (StaleWhileRevalidate for `fonts.googleapis.com`, CacheFirst for `fonts.gstatic.com`).
- **Tests:** remove `notifications.test.ts`; add tests for the Drive backup filename/folder helpers and keep the 23 backup tests green.
- No new database, no Lovable Cloud needed — data stays on the device, Drive holds only the backups the user explicitly uploads.
