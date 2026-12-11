# Existing features and architecture

**Audit baseline:** Utang Tracker 0.24.0, commit [3393e36b522950c7fd8cefb67209a73dffaf741d](https://github.com/donnelsimbajon-design/utang-tracker/commit/3393e36b522950c7fd8cefb67209a73dffaf741d). Audit date: 2026-12-12. Read-only repository/source and CI review; no production records accessed, no changes to app code, database, or workflows. Evidence paths and function names refer to this immutable baseline. The file tree was enumerated (not truncated); runtime architecture and relevant code paths were inspected. Not every test body or UI interaction was independently executed, and an attempted bulk retrieval of all files exceeded the connector call limit. Findings described as risks require verification on disposable data. Native functionality is not certified by a passing domain test.

## Executive summary

The project is a substantial offline ledger, not an empty prototype. Preserve the existing business rules. At the audited revision the React Native/Expo SDK 55 app uses React 19.2, RN 0.83.10, TypeScript, native SQLCipher, Expo SecureStore and a shared design system. Android-first; no independently deployed server, custom HTTP API, account database or actual money transfer. Google Drive/Sheets HTTPS calls are an optional reporting pilot, not the ledger backend.

## Architecture and data flow

```text
AppearanceProvider / SafeAreaProvider
  PrivacyGate -> WelcomeGate -> LedgerApp (App.tsx)
     Home | Customers | Utang | Collections
     contextual modes: forms, receipts, reports, backup, settings
     src/ui components -> src/domain pure calculations
     src/data/ledger.ts serial queue -> native Expo SQLite / SQLCipher
         SecureStore key -> encrypted local database
         SQL views: active_payments, debt_balances
     Read snapshot -> dashboard, directory, due queue, reports
     Export validated logical rows -> AES-GCM portable .utang file
     Optional, gated Google Sheets adapter -> private reporting workbook
     Reminder plan -> native local notification scheduler
```

Money is integer centavos; formatting occurs in the UI/export boundary. The debt origination writes debt, items, installments and initial down payment in one transaction. Regular payments use a transactional current balance check plus overpay trigger. Corrections add immutable reversal rows; active balances exclude reversed receipts. FIFO applies regular receipts within each debt to the oldest scheduled installment, not across customers or independent debts. The ledger remains local when offline. The app uses React state and mode-based navigation rather than a routing library. Main file is about 58 KB; reusable domain modules are separate.

## Database relationships (schema version 8)

| Entity | Relationship / purpose |
|---|---|
| customers | id, name, contact, group and creation timestamp |
| debts | Many per customer; kind, original amount, date, frequency and schedule mode |
| debt_items | Many per debt; frozen agreed name, quantity and unit price |
| installments | Many per debt; unique debt/date, amount |
| payments | Many per debt; amount, received date, kind, private note, created timestamp; one down payment per debt |
| payment_reversals | At most one per regular payment; correction reason and date |
| collection_visits | Many per customer; visit outcome, optional/required follow-up date, note |
| products | Independent reusable catalog, not linked to historical price |
| active_payments / debt_balances | Views deriving valid receipt amounts and remaining balance |

Sources: src/data/schema.ts (schema, migrations3–8); src/data/ledger.ts (initializeSchema, serial, addDebt, recordPayment, reversePayment, snapshot); src/domain/ledger.ts (money, schedule, allocate, customSchedule). Foreign keys and immutable-payment triggers exist. Backup logical format v4 covers all eight tables and normalizes versions 1–3; encryption envelope v1.

## Screen and feature inventory

Status **working (domain)** means source and passing automated tests support the rule, not physical-device certification. **Implemented (native pending)** means wired source with unverified device behavior. **Partial** means a meaningful operational gap remains.

| Feature | Current state | Missing part / boundary | Impact | Recommendation | Priority | Evidence |
|---|---|---|---|---|---|---|
| Welcome | Implemented (native pending); persisted one-time intro and replay | Recent native gate incomplete | First-run confidence | Test restart and font scale | High | src/ui/WelcomeGate.tsx; App.tsx |
| Home dashboard | Working (domain); outstanding, valid receipts, due today, arrears, counts and recent receipts | Read-model date consistency; compact visual review | Collection decisions | Reconcile totals and verify date rollover | High | src/data/queries.ts overviewSql; src/domain/dashboard.ts; App.tsx |
| Customer directory | Working (domain); name/contact/ID/group, status, next unpaid date, progress | Archive, duplicate handling, SQL paging | Large customer lists | Preserve filters, extend lifecycle | High | src/domain/customerGroups.ts; customerList.ts; App.tsx |
| Customer create/edit | Implemented; name/contact/group changes | No prior identity history or duplicate warning | Mistaken identity | Add audited lifecycle and review | High | src/data/ledger.ts addCustomer/updateCustomer |
| Customer profile | Implemented; totals, all debts, current due, visit, history and exports | Contact not shown directly in summary; explicit archive/merge absent | Extra taps | Add concise info and safe lifecycle | Medium | src/ui/StatementScreen.tsx |
| Multiple debts | Working (domain); independent debts and payment selection | One payment split across debts absent | Repeated entry | Consider explicit split only after safety gate | Medium | schema.ts debts; StatementScreen.tsx onPay |
| Cash/item origination | Working (domain); item totals and down payment | Adjustment and date-specific down receipt absent | Entry errors | Audited correction path | High | src/domain/ledger.ts itemTotal; src/data/ledger.ts addDebt |
| Schedules | Working (domain); daily, weekly, 14/15-day, kinsenas, monthly, once and custom, final remainder | No audited agreed rescheduling | Changing agreements | Version plans with conserved balance | High | src/domain/ledger.ts dueAt/schedule/customSchedule |
| Utang details | Implemented; items, progress, payment history and installments | No debt search within large detail; no correction of original terms | Review | Keep original and corrected events | High | App.tsx mode detail; PaymentHistory.tsx |
| Partial/advance/late payments | Working (domain); FIFO and preview | Durable operation ID and date context gap | Duplicate risk | P0 idempotency, preserve FIFO | Critical | src/domain/paymentPreview.ts; collectionRecovery.ts; recordPayment |
| Fully paid | Working (domain); zero balance and no due rows | No closed lifecycle/archival workflow | Clutter | Derive settlement, preserve reopen on reversal | Medium | debt_balances; customerList.ts; collectionRecovery.ts |
| Corrections | Working (domain); regular reversal, original retained | Down payment and debt correction unsupported | Incorrect opening balance stuck | Design reviewed correction events | High | src/data/schema.ts migration3; reversePayment |
| Collections | Working (domain); debt-level filters, routes and group search | Duplicate navigation with customer queue | Confusion | One canonical entry point, preserve views | Medium | App.tsx; src/domain/collections.ts; routeSummary.ts |
| Collection center | Working (domain); seven customer filters, arrears, missed amounts and direct pay | No explicit promise amount/fulfillment state; partial definition | Follow-up accuracy | Add promise lifecycle and label partial | High | src/domain/collectionRecovery.ts; App.tsx |
| Calendar | Working (domain); 7/30 days, separate arrears | Arbitrary date navigation and promise overlay | Longer planning | Extend if field feedback supports | Medium | src/ui/CalendarScreen.tsx; src/domain/calendar.ts |
| Visit history | Working (domain); paged, promises and notes | Latest visit supersedes older promise; no completion event | Missed commitments | Add explicit lifecycle | High | src/domain/visits.ts latestVisits; src/data/ledger.ts visitHistory |
| Receipt | Working (domain); valid-only reference and current balance; native PDF/print | Historical balance, business identity, share delivery | Customer disputes | Clarify snapshot and test | High | src/domain/receipt.ts; App.tsx receipt; statementExport.ts |
| Customer statements | Implemented (native pending); complete history PDF, balance PNG, text/print | Long-text bound; stable page layout and native file handoff | Reliable proof | Test render/recipient; bounded export | High | src/domain/statements.ts; statementDocument.ts; StatementScreen.tsx |
| Collection reports | Working (domain); today/week/month, valid receipts, correction totals, CSV | Custom historical periods and closed day reconciliation | Cash accountability | Add date range and reconciliation | High | src/domain/reports.ts; csv.ts; App.tsx |
| Analytics | Working (domain); 7/30 receipt trends, aging, customer 7/30/90 insights | No as-of audit reconstruction; chart/device review | Collection planning | Keep factual, never score borrowers | Medium | src/domain/analytics.ts; paymentInsights.ts; AnalyticsScreen.tsx |
| Product catalog | Working (domain); add/edit/search, price copied at origination | Archive obsolete products | Clutter | Non-destructive inactive state | Medium | CatalogScreen.tsx; src/domain/catalog.ts; saveProduct |
| Bulk entry | Working (domain); 1–500 TSV customer rows, duplicate check, review | Historical financial import and exact reviewed-set guard | Migration effort | Staged validated import | High | CustomerImportScreen.tsx; src/domain/catalog.ts; importCustomers |
| Reminders | Working (domain), native pending; category toggles, daily digest, optional names | Permission status, expiry, repeated past promises | Missed calls | Improve delivery status and reconcile | High | src/domain/reminders.ts; src/data/reminderService.ts; ReminderScreen.tsx |
| App lock | Implemented (native pending); device auth, cover, background lock | External activity/draft lifecycle and recovery | Usability/privacy | Test lock during native file flows | Critical | src/ui/PrivacyGate.tsx |
| Database encryption | Implemented; SQLCipher and device key, fail-closed, legacy migration | Migration native verification and retained plaintext | Confidentiality/recovery | Verify safe migration/retirement | Critical | src/data/encryptedDatabase.ts; src/domain/databaseState.ts; app.json |
| Backup/restore | Partial; encrypted export, reselect/verify, empty-only restore, canonical comparison | Independent restore drill, export invariants, capacity and recovery UI | Permanent loss risk | P0 recovery gate | Critical | src/ui/BackupScreen.tsx; src/data/backupCrypto.ts; backup.ts; restoreLedger |
| Google Sheets | Partial and deliberately gated; workbook, nine tabs, typed cells, readback | OAuth setup, stable signing, live tests, edge cases | Not yet usable in public APK | Keep disabled until verified | High | src/data/googleSheets.ts; sheetsReport.ts; GoogleSheetsCard.tsx |
| Theme and language | Implemented; light/dark/system, EN/FIL/CEB preview | Detailed forms and labels untranslated; native layout review | Older users | Finish translations and accessibility | High | src/domain/appearance.ts; src/ui/AppearanceScreen.tsx; theme.ts |
| Android distribution | Partial; universal QA workflow, checksums and smoke | Latest candidate unpublished, physical install and stable signing | Users cannot test latest UI | Release gate before feature work | Critical | .github/workflows/android-preview.yml; app.json; GitHub Actions |
| Actual payment transfers/server | Not necessary for current scope; absent by design | None | Avoid unrelated risk | Keep offline ledger-only | Low | README.md; AGENTS.md; package.json; repository tree |

## Verification evidence

- [Phase 24 quality run 48837130360](https://github.com/donnelsimbajon-design/utang-tracker/actions/runs/48837130360): success; 71 Node tests passed, 12 Python SQLite tests passed, TypeScript and smoke syntax passed, Expo Doctor 20/20.
- [Phase 24 Android run 48837130411](https://github.com/donnelsimbajon-design/utang-tracker/actions/runs/48837130411): in progress at observation, no successful native gate established.
- [Phase 22 Android run 48835391772](https://github.com/donnelsimbajon-design/utang-tracker/actions/runs/48835391772): Gradle failed with Maven Central 429 after retries; install/publish skipped. Phase 23 runs cancelled.
- [Release list](https://github.com/donnelsimbajon-design/utang-tracker/releases): only Phase 16 published at observation, APK 95,133,428 bytes. Not v0.24.0.
- Synthetic 1,000 customers/100,000 installments test checks results, not physical-device timing or memory. Test rows repeat dates per debt and do not constitute an importable production dataset (schema unique debt/date). Native smoke is a narrow fictional cash/one-time journey, not a full acceptance suite. No independent rerun was performed during this audit.
