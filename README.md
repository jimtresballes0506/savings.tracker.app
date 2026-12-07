# Savings Tracker

An offline-first mobile app built with **React Native + Expo** for tracking savings goals and everyday income and expenses. All data stays on the phone in a local **SQLite** database — no account or internet connection needed.

## Features

- **Savings goals** — create goals with a title, target amount and category, and see progress toward each one.
- **Deposits and withdrawals** — log contributions to a goal; each one is saved as a transaction and the goal balance updates automatically.
- **Income & expenses** — record general cash flow items with a category.
- **Summary header** — net cash-flow balance (green when positive, red when negative), total income, total expenses and the total held across goals.
- **Philippine peso formatting** using `Intl.NumberFormat('en-PH', { currency: 'PHP' })`.

## How the data is stored

`database/db.js` creates three tables with `expo-sqlite`:

| Table | Purpose |
| --- | --- |
| `goals` | Savings goals with target and current amount |
| `transactions` | Deposits/withdrawals linked to a goal (`ON DELETE CASCADE`) |
| `cash_flow` | General income and expense records |

Every write uses prepared statements, and adding a goal transaction runs inside a database transaction (`BEGIN` / `COMMIT`, with rollback on error) so the log and the goal balance never get out of sync.

## Tech stack

React Native 0.86, React 19, Expo SDK 57, expo-sqlite, react-native-safe-area-context.

## Running locally

Requirements: Node.js and the **Expo Go** app on your phone (or an Android/iOS emulator).

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `a` for Android / `i` for iOS in the terminal.

## Project structure

```
App.js            Screens, tabs and modals
database/db.js    SQLite schema and data functions
index.js          App entry point
app.json          Expo configuration
assets/           App icons and splash screen
```

## Possible next steps

- Block withdrawals larger than a goal's current balance.
- Charts for monthly income vs. expenses.
- Export data to CSV.

## License

[MIT](LICENSE) © Jim Tresballes
