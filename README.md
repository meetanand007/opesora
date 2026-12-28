# Opesora

Opesora is a student-first personal finance workspace for tracking spending, planning budgets, and recording shared expenses. The interface uses a restrained graphite-and-gold visual system and INR formatting.

## Features

- Responsive dashboard with safe-to-spend guidance, monthly spending insights, and accessible mobile bottom navigation.
- Manual expense creation, editing, deletion, and transaction search.
- Private, browser-side CSV bank statement import with debit-only parsing, duplicate detection, preview, and explicit confirmation.
- Monthly and category budgets.
- Group expense splitting with paise-aware equal shares, net balances across multiple payers, and recorded settlements.
- Optional Supabase authentication and owner-scoped cloud storage.
- Financial education assistant with curated Indian financial guidance and explicit expense add/edit drafts, confirmation-gated expense deletion, monthly and category budget drafts, and direct navigation commands for workspace sections.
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

See [`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md) for the automated checks, manual authenticated verification steps, and current release gates. See [`docs/BANK_CONNECTIVITY.md`](docs/BANK_CONNECTIVITY.md) for the India Account Aggregator feasibility assessment and the safe CSV-first roadmap.

## Cloud AI chat

The signed-in assistant can use a streaming conversational model through the Vercel AI Gateway. The default model is `nvidia/nemotron-3.5-lightning-free`; change it with the server-only `OPESORA_AI_MODEL` setting if a reviewed alternative is needed. The chat API verifies the caller's Supabase access token before using the gateway and limits message size and request frequency.

Enable OpenID Connect token generation for the Opesora Vercel project (Project Settings → Security → OIDC Tokens). The Vercel Function reads the short-lived `x-vercel-oidc-token` header per request, so no AI provider key is placed in browser code. For local Vercel development, use `vercel env pull` and keep the generated environment file out of version control. An `AI_GATEWAY_API_KEY` can be supplied as a server-only alternative when running outside Vercel.

Conversation history is saved locally in the current browser, separated by signed-in user, and can be cleared with New chat. It is not stored in a new cloud table.

The cloud model receives the conversation history and retrieved public financial-education excerpts. Expense rows, bank statements, balances, and dashboard totals are not sent to the model; local personal-calculation replies are filtered out of cloud conversation history. The selected NVIDIA provider does not advertise zero-data-retention or a no-training guarantee, so users should not include passwords, OTPs, UPI PINs, account identifiers, or other sensitive details in chat.

The model can request a fixed allowlist of app actions: prepare an expense, prepare an overall/category budget, prepare an expense edit, request deletion, or navigate to an app page. The browser validates every argument and uses the existing UI flows. Expense and budget changes remain drafts until the user taps Save; deletion requires the app's explicit confirmation prompt. The model cannot call arbitrary APIs or write directly to the database. The optional on-device model and curated offline guidance remain available when cloud AI is unavailable. Free-model availability and rate limits are controlled by Vercel AI Gateway; do not switch to a paid model or purchase credits without reviewing the cost first.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm ci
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
npm ci
npm test
npm run build
npm run test:build
npx playwright install chromium
npm run test:e2e
```

The build smoke check verifies the generated production HTML and referenced assets. Playwright runs desktop Chromium and Pixel 7-sized Chromium smoke tests against the local demo workspace, covering expense entry, transaction visibility, mobile navigation, assistant commands, CSV import, Group Split, and horizontal overflow. The browser tests do not require a Supabase account and do not test authenticated cloud writes. CI installs dependencies with `npm ci` from the committed `package-lock.json`; it does not generate or publish a replacement lockfile.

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
- `src/assistantActions.js`: conservative parser for assistant expense and budget drafts, confirmation-gated deletion, and explicit workspace navigation commands.
- `src/supabaseClient.js`: browser Supabase client configuration.
- `supabase/functions/opesora-knowledge-search/index.ts`: version-controlled India-focused RAG Edge Function.
- `supabase/README.md`: backend setup, secret boundaries, deployment commands and current migration-history limitations.
- `scripts/verify-build.mjs`: dependency-free production artifact smoke check.
- `e2e/`: desktop and mobile demo-mode Playwright browser tests.
