# StockRoom

An offline-capable inventory web app (PWA) in plain JavaScript with IndexedDB.

Personal project, 2026.

## Features
- Products with reorder levels and low-stock flags
- Stock calculated from a movement ledger, never allowed below zero
- Search, CSV export, JSON backup and restore
- Installable and works offline when hosted over HTTPS (for example GitHub Pages)

## Test
    node --test tests/*.test.js

## Limitations
Data stays in one browser on one device. There are no user accounts.
