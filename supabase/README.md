# Supabase backend

This directory tracks the Edge Function source and its deployment configuration. The deployed function is named `opesora-knowledge-search` and requires a valid Supabase user JWT (`verify_jwt = true`).

## Knowledge search function

Source: `functions/opesora-knowledge-search/index.ts`

The function:
1. Validates the caller's bearer token with Supabase Auth.
2. Validates the question and bounds retrieval to India-focused financial education.
3. Seeds the curated RBI, NPCI and SEBI learning documents on the first authenticated search.
4. Creates a 384-dimensional `gte-small` embedding and calls `search_financial_knowledge` as the authenticated user.
5. Returns retrieved passages and source metadata. It does not currently run server-side answer generation; the response explicitly reports `answer_generation: not_configured`.

The service-role key is used only inside the Edge Function to seed the shared curated knowledge base. It must never be added to Vite environment variables, committed to Git, or sent to the browser.

## Required Edge Function secrets

Configure these in Supabase Function secrets (never in this repository):
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Supabase supplies the standard project environment variables in hosted Edge Functions. For local serving, use a private, untracked environment file and never paste secret values into issues or pull requests.

## Local development and deployment

Install the Supabase CLI using its official installation instructions, authenticate, and link the existing project. Then:

```bash
supabase functions serve opesora-knowledge-search
supabase functions deploy opesora-knowledge-search --project-ref eouperhptvwbtrghgesp
```

Deploy only after reviewing the diff and confirming the required secrets are configured. This source-tracking change does not deploy or alter the live function.

## Database migration history

The connected production project reports these applied migrations:

| Version | Migration |
|---|---|
| 20261225111105 | create_student_budget_mvp_schema |
| 20261225114920 | add_user_settings |
| 20261225121312 | opesora_rag_knowledge_base |
| 20261225121352 | opesora_financial_knowledge_rag |
| 20261225130445 | opesora_financial_knowledge_slugs |
| 20261225130516 | opesora_financial_knowledge_slug_constraint |
| 20261225131147 | add_bank_sync_foundation |
| 20261225131212 | optimize_bank_sync_rls_policies |
| 20261225131250 | restrict_bank_sync_table_grants |

A read-only schema snapshot is maintained in `schema-snapshot.md` to document the current columns, RLS policies, indexes, and public function signatures. It is not a migration and does not replace the original SQL migration files, which are not currently available in this repository or from the migration-history listing. Do not run `supabase db reset` or assume a fresh database can be recreated from this ledger alone. Before enabling automated database deployment, recover and review the exact migration SQL and verify it against the live schema. No production database changes were made while documenting this history.
