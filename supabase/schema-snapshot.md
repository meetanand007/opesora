# Read-only production schema snapshot

**Captured:** 2026-12-27. **Source:** live Supabase project `eouperhptvwbtrghgesp`, public schema catalogs only.

This file is documentation, not a migration. It contains schema metadata only—no user rows, credentials, or secrets. The exact historical migration SQL remains unavailable; do not run this snapshot as a replacement for the original migrations or use `supabase db reset` based on it.

## Tables and columns

### `assistant_actions`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no | — |
| `intent` | text | no | — |
| `proposed_payload` | jsonb | no | `'{}'::jsonb` |
| `status` | text | no | `'pending'::text` |
| `created_at` | timestamp with time zone | no | `now()` |
| `confirmed_at` | timestamp with time zone | yes | — |

### `bank_connections`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no | — |
| `provider` | text | no | — |
| `provider_connection_id` | text | yes | — |
| `consent_id` | text | yes | — |
| `bank_name` | text | yes | — |
| `account_type` | text | yes | — |
| `masked_account_number` | text | yes | — |
| `status` | text | no | `'pending'::text` |
| `consent_expires_at` | timestamp with time zone | yes | — |
| `last_synced_at` | timestamp with time zone | yes | — |
| `created_at` | timestamp with time zone | no | `now()` |
| `updated_at` | timestamp with time zone | no | `now()` |

### `bank_transactions`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no | — |
| `bank_connection_id` | uuid | no | — |
| `provider_transaction_id` | text | yes | — |
| `idempotency_key` | text | no | — |
| `amount` | numeric | no | — |
| `currency` | text | no | `'INR'::text` |
| `direction` | text | no | — |
| `merchant_name` | text | yes | — |
| `narration` | text | yes | — |
| `category` | text | yes | — |
| `transaction_status` | text | no | `'posted'::text` |
| `occurred_at` | timestamp with time zone | no | — |
| `posted_at` | timestamp with time zone | yes | — |
| `metadata` | jsonb | no | `'{}'::jsonb` |
| `imported_at` | timestamp with time zone | no | `now()` |

### `budgets`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no | — |
| `category` | text | no | — |
| `monthly_limit` | numeric | no | — |
| `month_start` | date | no | — |
| `created_at` | timestamp with time zone | no | `now()` |
| `updated_at` | timestamp with time zone | no | `now()` |

### `expense_groups`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no | — |
| `name` | text | no | — |
| `created_at` | timestamp with time zone | no | `now()` |

### `expenses`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no | — |
| `amount` | numeric | no | — |
| `category` | text | no | — |
| `note` | text | yes | — |
| `payment_method` | text | no | `'cash'::text` |
| `expense_date` | date | no | `CURRENT_DATE` |
| `created_at` | timestamp with time zone | no | `now()` |
| `updated_at` | timestamp with time zone | no | `now()` |

### `financial_knowledge`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `title` | text | no | — |
| `content` | text | no | — |
| `source_url` | text | yes | — |
| `source_name` | text | yes | — |
| `country_code` | text | no | `'IN'::text` |
| `topic` | text | no | — |
| `language_code` | text | no | `'en'::text` |
| `is_published` | boolean | no | `false` |
| `embedding` | USER-DEFINED | yes | — |
| `metadata` | jsonb | no | `'{}'::jsonb` |
| `created_at` | timestamp with time zone | no | `now()` |
| `updated_at` | timestamp with time zone | no | `now()` |
| `slug` | text | no | — |

### `group_expense_shares`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no | — |
| `group_expense_id` | uuid | no | — |
| `person_name` | text | no | — |
| `share_amount` | numeric | no | — |
| `is_settled` | boolean | no | `false` |
| `created_at` | timestamp with time zone | no | `now()` |

### `group_expenses`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no | — |
| `group_id` | uuid | no | — |
| `title` | text | no | — |
| `total_amount` | numeric | no | — |
| `paid_by` | text | no | — |
| `expense_date` | date | no | `CURRENT_DATE` |
| `created_at` | timestamp with time zone | no | `now()` |

### `knowledge_chunks`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | yes | — |
| `title` | text | no | — |
| `content` | text | no | — |
| `source_url` | text | yes | — |
| `source_name` | text | yes | — |
| `category` | text | no | `'financial_literacy'::text` |
| `metadata` | jsonb | no | `'{}'::jsonb` |
| `embedding` | USER-DEFINED | no | — |
| `created_at` | timestamp with time zone | no | `now()` |

### `user_settings`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `user_id` | uuid | no | — |
| `preferences` | jsonb | no | `'{"theme": "dark", "currency": "INR", "motion_enabled": true}'::jsonb` |
| `updated_at` | timestamp with time zone | no | `now()` |

## Row-level security policies

| Table | Policy | Roles | Command | USING | WITH CHECK |
|---|---|---|---|---|---|
| `assistant_actions` | Users manage own assistant actions | {authenticated} | ALL | `(( SELECT auth.uid() AS uid) = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `bank_connections` | Users can view own bank connections | {authenticated} | SELECT | `(( SELECT auth.uid() AS uid) = user_id)` | — |
| `bank_transactions` | Users can view own bank transactions | {authenticated} | SELECT | `(( SELECT auth.uid() AS uid) = user_id)` | — |
| `budgets` | Users manage own budgets | {authenticated} | ALL | `(( SELECT auth.uid() AS uid) = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `expense_groups` | Users manage own expense groups | {authenticated} | ALL | `(( SELECT auth.uid() AS uid) = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `expenses` | Users manage own expenses | {authenticated} | ALL | `(( SELECT auth.uid() AS uid) = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `financial_knowledge` | Authenticated users can read published financial knowledge | {authenticated} | SELECT | `(is_published = true)` | — |
| `group_expense_shares` | Users manage own group shares | {authenticated} | ALL | `(( SELECT auth.uid() AS uid) = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `group_expenses` | Users manage own group expenses | {authenticated} | ALL | `(( SELECT auth.uid() AS uid) = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `knowledge_chunks` | Users can retrieve public and own knowledge | {authenticated} | SELECT | `((user_id IS NULL) OR (user_id = ( SELECT auth.uid() AS uid)))` | — |
| `user_settings` | Users manage own settings | {authenticated} | ALL | `(( SELECT auth.uid() AS uid) = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |

## Indexes

| Table | Index | Definition |
|---|---|---|
| `assistant_actions` | `assistant_actions_pkey` | `CREATE UNIQUE INDEX assistant_actions_pkey ON public.assistant_actions USING btree (id)` |
| `assistant_actions` | `assistant_actions_user_created_idx` | `CREATE INDEX assistant_actions_user_created_idx ON public.assistant_actions USING btree (user_id, created_at DESC)` |
| `bank_connections` | `bank_connections_id_user_id_key` | `CREATE UNIQUE INDEX bank_connections_id_user_id_key ON public.bank_connections USING btree (id, user_id)` |
| `bank_connections` | `bank_connections_pkey` | `CREATE UNIQUE INDEX bank_connections_pkey ON public.bank_connections USING btree (id)` |
| `bank_connections` | `bank_connections_user_status_idx` | `CREATE INDEX bank_connections_user_status_idx ON public.bank_connections USING btree (user_id, status)` |
| `bank_transactions` | `bank_transactions_bank_connection_id_idempotency_key_key` | `CREATE UNIQUE INDEX bank_transactions_bank_connection_id_idempotency_key_key ON public.bank_transactions USING btree (bank_connection_id, idempotency_key)` |
| `bank_transactions` | `bank_transactions_connection_occurred_idx` | `CREATE INDEX bank_transactions_connection_occurred_idx ON public.bank_transactions USING btree (bank_connection_id, occurred_at DESC)` |
| `bank_transactions` | `bank_transactions_connection_user_idx` | `CREATE INDEX bank_transactions_connection_user_idx ON public.bank_transactions USING btree (bank_connection_id, user_id)` |
| `bank_transactions` | `bank_transactions_pkey` | `CREATE UNIQUE INDEX bank_transactions_pkey ON public.bank_transactions USING btree (id)` |
| `bank_transactions` | `bank_transactions_provider_id_unique` | `CREATE UNIQUE INDEX bank_transactions_provider_id_unique ON public.bank_transactions USING btree (bank_connection_id, provider_transaction_id) WHERE (provider_transaction_id IS NOT NULL)` |
| `bank_transactions` | `bank_transactions_user_occurred_idx` | `CREATE INDEX bank_transactions_user_occurred_idx ON public.bank_transactions USING btree (user_id, occurred_at DESC)` |
| `budgets` | `budgets_pkey` | `CREATE UNIQUE INDEX budgets_pkey ON public.budgets USING btree (id)` |
| `budgets` | `budgets_user_id_category_month_start_key` | `CREATE UNIQUE INDEX budgets_user_id_category_month_start_key ON public.budgets USING btree (user_id, category, month_start)` |
| `budgets` | `budgets_user_month_idx` | `CREATE INDEX budgets_user_month_idx ON public.budgets USING btree (user_id, month_start)` |
| `expense_groups` | `expense_groups_id_user_id_key` | `CREATE UNIQUE INDEX expense_groups_id_user_id_key ON public.expense_groups USING btree (id, user_id)` |
| `expense_groups` | `expense_groups_pkey` | `CREATE UNIQUE INDEX expense_groups_pkey ON public.expense_groups USING btree (id)` |
| `expense_groups` | `expense_groups_user_id_idx` | `CREATE INDEX expense_groups_user_id_idx ON public.expense_groups USING btree (user_id)` |
| `expenses` | `expenses_pkey` | `CREATE UNIQUE INDEX expenses_pkey ON public.expenses USING btree (id)` |
| `expenses` | `expenses_user_category_idx` | `CREATE INDEX expenses_user_category_idx ON public.expenses USING btree (user_id, category)` |
| `expenses` | `expenses_user_date_idx` | `CREATE INDEX expenses_user_date_idx ON public.expenses USING btree (user_id, expense_date DESC)` |
| `financial_knowledge` | `financial_knowledge_embedding_hnsw_idx` | `CREATE INDEX financial_knowledge_embedding_hnsw_idx ON public.financial_knowledge USING hnsw (embedding vector_cosine_ops) WHERE ((is_published = true) AND (embedding IS NOT NULL))` |
| `financial_knowledge` | `financial_knowledge_pkey` | `CREATE UNIQUE INDEX financial_knowledge_pkey ON public.financial_knowledge USING btree (id)` |
| `financial_knowledge` | `financial_knowledge_slug_key` | `CREATE UNIQUE INDEX financial_knowledge_slug_key ON public.financial_knowledge USING btree (slug)` |
| `financial_knowledge` | `financial_knowledge_topic_country_idx` | `CREATE INDEX financial_knowledge_topic_country_idx ON public.financial_knowledge USING btree (topic, country_code) WHERE (is_published = true)` |
| `group_expense_shares` | `group_expense_shares_group_expense_user_idx` | `CREATE INDEX group_expense_shares_group_expense_user_idx ON public.group_expense_shares USING btree (group_expense_id, user_id)` |
| `group_expense_shares` | `group_expense_shares_pkey` | `CREATE UNIQUE INDEX group_expense_shares_pkey ON public.group_expense_shares USING btree (id)` |
| `group_expense_shares` | `group_expense_shares_user_id_idx` | `CREATE INDEX group_expense_shares_user_id_idx ON public.group_expense_shares USING btree (user_id)` |
| `group_expenses` | `group_expenses_group_user_idx` | `CREATE INDEX group_expenses_group_user_idx ON public.group_expenses USING btree (group_id, user_id)` |
| `group_expenses` | `group_expenses_id_user_id_key` | `CREATE UNIQUE INDEX group_expenses_id_user_id_key ON public.group_expenses USING btree (id, user_id)` |
| `group_expenses` | `group_expenses_pkey` | `CREATE UNIQUE INDEX group_expenses_pkey ON public.group_expenses USING btree (id)` |
| `group_expenses` | `group_expenses_user_date_idx` | `CREATE INDEX group_expenses_user_date_idx ON public.group_expenses USING btree (user_id, expense_date DESC)` |
| `knowledge_chunks` | `knowledge_chunks_category_idx` | `CREATE INDEX knowledge_chunks_category_idx ON public.knowledge_chunks USING btree (category)` |
| `knowledge_chunks` | `knowledge_chunks_embedding_hnsw` | `CREATE INDEX knowledge_chunks_embedding_hnsw ON public.knowledge_chunks USING hnsw (embedding vector_cosine_ops)` |
| `knowledge_chunks` | `knowledge_chunks_pkey` | `CREATE UNIQUE INDEX knowledge_chunks_pkey ON public.knowledge_chunks USING btree (id)` |
| `knowledge_chunks` | `knowledge_chunks_user_id_idx` | `CREATE INDEX knowledge_chunks_user_id_idx ON public.knowledge_chunks USING btree (user_id)` |
| `user_settings` | `user_settings_pkey` | `CREATE UNIQUE INDEX user_settings_pkey ON public.user_settings USING btree (user_id)` |

## Public functions

| Function | Arguments | Result |
|---|---|---|
| `match_knowledge_chunks` | `query_embedding vector, match_count integer, category_filter text` | `TABLE(id uuid, title text, content text, source_url text, source_name text, category text, similarity double precision)` |
| `search_financial_knowledge` | `query_embedding vector, match_count integer, filter_topic text, filter_country text` | `TABLE(id uuid, title text, content text, source_url text, source_name text, topic text, language_code text, similarity double precision)` |

## Known limitations

- This snapshot does not include table constraints, foreign-key definitions, triggers, grants, extension versions, or function bodies.
- The `bank_connections` and `bank_transactions` tables are schema foundations only; the application does not yet perform Account Aggregator synchronization.
- The `financial_knowledge` table was empty when checked; the deployed Edge Function seeds it on the first authenticated knowledge search.
- RLS policies shown here are current catalog metadata and should be reviewed again before any future schema or permission change.
