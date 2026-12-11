# Improvement recommendations

**Audit baseline:** Utang Tracker 0.24.0, commit [3393e36b522950c7fd8cefb67209a73dffaf741d](https://github.com/donnelsimbajon-design/utang-tracker/commit/3393e36b522950c7fd8cefb67209a73dffaf741d). Audit date: 2026-12-12. Read-only repository/source and CI review; no production records accessed, no changes to app code, database, or workflows. Evidence paths and function names refer to this immutable baseline. The file tree was enumerated (not truncated); runtime architecture and relevant code paths were inspected. Not every test body or UI interaction was independently executed, and an attempted bulk retrieval of all files exceeded the connector call limit. Findings described as risks require verification on disposable data. Native functionality is not certified by a passing domain test.

## Decision: stabilize, do not rebuild

Keep Expo/React Native, SQLCipher, centavos, FIFO and Apple-inspired design tokens. The core product is already present. The most valuable improvements are safety and operational completeness rather than another broad redesign. The app is a recording tool, not a lending, accounting, credit-scoring or payment platform. No code or schema edits are authorized by this audit.

| Recommendation | Why it matters | Dependencies / boundary | Acceptance evidence |
|---|---|---|---|
| R1: release evidence and stable signing (G01/G07/G38) | Users have no verified current APK | Resolve build infrastructure, reproducible dependencies and owner-controlled credentials; never commit secrets | Expo Doctor, CI, signed versioned APK, native smoke and physical install/upgrade |
| R2: backup invariants and capacity (G02/G03/G05/G06/G09) | Every accepted write must be recoverable | Shared validation and lossless migration design; measure size, independent restore | Boundary tests; restore all rows/corrections on second device; original backup retained |
| R3: durable write/retry identity (G04/G08/G35/G48) | Prevent duplicate collections and inconsistent dates | Approved operation ID schema/event design; no heuristics that block legitimate same-day payments | Process-kill and rollback tests; receipt ID recovered; consistent business date |
| R4: audited debt lifecycle (G10–G15/G47) | Owner must correct mistakes, manage inactive suki | Safety gate first; explicit archive, adjustment/void, down-payment correction, versioned schedule | Conservation of principal, history and backups; reopen if reversed |
| R5: promise workflow (G17–G19/G45) | Missed commitment is not a changed installment | Independent promise event/status with optional amount and linked debt; avoid duplicate collection engine | Today/late/fulfilled filters, follow-up reminders and no monetary side effects |
| R6: daily close and method (G20–G22) | Owner needs actual recorded receipts vs cash/GCash received | Structured method and date semantics before reconciliation; expenses separate from ledger | Method totals, counted cash difference, custom report range, correction audit |
| R7: import and identity (G11/G12/G25/G26) | Notebook migration and wrong-customer payments | Dry run, normalized mappings, exact reviewed fingerprint, transactional operation key | Duplicate handling, totals, rollback and import reconciliation |
| R8: trustworthy reminders (G27/G28) | Core collection task depends on useful reminders | Notification permission and native schedule tests; avoid background promises | One digest, permission/expiry visible, no customer contact by default |
| R9: cloud reporting and recovery (G29–G31/G46) | Phone loss protection and readable records | Recovery baseline first; stable signing, owner Cloud project, modern official auth, drive.file, independent opt-ins | Verify file ownership, repeat sync, revoked access, timezone, large reports, cloud restore |
| R10: mobile workflow polish (G19/G33–G37) | Older user should complete flow without instruction | Native feedback and screen timings first; preserve shared palette and components | 320–430dp, text scaling, TalkBack, contextual Back, error states, measured speed |
| R11: document and business identity (G23/G24/G39/G41/G42) | Customer proof and support accuracy | Validate native share/print; redacted diagnostics and optional business identity | Complete PDF, right customer, corrected status, verified file handoff |
| R12: catalog and private photos (G40/G43) | Reduce clutter, distinguish similar names | Attachment encryption, consent, backup/restore before photos | Archive catalog without changing historic price; remove/restore private photo |
| R13: multi-device feasibility (G32) | Only worthwhile if multiple collectors actually need it | Explicit ownership/auth, globally stable IDs, conflict resolution, audit log, encryption and recovery | Concurrent offline conflict simulation before any production sync |

## Independent product opportunities

- End-of-day close: compare actual cash counted with recorded cash collections; GCash and bank transfers separate. This solves a real cash reconciliation problem, not an automatic bank integration.
- Customer duplicate review and archived records: active list remains clean without deleting history; correction may reopen account and must surface it.
- Reviewed import of existing notebook balances and historical receipts: migration with opening/closing totals, no invented payment dates. If history unknown, explicitly represent opening-balance provenance only after design approval.
- Promises that can be fulfilled, missed, replaced or cancelled as separate events: recording a no-payment visit does not invent monetary activity.
- Business identity and clearly dated customer acknowledgment: customer recognizes issuer; no claim of official tax receipt.
- Backup health on Home: show last externally verified copy and stale status, distinguish from cloud-report date; no false claim that selecting a local file proves cloud persistence.
- Redacted help/support diagnostic: version, package, build commit, error code, receipt operation ID only where safe; no names/notes/amounts in public logs.
- Optional route ordering and follow-up overlay rather than duplicating a third collection screen. Customer payment insights remain factual and private.
- Optional recurring encrypted cloud backup and multi-device later, not required for the current single-owner workflow.

## Explicit non-recommendations

Do not rebuild, add interest/penalties automatically, score or blacklist customers, send unsolicited automated customer messages, use spreadsheet edits as authoritative ledger writes, invent historical balances, delete old transactions, or enable fake Google authorization. Do not add server infrastructure merely because cloud reporting exists. Avoid a second theme redesign before real usability findings. Keep private business data outside public GitHub.

## Definition of done

A signed current QA APK installs on the intended Android handset and can be upgraded without losing the ledger. Owner independently creates customers, daily/weekly/item debts, records partial/catch-up payments and corrections, checks reminders and statements, and restores an encrypted backup on a different empty installation. Exact balances and receipts agree. Native lifecycle and date/duplicate edge cases pass. Production release is a separate decision after evidence. No claims of physical or cloud verification without completed tests.
