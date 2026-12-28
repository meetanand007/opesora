# Browser-agent testing

Opesora's browser tests are designed to run in CI or against a preview URL supplied by a browser agent.

## Run locally (default)

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

The Playwright config starts the local Vite development server automatically. Tests run on desktop Chromium and a Pixel 7 mobile profile.

## Target a preview URL

```bash
PLAYWRIGHT_BASE_URL=https://your-preview.example npm run test:e2e
```

When `PLAYWRIGHT_BASE_URL` is set, Playwright does not start a local server and targets that URL instead. The preview must be reachable by the test runner. If Vercel Deployment Protection is enabled, use an approved preview access mechanism; do not disable protection or put bypass tokens in the repository.

## Screenshots and reports

The browser-agent visual smoke test captures:
- Overview dashboard
- Transactions page
- AI assistant
- Sign-in dialog

Screenshots are attached to the Playwright HTML report and written under the test output directory. CI uploads the Playwright report and test-results as a short-lived artifact.

## Authentication and data safety

- Existing demo-mode UI tests use local browser storage and synthetic demo data.
- The sign-in screenshot test only opens the sign-in dialog; it does not submit credentials.
- Never put a real user's password, OTP, session cookie, Supabase service-role key, or bank data in test files, artifacts, prompts, or repository secrets.
- Do not bypass production authentication or RLS for visual testing.
- Real Supabase sign-in and per-user cloud-data isolation require a dedicated test project and synthetic test accounts. These are separate integration tests and must not use a personal account or production financial records.
- Preview access and Supabase test credentials should be supplied through the test runner's protected secret store only after a dedicated test environment is approved.
