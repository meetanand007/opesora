# Opesora release checklist

This checklist separates automated verification from checks that require a real authenticated account or an external deployment.

## Automated checks in GitHub Actions

- [x] Node unit tests for finance calculations and assistant/CSV command parsers.
- [x] `npm ci` from the committed npm lockfile.
- [x] Dependency audit with `npm audit --audit-level=high`.
- [x] Vite production build.
- [x] Built HTML and referenced JS/CSS artifact smoke check.
- [x] Playwright Chromium tests at desktop and Pixel 7-sized viewports.
- [x] CodeQL JavaScript/TypeScript scan.
- [x] Playwright HTML report and failure traces uploaded as CI artifacts.
- [x] Reduced-motion preference regression test.
- [x] PR #77 initial code commit `ce4a279e4c2780dfd183fc8b861e0c0988314389`: workflow #229 passed unit tests, dependency audit, production build/artifact checks, desktop/mobile browser tests, and CodeQL.
- [x] Cumulative PR #78/#79 changes: workflow #232 passed unit tests, dependency audit, production build/artifact checks, desktop/mobile Playwright tests, and CodeQL. The Playwright report artifact includes desktop and mobile screenshots of Overview, Transactions, AI assistant, and the sign-in dialog. The sign-in test only opens the dialog; it does not submit credentials.
- [x] PR #79 browser-agent harness merged into the PR #78 branch; PR #78 then merged into this PR #77 branch. These merges update only the open PR branch, not production.

## Production deployment

- [x] Production deployment was READY at `https://opesora.vercel.app` when last verified (2026-12-27).
- [x] Last recorded production commit: `700d0ade6444bbed6992c01aee7d3fcbfbb84a0c`.
- [x] Last recorded production deployment: `dpl_JB493rcBvEgjTysT561DjzoRjCj9`.
- [ ] Recheck production deployment after PR #77 is merged; the PR preview is not production.

## PR #77 preview (verified 2026-12-28)

- [x] Latest branch commit `4382a816dc624c1691bea8d9a0d365600c25c3ed` has a READY Vercel preview.
- [x] Preview URL: `https://opesora-cxarerjfl-meetananr-6641.vercel.app`.
- [x] Preview homepage returned HTTP 200 and served the Opesora title/assets.
- [x] `GET /api/chat` returned HTTP 405 with `Allow: POST`, as expected for the POST-only endpoint.
- [x] Cumulative desktop/mobile Playwright CI run #232 passed on the preceding PR #79 head and produced screenshots. The current PR #77 branch contains the same PR #78/#79 code changes via squash merges.
- [ ] Test the chat API using a real signed-in Supabase session and confirm a streamed model response.

## Manual authenticated verification still required

The Playwright suite deliberately uses the isolated local demo workspace. It does not create test users or pretend to verify Supabase cloud writes.

- [ ] Sign up, sign in, sign out, and sign back in with a dedicated test account.
- [ ] Create, edit, and delete an expense while signed in; verify it persists after reload.
- [ ] Change the overall and category budgets; verify they persist after reload.
- [ ] Create a Group Split group and bill; verify shares and settlements persist after reload.
- [ ] Switch between two test accounts and verify each sees only their own expenses, budgets, groups, and assistant history.
- [ ] Open the PR #77 preview, sign in, and ask: “What should I know about UPI collect requests?” Confirm the answer streams and shows retrieved source references.
- [ ] Confirm the assistant's expense/budget commands only open drafts, and that deletion still requires explicit confirmation.
- [ ] Perform a keyboard-only and screen-reader spot check; verify reduced-motion behavior on a phone.

## Backend and known release gates

- **RAG corpus:** the latest read-only Supabase check (2026-12-28) found 8 financial-knowledge documents, all 8 embedded and published/searchable. The Edge Function is active (version 2) with JWT verification enabled. The corpus being present does not by itself prove the signed-in chat client retrieves and displays sources correctly; that end-to-end test remains open.
- **Answer generation:** the knowledge-search Edge Function retrieves source material; it does not independently synthesize a final natural-language answer. PR #77 adds the separate conversational model call, which still needs a real signed-in test.
- **AI Gateway free-tier limitation:** Vercel runtime logs recorded one `customer_verification_required` HTTP 403 for `/api/chat` on 2026-12-28. PR #78 adds a specific no-card fallback and local greeting replies; the provider-verification regression test is mocked, so a live provider response remains unverified. Do not add a card or upgrade for this test.
- **Authentication security:** leaked-password protection is disabled. The dashboard confirmed the HaveIBeenPwned.org check is available only on Supabase Pro and above. No paid upgrade is authorized; retain the existing password-strength rules and document this plan limitation.
- **Bank sync:** automatic Account Aggregator integration is not implemented. The no-cost alternative is local CSV statement import with debit-only preview, duplicate detection, and explicit confirmation. No bank credentials, UPI PINs, or OTPs are collected.
- **Database migrations:** historical SQL migration files are not available in the repository. `schema-snapshot.md` documents catalog metadata but is not a deployable migration. Recover and review exact migration SQL before automating database deployment.
- **Paid services:** no paid banking provider, model API, hosting upgrade, or database change is authorized by this checklist.

Do not mark the product fully released until the authenticated checks, account-isolation checks, and remaining accessibility/security checks are verified. A successful preview deployment does not mean every release gate is complete.

## Bank connectivity decision (2026-12-28)

- [x] Reviewed RBI Account Aggregator Master Directions, Ministry of Finance AA framework and Sahamati FIU onboarding/economic model guidance.
- [x] Documented why Opesora should not directly claim FIU eligibility and why AA fetches cannot be assumed free: see [BANK_CONNECTIVITY.md](BANK_CONNECTIVITY.md).
- [x] Kept the local CSV importer as the no-cost path; no bank credentials, OTPs, UPI PINs, paid providers or production integrations were added.
- [x] Fixed duplicate filtering so two legitimate purchases with identical date, merchant and amount in one statement are not collapsed into one. Existing saved transactions are matched as a multiset.
- [ ] Continue to test real-world CSV variants from supported Indian banks using redacted sample statements only. Never commit real customer statements or account identifiers.
- [ ] Revisit AA only after a regulated FIU partner, compliance review and written cost approval are in place.
