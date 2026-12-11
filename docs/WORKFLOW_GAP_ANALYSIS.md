# Workflow gap analysis

**Audit baseline:** Utang Tracker 0.24.0, commit [3393e36b522950c7fd8cefb67209a73dffaf741d](https://github.com/donnelsimbajon-design/utang-tracker/commit/3393e36b522950c7fd8cefb67209a73dffaf741d). Audit date: 2026-12-12. Read-only repository/source and CI review; no production records accessed, no changes to app code, database, or workflows. Evidence paths and function names refer to this immutable baseline. The file tree was enumerated (not truncated); runtime architecture and relevant code paths were inspected. Not every test body or UI interaction was independently executed, and an attempted bulk retrieval of all files exceeded the connector call limit. Findings described as risks require verification on disposable data. Native functionality is not certified by a passing domain test.

## Real-world journeys

| Workflow | Current behavior | Gap/failure | Desired acceptance | Findings |
|---|---|---|---|---|
| New customer | Create name/contact/group; stable numeric ID | Duplicate warning absent, no archive | Search similar identity before save; allow distinct people; preserve ID | G10–12 |
| Change customer details | Update same ID, debts stay attached | Old name/group not audited; receipt uses current name | Track changes, preserve historical identity policy | G12 |
| Many debts/customer | Independent plans, explicit debt selection | Single collection across two debts requires separate entries | Record split only after preview; all-or-none transaction | G16 |
| Cash/item origination | Exact centavos, plan preview, atomic insert | Incorrect principal/item/customer cannot be corrected; down payment forced to original date | Reviewed correction with original entry retained | G13–15 |
| Weekly vs daily vs kinsenas | Independent schedules, custom, last smaller installment | No negotiated plan revision | Original schedule retained; new future plan conserves remaining principal | G15 |
| Fully settled debt | Balance zero, excluded from queue | No archive or closed-note; reversal can reopen | No deletion; reopened due entries visible | G10/G47 |
| Late/missed payment | Overdue stays on original date, FIFO oldest first | Historical overall balance as of missed day unavailable | Show original installment, remaining, current balance, audited history only | G18 |
| Partial/advance | Current unpaid rows allocated oldest first, review/confirm | Crash retry duplicate, unclear invalid amount, partially paid filter narrower than debt status | Durable operation key; clear error; exact allocations | G04/G19/G36 |
| Promise but no payment | Visit with follow-up; latest visit controls queue | No explicit promise amount, completion, missed state or supersession audit | Promise events, due/missed/fulfilled transitions, no schedule change | G17 |
| Daily route | Due-by-route, debt queue and customer center | Duplicate navigation; promises separate from calendar | One primary collection journey, optional route and promise overlay | G34/G45 |
| Daily/weekly/monthly report | Valid receipts current period, corrections separate, current outstanding | No cash-on-hand reconciliation or arbitrary history | Method-based daily close, date-range exports, current-valid vs as-of | G20–22 |
| Customer requests balance | Statement and receipt share, PDF/PNG/print | Native output unverified; receipt current balance can change later | Test exact recipient, complete PDF, explicit as-of balance | G23–24 |
| Enter old notebook | Bulk customer TSV, manual debts/payments original dates | No financial batch import; reviewed count not full identity | Validate dry-run mapping, totals, idempotent commit | G25–26 |
| Phone lost | AES-GCM logical backup; manual Drive save and verify | No independent restore evidence or automatic encrypted upload; settings not included | Restore on second empty device, compare all rows | G02–09/G31/G46 |
| Phone crashes during write | Serialized writes, transactions, constraints | No operation ID across process death | Fault injection before/during/after commit, safe retry | G04/G48 |
| Device clock changes | Device local today, UTC date arithmetic | Mixed snapshot day, future receipts accepted in backup | Explicit as-of date and consistency check | G08/G35 |
| Phone upgrade | QA and production package isolated, system backup disabled | QA signing may differ; no safe update proof | Same signed package update preserving SQLCipher key/data | G01/G07 |
| Google reporting | Gated one-way snapshot; atomic managed tab replacement and readback | Live OAuth unconfigured, date stale risk and failure recovery | Real authorization, verify same file and all data, never import sheet edits | G29/G30 |
| Two devices | Local-only; no two-way sync | Concurrent transactions not supported | Keep single-device until event conflict design approved | G32 |
| Accessibility | Native system font and theme, preview localization | Missing full translations, dirty back, device visual proof | Older user completes core journey independently | G34/G36/G37 |

## Worked reconciliation example

Fictional daily PHP 1,000 debt, PHP 100 installments; no down payment. Day 1 paid PHP 100 -> outstanding 900. Day 2 no payment -> 100 unpaid, no new receipt. Day 3 due now 200 (100 arrears + 100 today); record 150. FIFO applies 100 to day 2, 50 to day 3, outstanding becomes 750, due now 50. Day 4 if no other payment, due now 150. Payment method is informational; no late fee, doubled principal, automatic transaction or silently shifted schedule. This is the existing intended model, tested in domain tests/paymentPreview.test.cjs and collectionRecovery.test.cjs. Do not implement a second allocator.

## Failure-path matrix for disposable native testing

| Event | Required outcome |
|---|---|
| Cancel confirmation or invalid amount | No receipt row, no change to total; useful inline feedback |
| Tap save repeatedly / process dies after commit | Exactly one intended receipt; durable lookup on retry |
| Wrong date or clock rollback | Do not silently count future money in today's collection; review flagged dates |
| Incorrect regular receipt | Original retained, correction recorded once, remaining balance reopens |
| Corrupt or wrong-passphrase backup | No writes, clear error, original external file retained |
| Storage full / interruption during backup | Previous valid external file untouched; no verified-success stamp |
| Restore to nonempty ledger | Reject atomically, no partial overwrite |
| Native file picker while app lock enabled | Auth still required; safe continuation or explicit cancellation; no lost/duplicate operation |
| Unavailable Google account/internet | Local ledger unaffected; no sync success stamp |
| Sync timeout after server commit | Retry deterministic same workbook, no duplicate report; verification required |
| App not opened for 31 days/permission revoked | Status honest; in-app due queue authoritative |
| Device upgrade/signature conflict | Preserve existing install and independent backup; never advise destructive reset |
| Very long names/notes, large amounts, large font | Exportable validated data and readable screens, no clipped submit |
| 1,000 customers and valid distinct installment dates | Measure real p95 launch/list/search/save, memory and export; no invented performance claims |

Evidence of actual executed tests: linked CI in EXISTING_FEATURES.md; native matrix remains a proposed QA plan. No live customer data, physical device, printer or Google account was accessed.
