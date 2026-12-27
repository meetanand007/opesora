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

## Production deployment (verified 2026-12-27)

- [x] Production deployment is READY at `https://opesora.vercel.app`.
- [x] Deployed Git commit: `700d0ade6444bbed6992c01aee7d3fcbfbb84a0c`.
- [x] Vercel deployment: `dpl_JB493rcBvEgjTysT561DjzoRjCj9`.
- [x] Public homepage returned HTTP 200 and served the new build assets.
- [x] No Vercel runtime errors were found in the last 24 hours.

## Manual authenticated verification still required

The Playwright suite deliberately uses the isolated local demo workspace. It does not create test users or pretend to verify Supabase cloud writes.

- [ ] Sign up, sign in, sign out, and sign back in with a dedicated test account.
- [ ] Create, edit, and delete an expense while signed in; verify it persists after reload.
- [ ] Change the overall and category budgets; verify they persist after reload.
- [ ] Create a Group Split group and bill; verify shares and settlements persist after reload.
- [ ] Switch between two test accounts and verify each sees only their own expenses, budgets, groups, and assistant history.
- [ ] Ask the assistant an India-focused financial question while signed in; verify the first query seeds the curated knowledge base and that the response includes retrieved source references.
- [ ] Verify the RAG table contains published, embedded knowledge documents after that first query.
- [ ] Perform a keyboard-only and screen-reader spot check; verify reduced-motion behavior on a phone.

## Known release gates

- **RAG first-use test:** the `financial_knowledge` table contained zero rows at the last read-only check (2026-12-27). The authenticated Edge Function seeds eight curated India-focused documents on first search. This cannot be marked complete until a signed-in user performs that query and retrieval is verified. The function currently reports `answer_generation: not_configured`; it returns retrieved source material but does not itself synthesize a final natural-language answer.
- **Authentication security:** Supabase Security Advisor reports leaked-password protection disabled. The dashboard confirmed this HaveIBeenPwned.org check is available only on Supabase Pro and above, so it cannot be enabled on the current Free plan without a paid upgrade. No upgrade is recommended or authorized; keep the existing password-strength rules and treat this as a documented plan limitation.
- **Bank sync:** automatic Account Aggregator integration is not implemented. The current no-cost alternative is local CSV statement import with debit-only preview, duplicate detection, and explicit confirmation. No bank credentials, UPI PINs, or OTPs are collected.
- **Database migrations:** historical SQL migration files are not available in the repository. `schema-snapshot.md` documents catalog metadata but is not a deployable migration. Recover and review exact migration SQL before automating database deployment.
- **Paid services:** no paid banking provider, model API, hosting upgrade, or database change is authorized by this checklist.

Do not mark the product fully released until the authenticated checks, RAG first-use test, and remaining security/accessibility checks are verified. The web application is deployed, but deployment alone does not mean every release gate is complete.
