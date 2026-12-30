# Opesora release checklist

This checklist separates automated verification from checks that require a real authenticated account or an external deployment.

## Automated checks in GitHub Actions

- [x] Node unit tests, assistant/CSV policy tests, and finance calculation tests.
- [x] `npm ci` from the committed npm lockfile.
- [x] Dependency audit with `npm audit --audit-level=high`.
- [x] Vite production build and built HTML/JS/CSS artifact smoke check.
- [x] Playwright Chromium tests at desktop and Pixel 7-sized viewports.
- [x] CodeQL JavaScript/TypeScript scan.
- [x] Reduced-motion regression coverage.
- [x] Latest verified branch head: `7cb267e865a2fcd712d29affb20c82d843429d95`.
- [x] GitHub Actions workflow #287 completed successfully on that exact head: unit tests, dependency audit, production build/artifact checks, desktop/mobile Playwright, and CodeQL.
- [x] Playwright result for workflow #287: 49 passed, 1 intentionally skipped, 0 flaky. The Group Split test now waits for the intro overlay to disappear instead of clicking through the animation.
- [x] Workflow artifacts include the Playwright report and traces/screenshots where generated.

## Production deployment

- [x] Current production alias `https://opesora.vercel.app` was inspected on 2026-12-28 and is READY.
- [x] Production currently serves `main` commit `1228fa4c6131b8fbca10a854845e6ce88a7ebaaf` (password-policy update, PR #76).
- [ ] Recheck production deployment after PR #77 is merged; the PR preview is not production.
- [ ] Do not merge PR #77 until the authenticated release gates below are verified.

## PR #77 preview (verified 2026-12-28)

- [x] Latest branch commit `7cb267e865a2fcd712d29affb20c82d843429d95` has a READY Vercel preview deployment.
- [x] Deployment ID: `dpl_9Ce6StE359jDN8qtUqsRuDS5G98V`.
- [x] Preview URL: `https://opesora-2m7c9f3cl-meetananr-6641.vercel.app/`.
- [x] Preview homepage returned HTTP 200 and served the Opesora app shell and static assets.
- [x] `GET /api/chat` returned HTTP 405 with `Allow: POST`, as expected for the POST-only endpoint.
- [ ] Test `POST /api/chat` using a real signed-in Supabase session and confirm a streamed model response. The available browser tooling does not have an authenticated Opesora session; do not use a personal account or ask the user to share credentials.

## Manual authenticated verification still required

The Playwright suite deliberately uses the isolated local demo workspace. It does not create test users or pretend to verify Supabase cloud writes.

- [ ] With a dedicated test account, sign up, sign in, sign out, and sign back in.
- [ ] Create, edit, and delete an expense while signed in; verify persistence after reload.
- [ ] Change overall and category budgets; verify persistence after reload.
- [ ] Create a Group Split group and bill; verify shares and settlements persist after reload.
- [ ] Switch between two test accounts and verify each sees only their own expenses, budgets, groups, and assistant history.
- [ ] In the preview, ask: “What should I know about UPI collect requests?” Confirm a streamed response and retrieved source references.
- [ ] Confirm assistant expense/budget commands only open drafts and deletion requires explicit confirmation.
- [ ] Perform keyboard-only and screen-reader spot checks; verify reduced-motion behavior on a physical phone.

## Backend and known release gates

- **RAG corpus:** the latest read-only Supabase check (2026-12-28) found 8 financial-knowledge documents, all 8 embedded and published/searchable. The Edge Function is active (version 2) with JWT verification enabled. Corpus availability does not prove end-to-end retrieval/source display in the signed-in chat client.
- **Answer generation:** the knowledge-search Edge Function retrieves source material; PR #77 adds the separate conversational model call. Real signed-in streaming remains unverified.
- **AI Gateway free-tier limitation:** a previous Vercel runtime log recorded `customer_verification_required` HTTP 403 for `/api/chat` on 2026-12-28. The no-card fallback and local greetings are covered by mocked regression tests, not a live provider response. Do not add a card or upgrade to test this.
- **Authentication security:** leaked-password protection is disabled. The dashboard indicated the HaveIBeenPwned.org check is available only on Supabase Pro and above. No paid upgrade is authorized; retain the existing password-strength rules and document this plan limitation.
- **Database security:** existing RLS/policies were not changed by this PR. A policy/catalog inspection is not a substitute for a two-account isolation test.
- **Database migrations:** historical SQL migration files are not available in the repository. `schema-snapshot.md` is catalog metadata, not a deployable migration. Recover and review exact migration SQL before automating database deployment.
- **Bank sync:** automatic Account Aggregator integration is not implemented. The no-cost alternative is local CSV statement import with debit-only preview, duplicate detection, and explicit confirmation. No bank credentials, UPI PINs, or OTPs are collected.
- **Paid services:** no paid banking provider, model API, hosting upgrade, or database change is authorized.

Do not mark the product fully released until the authenticated checks, account-isolation checks, and remaining accessibility/security checks are verified. A successful preview deployment does not mean every release gate is complete.

## Bank connectivity decision (2026-12-28)

- [x] Reviewed RBI Account Aggregator Master Directions, Ministry of Finance AA framework, and Sahamati FIU onboarding/economic model guidance.
- [x] Documented why Opesora should not claim FIU eligibility and why AA fetches cannot be assumed free: see [BANK_CONNECTIVITY.md](BANK_CONNECTIVITY.md).
- [x] Kept local CSV import as the no-cost path; no bank credentials, OTPs, UPI PINs, paid providers, or production integrations were added.
- [x] Fixed duplicate filtering so identical legitimate purchases in one statement are not collapsed. Existing saved transactions are matched as a multiset.
- [ ] Continue testing real-world CSV variants from supported Indian banks using redacted sample statements only. Never commit real customer statements or account identifiers.
- [ ] Revisit AA only after a regulated FIU partner, compliance review, and written cost approval.
