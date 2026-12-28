# Bank connectivity: feasibility and safe roadmap

Last reviewed: 28 December 2026.

## Decision

Keep the current browser-local CSV statement importer as Opesora's supported bank-data path. Do not add direct bank-login scraping, credential collection, SMS scraping, UPI PIN/OTP collection, or an unapproved aggregator SDK.

A production Account Aggregator (AA) connection is **not a free public API that an ordinary student budgeting app can simply call**. Under India's AA framework, an FIU must be an entity registered with and regulated by a financial-sector regulator. Sahamati's onboarding guidance describes regulator registration, an FIU API implementation, sandbox testing, certification and ecosystem onboarding. Opesora is currently a student budgeting application, not a regulated FIU. It should not represent itself as eligible to consume AA data directly.

Sources:
- RBI, NBFC-AA Master Directions: https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=10598
- Ministry of Finance, Account Aggregator Framework: https://financialservices.gov.in/account-aggregator-framework
- Sahamati, how to join the AA network: https://sahamati.org.in/how-to-join-the-account-aggregator-network-to-share-and-access-financial-data/
- Sahamati, FIU onboarding: https://sahamati.org.in/financial-information-user-fiu/
- Sahamati, economic model FAQ: https://sahamati.org.in/frequently-asked-questions-on-the-economic-model/

## What AA does and does not mean

- Data sharing is based on explicit, purpose-specific customer consent. Consent can be reviewed and revoked.
- The AA framework is for sharing financial information; it does not initiate UPI payments or move money.
- AAs must not access customers' bank login credentials and are not permitted to store or sell the financial information they relay.
- An FIU receives the information for the consented purpose. A technical service provider cannot simply receive AA financial data as a substitute for an eligible FIU.
- Sahamati's published economic model bills participating FIUs for successful data fetches per account and data-period unit. The customer is not charged directly by the AA framework, but that does **not** make the FIU integration free for Opesora. Vendor value-added services may have separate commercial terms.
- Sandbox access is for development and testing; it is not production approval or regulatory eligibility.

## Practical options for Opesora

| Option | Current decision | Reason |
| --- | --- | --- |
| Local CSV statement import | Keep and improve | No bank credentials, no new provider, works in demo mode and with signed-in cloud save after explicit import confirmation. |
| AA through a regulated FIU / authorised partner | Revisit later | Requires a genuine eligible partner, written commercial terms, security review, purpose/consent design and user-facing disclosure. |
| Direct bank API partnerships | Not planned now | Requires bank-by-bank agreements and operational approval; no generic free retail API exists. |
| Screen scraping, net-banking password capture, SMS/notification scraping | Prohibited for this product | Unsafe, brittle and inconsistent with the privacy boundary Opesora promises. |

## Current CSV importer safety and limits

- The selected file is parsed in the browser; the source CSV is not uploaded as a file.
- Only debit/withdrawal rows are imported; credits and refunds are skipped.
- Users preview the parsed transactions and explicitly confirm before import.
- The parser accepts common date, narration/description, debit, signed amount and transaction-type headers, with a 500-row and 2 MB limit.
- Duplicate detection uses date + normalized description + amount. It must preserve legitimate repeated purchases with the same merchant and amount; exact-match deduplication is inherently a heuristic, not a bank-provided transaction identifier.
- Users should review the preview before confirming. CSV layouts differ between banks and can change without notice.
- The parser currently assumes DD/MM/YYYY for slash/dash dates in day-first formats. Ambiguous dates should be checked in the preview.
- Imported categories are heuristic suggestions; users can edit the resulting transactions.

## Requirements before any AA pilot

1. Identify a regulated FIU partner that is willing to serve this student-budgeting use case and confirm in writing that the proposed purpose is permitted.
2. Obtain legal/compliance review of the entity structure, eligibility, user consent language, privacy notice, retention/deletion, grievance handling and applicable RBI/ReBIT/Sahamati requirements.
3. Obtain written price schedules for AA fetches, partner/TSP fees, certification, onboarding, minimum commitments and support. Do not assume a zero-cost tier.
4. Define narrow consent: only the accounts, data types, date range, frequency and purpose needed for expense categorisation; no onward sharing to the AI model.
5. Keep provider secrets server-side. Validate webhook signatures, consent state, account ownership, data freshness, idempotency and revocation.
6. Add explicit connect/disconnect, consent history, revoke and delete-data controls.
7. Test tenant isolation, audit trails, retries, partial fetches and account switching using dedicated test identities and sandbox data before any production pilot.
8. Obtain explicit product-owner approval before enabling any paid provider, production financial-data integration or new data retention.

## Recommendation

For the current free student project, improve CSV compatibility and import review rather than beginning an AA integration. Reconsider AA only after Opesora has a regulated FIU partner and a confirmed, affordable commercial and compliance path.
