# Opesora release checklist

This checklist separates automated verification from checks that require a real authenticated account or an external deployment.

## Automated checks in GitHub Actions

- [x] Node unit tests for finance calculations and assistant/CSV command parsers.
- [x] \`npm ci\` from the committed npm lockfile.
- [x] Dependency audit with \`npm audit --audit-level=high\`.
- [x] Vite production build.
- [x] Built HTML and referenced JS/CSS artifact smoke check.
- [x] Playwright Chromium tests at desktop and Pixel 7-sized viewports.
- [x] CodeQL JavaScript/TypeScript scan.
- [x] Playwright HTML report and failure traces uploaded as CI artifacts.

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

- **RAG first-use test:** the \`financial_knowledge\` table had zero rows at the last read-only check (2026-12-27). Seeding is triggered by the first authenticated search, so this cannot be marked complete until a signed-in user performs that query.
- **Authentication security:** Supabase reported leaked-password protection disabled. The connected Supabase controls can inspect this setting but cannot change Auth configuration; enable it in the Supabase Dashboard under Authentication password security.
- **Bank sync:** automatic Account Aggregator integration is not implemented. The current no-cost alternative is local CSV statement import with debit-only preview, duplicate detection, and explicit confirmation. No bank credentials, UPI PINs, or OTPs are collected.
- **Database migrations:** the historical SQL migration files are not available in the repository. \`schema-snapshot.md\` documents catalog metadata but is not a deployable migration. Recover and review exact migration SQL before automating database deployment.
- **Production hosting:** the Vercel team is on the Hobby plan. The last confirmed production deployment is commit \`e756d36\` (PR #58). A manual deployment attempt previously returned HTTP 402 due to the free-plan deployment quota. Newer \`main\` commits are merged and CI-verified but are not confirmed deployed to \`opesora.vercel.app\`.
- **Paid services:** no paid banking provider, model API, hosting upgrade, or database change is authorized by this checklist.

Do not mark the product fully released until the authenticated checks and production deployment gate are verified.
