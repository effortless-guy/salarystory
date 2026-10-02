<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules

- All app data lives in browser localStorage under `pft.*` keys; there is no database or accounts. Backup/restore (file and Google Drive) serializes those keys via `src/lib/backup.ts` — any new module key must be added to `MODULE_KEYS` there so backups stay complete.
- Google Drive backup calls go through the connector gateway from server functions in `src/lib/drive.functions.ts` (linked App connector, `GOOGLE_DRIVE_API_KEY` + `LOVABLE_API_KEY` read inside handlers). The browser builds/validates backup JSON; the server only moves bytes.
- Offline support uses `vite-plugin-pwa` (generateSW → `dist/client/sw.js`) registered only via the guarded `src/lib/register-sw.ts` (never in dev, iframes, or Lovable previews). HTML navigations are NetworkFirst; same-origin hashed assets and Google Fonts are cached.
