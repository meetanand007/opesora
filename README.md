# Opesora

A student-first money management app prototype with a graphite-and-gold visual system.

## Run locally

```bash
npm install
npm run dev
```

## Current prototype

- Responsive dashboard and mobile layout
- Add expense flow with browser-local persistence
- Monthly budget adjustment
- Safe-to-spend estimate based on a simple 30-day month
- Searchable recent activity
- Group split and budget navigation placeholders

## Important limitations

This is currently a front-end demo. Expenses and budget values are stored in the current browser's local storage only. There is no authentication, Supabase connection, bank/UPI integration, payment transfer, or live AI assistant in this starter. Demo figures are not bank data.

## Planned next steps

1. Connect authentication and owner-scoped Supabase data.
2. Replace browser-only persistence with secure database operations.
3. Add tested group expense and share calculations (without transferring money).
4. Integrate grounded Indian financial education content into the assistant.
5. Evaluate regulated Account Aggregator partners before any bank-data integration. Never collect bank passwords, UPI PINs, or OTPs.