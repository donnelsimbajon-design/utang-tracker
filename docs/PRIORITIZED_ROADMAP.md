# Prioritized roadmap (approval required)

**Audit baseline:** Utang Tracker 0.24.0, commit [3393e36b522950c7fd8cefb67209a73dffaf741d](https://github.com/donnelsimbajon-design/utang-tracker/commit/3393e36b522950c7fd8cefb67209a73dffaf741d). Audit date: 2026-12-12. Read-only repository/source and CI review; no production records accessed, no changes to app code, database, or workflows. Evidence paths and function names refer to this immutable baseline. The file tree was enumerated (not truncated); runtime architecture and relevant code paths were inspected. Not every test body or UI interaction was independently executed, and an attempted bulk retrieval of all files exceeded the connector call limit. Findings described as risks require verification on disposable data. Native functionality is not certified by a passing domain test.

## Priority definitions

P0: block real records/release if unresolved. P1: essential business workflows. P2: usability, operations and measured performance. P3: advanced automation. P4: optional future capabilities. Priorities reflect impact, not estimates. No implementation has been approved in this audit.

| Priority | Work package | Findings | Depends on | Exit gate |
|---|---|---|---|---|
| P0-A | Release candidate and reproducible Android build | G01,G07,G38,G42 | Owner signing setup; verified package compatibility; build infrastructure | Current version/digest, mandatory tests, emulator and physical install/upgrade |
| P0-B | Export-safe validation and backup capacity | G02,G03 | Audit existing fields/limits; design lossless compatibility | Every accepted boundary record exportable or explicit safe capacity warning; no silent truncation |
| P0-C | Native recovery and key/migration/lifecycle | G05,G06,G09,G46 | P0-A/B, separate empty test device | Independent external file restore, exact canonical rows, wrong-password and crash tests; safe locked picker/share |
| P0-D | Durable payment identity and business-date consistency | G04,G08,G35,G48 | Approved minimal schema/event proposal, backups | Exactly-once intent across retry/restart; consistent as-of; prior backups compatible |
| P1-A | Customer lifecycle and duplicate review | G10,G11,G12,G47 | P0-C/D | Non-destructive archive, audited identity changes, reopened balance visible |
| P1-B | Audited correction and agreed rescheduling | G13,G14,G15,G18 | P0-C/D; design schedule/adjustment event model | Exact principal/paid/balance conservation and replay, migration tests |
| P1-C | Promises and reliable owner reminders | G17,G27,G28 | P0-A/D; no automatic customer messaging | Fulfilled/missed/replaced lifecycle; native permission/delivery evidence |
| P1-D | Payment methods, historical reports and daily close | G20,G21,G22 | P0-D, P1-B date/audit policy | Cash/GCash separated, close reconciliation, arbitrary ranges and correction semantics |
| P1-E | Real Google Sheets connection | G29,G30 | P0-A/C; owner OAuth and consent configuration | Dedicated private workbook, actual account test, repeat sync, permissions, stale detection; reporting only |
| P1-F | Native statements and migration tooling | G23,G24,G25,G26 | P0-A/B/D, P1-B as-of semantics | PDF/PNG/print QA; exact reviewed import set; rollback and no duplicates |
| P2-A | Mobile workflow and accessibility | G19,G34,G36,G37,G45 | Physical feedback from P0-A; reuse existing theme | Older user completes core flows, full Filipino/Bisaya coverage, TalkBack/large text |
| P2-B | Indexed reads and performance | G33 | P0-B/D; real-device benchmark | Keyset pagination, bounded snapshots/export, measured responsiveness at representative scale |
| P2-C | Optional split collections, branding, catalog and support | G16,G39,G40,G41,G42 | P0-D, P1-B; user feedback | Atomic split, clear business label, archive catalog, redacted support |
| P3-A | Verified automatic encrypted cloud backups | G31,G46 | P0-B/C, P1-E auth; separate consent | Version retention, upload/readback proof, network retry and second-device recovery |
| P3-B | Collection planning analytics refinements | G18,G45 | P1-B/C/D | Reliable dated event history; no credit scores; accessible charts |
| P4-A | Private customer photos | G43 | P0-C, attachment security/consent and storage design | Optional encrypted attachment, remove and restore test |
| P4-B | Multi-device collaborative ledger feasibility | G32 | All recovery/identity and sync fundamentals; actual owner need | Separate architecture/security approval; conflict proof, no live rollout before tests |
| Out of scope | Interest, penalties, actual transfers, scoring | G44 | Separate explicit product/legal decision | Do not build by default |

## Execution sequence

1. Do not start a new feature phase merely because CI is green. Check run 48837130411 and published release. If native build fails, diagnose actual logs, not the UI by assumption.
2. Request approval for P0 safety work only. First align write and backup limits, define durable idempotency/date model, and agree safe migration/recovery acceptance. Implement/test in isolated branch before merging. No destructive cleanup of legacy files or existing data.
3. Complete current release native gate and independent physical acceptance/recovery drill with fictional data. Stable signing and safe update are prerequisites for owner's real records.
4. P1 customer/debt corrections, promises, reconciliation, import and real Google configuration after P0. Prioritize by daily owner pain, not number of screens.
5. P2 measure and polish existing Apple-inspired screens; P3 optional encrypted cloud backup only after restore proof. P4 photos/multi-device only if justified.

## Approval checkpoint

Recommended next authorized work: **P0 stabilization and recovery**, not another general UI rebuild or Phase 25 feature batch. Present each design and migration plan before code change. QA signoff records commit, APK digest, model/Android version, date, result and redacted evidence. The reports alone are discovery deliverables and do not change app functionality.
