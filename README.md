# Opesora

Opesora is a student-first personal finance workspace for tracking spending, planning budgets, and recording shared expenses. The interface uses a restrained graphite-and-gold visual system and INR formatting.

## Features

- Responsive dashboard with safe-to-spend guidance, monthly spending insights, and accessible mobile bottom navigation.
- Manual expense creation, editing, deletion, and transaction search.
- Private, browser-side CSV bank statement import with debit-only parsing, duplicate detection, preview, and explicit confirmation.
- Monthly and category budgets.
- Group expense splitting with paise-aware equal shares, net balances across multiple payers, and recorded settlements.
- Optional Supabase authentication and owner-scoped cloud storage.
- Financial education assistant with curated Indian financial guidance and explicit expense add/edit drafts, confirmation-gated expense deletion, monthly-budget drafts, and direct navigation commands for workspace sections.
- Browser-local demo mode when Supabase is not configured.


## Assistant commands

The assistant supports a small, explicit set of local workspace commands. Examples:

- `add expense lunch for ₹150 in food`: opens a prefilled expense form; the user must save it.
- `edit expense "Lunch at campus" to ₹150`: opens the matching expense editor; the user must save changes.
- `delete expense "Lunch at campus"`: asks for a native confirmation before deletion; cancelling keeps the expense.
- `set monthly budget to ₹12000`: prefills the overall monthly budget field; the user must save it.
- `set food budget to ₹2500`: prefills the Food category limit; the user must save it.
- `open transactions`, `show budgets`, `open group split`, or `open dashboard`: switches workspace sections.

Edit and delete commands require one exact, unique transaction title. Ambiguous matches are rejected. The assistant does not execute arbitrary code or accept bulk/destructive commands.

See [`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md) for the automated checks, manual authenticated verification steps, and current release gates.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

To enable cloud authentication and sync, create a `.env.local` file:

```bash
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Never put a Supabase service-role key or other server secret in a Vite environment variable. Variables prefixed with `VITE_` are exposed to the browser.

## Checks

```bash
npm test
npm run build
npm run test:build
npx playwright install chromium
npm run test:e2e
```

The build smoke check verifies the generated production HTML and referenced assets. Playwright runs desktop Chromium and Pixel 7-sized Chromium smoke tests against the local demo workspace, covering expense entry, transaction visibility, mobile navigation, assistant navigation commands, confirmed expense drafts and horizontal overflow. The browser tests do not require a Supabase account and do not test authenticated cloud writes. CI also publishes its generated npm dependency lockfile as a short-lived artifact for review.

## Data and safety boundaries

- Demo-mode expenses and budgets are stored in the current browser's local storage.
- Signed-in expenses, budgets, and group records use the configured Supabase project and its row-level security policies.
- CSV statement import reads a file locally in the browser; it does not connect to a bank account or upload the source file.
- Opesora does not connect to bank accounts automatically, read SMS messages, collect bank passwords, UPI PINs, or OTPs.
- Group Split records calculations and settlement status only. It does not initiate transfers or move money.
- Dashboard insights are estimates based only on transactions entered or synced into Opesora; they are not financial advice or guaranteed forecasts.

## Project structure

- `src/App.jsx`: application shell, authentication state, dashboard, and expense workflow.
- `src/WorkspacePages.jsx`: category budgets and Group Split.
- `src/finance.js`: date, equal-split, and net-balance calculations.
- `src/csvImport.js`: local CSV statement parser that excludes credits and validates imported debit rows.
- `src/finance.test.js`: unit tests for finance calculations.
- `src/ChatAssistant.jsx` and `src/localAi.js`: assistant interface and optional local model workflow.
- `src/assistantActions.js`: conservative parser for assistant expense drafts; expense add/edit drafts require confirmation in the expense form; expense deletion requires the browser's explicit confirmation dialog; overall-budget drafts prefill the existing budget field and require the user to save; workspace navigation accepts only explicit supported commands.
- `src/supabaseClient.js`: browser Supabase client configuration.
- `supabase/functions/opesora-knowledge-search/index.ts`: version-controlled India-focused RAG Edge Function.
- `supabase/README.md`: backend setup, secret boundaries, deployment commands and current migration-history limitations.
- `scripts/verify-build.mjs`: dependency-free production artifact smoke check.
- `e2e/demo-workflows.spec.js` and `e2e/assistant-commands.spec.js`: desktop and mobile demo-mode browser tests, including assistant command workflows.
