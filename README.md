# Personal Finance

A private, offline-first personal finance tracker: monthly salary and spends, subscriptions, khata (lend/borrow), and net worth.

All data is stored locally in your browser (`localStorage`). Nothing is sent to a server — the only ways data leaves the device are the manual Backup export and the optional Google Drive backup in Settings.

## Features

- **Salary** — monthly income, categories, transactions, spend vs remaining
- **Subscriptions** — billing cycles, monthly equivalent, next renewal, per-subscription notes
- **Khata** — people you owe / who owe you
- **Net worth** — assets with monthly history and recurring contributions
- **Backup & restore** — versioned JSON export/import, optionally to Google Drive
- **Installable PWA** — home-screen install and full offline support
- **Themes & currencies** — light/dark mode, INR (default) and 9 other currencies

## Stack

TanStack Start · React 19 · TypeScript · Tailwind CSS v4 · vite-plugin-pwa

---

## Fork this repository

1. Open the repository on GitHub and click **Fork** (top-right). This creates a copy under your own account.
2. Clone your fork:

   ```sh
   git clone https://github.com/<your-username>/<repo-name>.git
   cd <repo-name>
   ```

3. (Optional) Keep the original as `upstream` so you can pull future updates:

   ```sh
   git remote add upstream https://github.com/<original-owner>/<repo-name>.git
   git fetch upstream
   git merge upstream/main   # or: git rebase upstream/main
   ```

## Run it locally

Prerequisites: [Node.js 20+](https://nodejs.org) or [Bun](https://bun.sh).

```sh
# install dependencies (pick one)
bun install
npm install

# start the dev server
bun run dev
npm run dev
```

Open http://localhost:8080 — the app is fully functional locally with no accounts or API keys.

### Other commands

```sh
bun run build      # production build (outputs dist/, including the service worker)
bunx vitest run    # run the test suite
npx tsgo --noEmit  # typecheck
```

## Host it on GitHub

The app code lives on GitHub like any repository — push your fork and it's hosted:

```sh
git add .
git commit -m "My changes"
git push origin main
```

**A note on GitHub Pages:** GitHub Pages only serves static files, while this app uses a small server runtime (TanStack Start) for SSR and the Google Drive backup calls. It therefore cannot be served from GitHub Pages directly. To run a live copy, use one of:

- **Lovable** — open the project in Lovable and click **Publish** (simplest; this is how the app was built).
- **Any Node/edge host** (Cloudflare Workers/Pages, Vercel, Netlify, a VPS) — run `bun run build` and deploy the `dist/` output per the host's TanStack Start guide.

If you only need the app for yourself, running it locally or publishing from Lovable is the intended path.

## Optional: Google Drive backup

Backup/restore to a file works out of the box. The **Google Drive** buttons in Settings require a Google Drive connection configured in the hosting environment (a `GOOGLE_DRIVE_API_KEY` and `LOVABLE_API_KEY` provided by Lovable's connector). Without them, those buttons stay disabled and everything else works normally.

## Privacy

- No accounts, no analytics, no tracking.
- Data lives in your browser's local storage under `pft.*` keys.
- Export everything anytime from **Settings → Data → Backup**.
