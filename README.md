# Fairway Pot — Friendly Golf Wager Tracker

An iOS-friendly Progressive Web App (PWA) built with React, Vite, and TypeScript for tracking friendly golf wagers completely offline on the course.

**Live App:** https://cherylhohew.github.io/golf-wager-tracker/

## Features
- **On-Device Persistence:** Remembers saved player profiles, active mid-round scores, past round history, and settlement status in browser storage (`localStorage`), plus one-tap **JSON Export / Restore** backups.
- **Hole-by-Hole Scoring:** Supports 9, 18, or custom hole counts (1–36), optional Par tracking, thumb-friendly `− / +` steppers, and a full horizontal scorecard view.
- **Weighted Buy-In Pot & Tie Splitting:** Configurable buy-in and editable 1st/2nd/3rd+ payout weights (with smart defaults by group size). Ties automatically combine and split the occupied placement weights evenly.
- **Simplified Settlements & Running Ledger:** Calculates minimum "who pays whom" transfers, tracks **Paid / Unpaid** settlements, and maintains lifetime net `+/-`, win totals, and **head-to-head** records.
- **iOS Home Screen Ready:** Standalone full-screen mode, custom Clubhouse Modern app icon, safe-area insets, and offline Service Worker caching.

## Add to iPhone Home Screen
1. Open https://cherylhohew.github.io/golf-wager-tracker/ in **Safari** on iOS.
2. Tap the **Share** button.
3. Tap **Add to Home Screen**.

## Local Development
```bash
npm install
npm run dev
```

Run tests and production build:
```bash
npx vitest run
npm run build
```
