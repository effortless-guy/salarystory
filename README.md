# Personal Finance

A private, offline-first personal finance tracker: monthly salary and spends, subscriptions, khata (lend/borrow), and net worth.

All data is stored locally in your browser (`localStorage`). Nothing is sent to a server — the only way data leaves the device is the manual Backup export in Settings.

## Features

- **Salary** — monthly income, categories, transactions, spend vs remaining
- **Subscriptions** — billing cycles, monthly equivalent, next renewal
- **Khata** — people you owe / who owe you
- **Net worth** — assets with monthly history and recurring contributions
- **Reminders** — local notifications before renewals and due dates
- **Backup & restore** — versioned JSON export/import
- **Installable PWA** — home-screen install and offline support

## Development

```sh
npm i
npm run dev
```

## Stack

TanStack Start · React · TypeScript · Tailwind CSS
