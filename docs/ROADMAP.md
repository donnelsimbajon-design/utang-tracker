# Roadmap

## Phase 1 — foundation and MVP
- [x] Product concept and architecture
- [x] Mobile design skill
- [x] TypeScript ledger and SQLite schema
- [x] Native screen source
- [ ] Android device validation
- [x] Initial CI passed
- [ ] Commit lockfile and run Expo Doctor

## Phase 2 — reliability
- [x] Encrypted logical backup and empty-ledger restore source
- [x] SQLCipher active database, device-bound key and verified logical migration source
- [ ] Native encryption/recovery drills, legacy plaintext cleanup and device performance validation
- [x] Regular-payment reversal with immutable audit history
- [ ] Correction device QA and down-payment correction workflow
- [x] Optional device-authentication app lock source
- [ ] Native authentication, lifecycle and privacy testing
- [x] Barangay / collection group filtering and customer editing in source
- [x] Synthetic high-volume grouping test added
- [x] Custom dates and amounts for new debts (schema v5)
- [x] Existing notebook debt entry with original dates
- [x] FIFO payment allocation preview and calendar progressive display
- [x] Due-now route summaries with distinct customer counts and drill-down
- [x] SQL dashboard totals and indexed keyset-paginated debt payment history
- [x] Collection visit history, follow-up queue, improved search and read-only consistency check
- [x] Unified due/follow-up reminders, receipt trends, aging and customer payment facts
- [x] Reusable product catalog and reviewed transactional spreadsheet customer entry
- [ ] Bulk historical debt/payment import, business branding and full database pagination
- [ ] Replace full snapshot for list/report reads and benchmark on Android
- [ ] Performance and accessibility review on Android

## Phase 3 — beta
- [x] Daily, weekly and monthly receipt summaries
- [x] 7/30-day collection calendar with separate arrears
- [x] Digital payment acknowledgments and share action
- [x] Collection CSV export and customer account statements in source
- [ ] Verify spreadsheet import and native share on Android
- [ ] Usability testing with fictional records
- [x] Android preview APK build profile
- [x] GitHub standalone QA APK workflow (isolated test package)
- [x] Initial Phase 4 QA APK built successfully
- [x] Phase 7 QA APK built successfully
- [x] Phase 10 branding, launcher icon, splash configuration and compact navigation/card UI source
- [x] Opt-in local due-customer reminders (rolling 30-day schedule, optional names)
- [x] Native date pickers with typed date fallback
- [ ] Verify notification delivery, cancellation and date picker on Android
- [x] Light/Dark/System theme preferences and partial EN/FIL/CEB dashboard/navigation localization
- [x] Gradle cache and bounded rate-limit retries
- [ ] Complete form, report, reminder and accessibility localization with native review
- [x] Phase 16 CI passed; universal APK inspection and emulator installation gate configured
- [x] Phase 16 Android 16 emulator gate and direct QA prerelease succeeded
- [ ] Install and verify latest QA APK on device
- [ ] iOS testing if needed

No real customer records until privacy and recovery gates are met.

## Phase 17 — iOS-inspired usability redesign
- [x] Shared neutral light/dark design tokens and typography; preserve system font and native dialogs
- [x] Home balance summary, grouped shortcuts, compact recent records, contextual Back and tab navigation
- [x] Collapsible collection schedule/group filters and clearer primary payment actions
- [ ] CI, Android 16 dashboard smoke and screenshot review for Phase 17
- [ ] Mom's physical-device usability feedback with fictional customers; long names, large fonts, dark mode and payment flow
- [ ] Complete localization and production signing/data recovery before real records

- [x] Phase 17 welcome guide, persistent first-launch preference and focused dashboard activity source
- [x] Dashboard tests for overdue/current split and valid recent receipts
- [ ] Verify new welcome and dashboard screenshots, first-run navigation and populated ledger on Android

## Phase 18–23 — customer records, collections and recovery
See [Customer records and recovery roadmap](CUSTOMER_RECORDS_ROADMAP.md). Complete Phase 17 Android smoke and verify actual recovery before using real records.

## Phase 18 — customer profiles and shareable records
- [x] Compact customer search and status filters, account profile, next future installment totals and per-debt payment actions in source
- [x] Full customer PDF and print, bounded balance-summary picture share, individual PDF receipt and print in source
- [x] Statement escaping, customer isolation and status tests added
- [ ] Native PDF/image/print output, Android profile flow, long names and recovery tests
- [ ] Private customer photos after encrypted attachment storage and backup support (deferred)

## Phase 19 — backup and sync
- [x] Grouped Backup & sync screen, manual encrypted Drive/Files sharing, selected-file verification and changed-ledger status
- [x] Restore preview and exact transactional comparison
- [ ] Native end-to-end external save/restore drill, stable signing
- [ ] Google OAuth and direct Sheets/Drive integration; requires owner-configured Google Cloud project and signing certificate

## Phase 20 — Google Sheets reporting pilot
- [x] Dedicated opt-in Google Sheets screen, Android authorization adapter and private workbook provisioning source
- [x] Nine report tabs, explicit typed values, atomic replacement and readback comparison, last verified export status and disconnect source
- [ ] Google Cloud owner setup, stable signing, live test account and real Android build/authorization QA
- [ ] Modern Google authorization migration before production; paged large exports and optional scheduled sync

## Phase 21 — payment insights
- [x] Dated per-debt FIFO replay of currently valid regular receipts; down payments only in receipts chart
- [x] 7/30/90-day received amounts, matured installment counts, current due/overdue, installment history and next unpaid dates
- [x] Tests for arrears, partial/early/late payments, corrections, multiple debts, out-of-range and empty activity
- [ ] Current CI and Android populated-ledger visual review; Google authorization remains disabled until configured

## Phase 22 — collection experience redesign
- [x] Unified customer collection queue, filters, catch-up preview, payment method in private note, follow-up date shortcuts and individual reminder preferences in source
- [x] Dashboard lifetime collections/customer count, customer list progress and next unpaid date, profile latest visit
- [ ] Current CI, native populated-ledger testing, dark mode, print and recovery QA; no production readiness claim

## Phase 23 — release hardening (incremental)
- [x] Prepared customer search, memoized filtering, statement item grouping, lazy charts and bounded installment rendering
- [x] Coalesced recurring reminders per customer, 1000-customer/100000-row synthetic regression coverage
- [x] Extended emulator QA source for offline customer/debt/partial payment and persisted balance/search
- [ ] Native smoke pass, visual review at small/large font and dark mode, recovery drill and stable signing
- [ ] Full SQL keyset paging and bounded snapshot/report reads (not yet implemented)
- [ ] Expo Doctor compatibility, Google configured live test, complete localization and production release

## Phase 24 — release candidate 0.24.0
- [x] Align React Native patch with Expo Doctor recommendation; make Doctor blocking in CI and APK build
- [x] Distinguish committed payment from display refresh error; prevent retrying an already saved transaction from the edit form
- [x] Versioned QA build metadata, signing evidence, diagnostics, extended customer profile and partial collection smoke source
- [x] Written user acceptance and independent recovery checklist
- [ ] Latest CI, APK publication, emulator screenshots, physical-device acceptance and independent backup restore
- [ ] Stable owner-controlled signing and Google OAuth configuration before production

### Phase 24 release candidate — native test repair
- [x] Run 48837130411 built signed 0.24.0 APK and installed/launched on Android 16. Welcome, dashboard, relaunch, offline customer creation and debt creation reached payment confirmation. Captured confirmation shows PHP150 received and PHP850 remaining on PHP1000 debt.
- [x] Diagnose UI test failure from actual XML: Android native dialog renders SAVE PAYMENT uppercase; test required exact mixed-case. Make selector case-insensitive and retain clickability preference. Capture confirmation before commit; check persisted receipt and partial queue afterward.
- [ ] Rerun full native gate; no public release until all checks pass. Physical-device and recovery gates remain open.

## Phase 25 — real-screen acceptance and compact profile
- [x] Published 0.24.0 QA APK passed core offline ledger test (48986002732); exact published bytes independently downloaded and verified in 48992614507, with core test again passing.
- [x] Extended acceptance caught an offscreen Add utang action: Android XML bounds [16,628][304,616] on 320dp emulator. Reviewed customer profile screenshot. Place single-debt Record hulog or empty-profile Add utang immediately after name; do not embed buttons in export capture. Slightly reduce profile heading size.
- [x] Exclude zero/inverted-area XML nodes when selecting controls or checking amounts; capture actual evidence. Require visible first profile action in core smoke. Version 0.25.0 and extend release gate to include daily item, catch-up, cancellation, promise and dark/large-text workflow.
- [ ] CI and full new native gate; exact published 0.25.0 APK not available until success.
- [ ] Physical-device feedback, signing, independent encrypted recovery, Google authorization, P0 export limits and durable payment identity remain pending.

## Phase 26 — backup safety (P0-B)
- [x] Align new description/item/note write validation; retain legacy long fields losslessly within format capacity.
- [x] Shared exact UTF-8 plaintext and row limits, preflight count on export, capacity indicator and 80% warning.
- [x] Clarify committed restore versus failed display refresh; compare current fingerprint after restore before recording verification.
- [ ] Full capacity enforcement/segmented backup, native independent restore and stable owner signing. Existing writes are not blocked solely by global capacity. No schema change or deletion.
- [ ] CI and native extended gate, live Google setup and physical-phone testing.

## Phase 27 — stable QA signing and safe upgrades
- [x] v0.26.0 published after extended Android smoke (49118741546).
- [x] Pinned published APK upgrade rehearsal and separate owner-key signing pilot source (no automatic production publication).
- [ ] Actual no-secret upgrade smoke results; owner protected environment and key setup; owner-key pilot run.
- [ ] Physical-device update and independent encrypted recovery; production signing, repeatable dependency lock and configured Google integration.

## Phase 28 — independent encrypted recovery rehearsal
- [x] Diagnose Phase 27 preflight failure: new apksigner emits V2 Signer: certificate SHA-256 digest; old selector missed it. Support both output formats and require a single signer and matching fingerprint.
- [x] Separate CI source/receiver emulators on exact published v0.26.0, fictional ledger only. Native encryption/share, external file reselect, tamper/wrong password rejection, restore preview, canonical comparison after restart and nonempty restore guard in test source.
- [ ] Run results and actual system picker/share behavior, physical second-device restore, owner signing, live Google configuration.

## Phase 29 — Google Sheets pilot safeguards
- [x] Extract and test privacy, link metadata, date freshness, atomic batch planning and full-tab readback validation. Existing Google pilot remains disabled by default.
- [x] Correct stale published APK acceptance target; upgrade test reached new dashboard with persisted PHP850 but customer row lookup failed, add explicit search.
- [ ] Native recovery source failed to detect share chooser in run 49123531939; receiver skipped. Inspect evidence and fix independently. No recovery success claim.
- [ ] Live OAuth setup, modern authorization migration, protected owner signing, native pilot and independent recovery remain mandatory.

## Phase 30 — durable receipt identity, recovery test repair
- [x] Minimal schema 9 adds local receipt-delivery journal only; immutable money rows and backup v4 remain unchanged. Same confirmation token returns same saved payment; a different payment cannot be recorded before the prior receipt is reviewed. Startup resumes an unacknowledged receipt. Atomic payment + journal write, explicit acknowledgment on Back. Existing schema 8 records migrate additively.
- [x] Tests for rollback, same amount distinct new confirmations and schema 8 upgrade; native tests still required. Journal is local operational metadata, intentionally excluded from backup; restored payments retain original IDs/history, but unresolved confirmations cannot be resumed across restore. No across-device exactly-once claim.
- [x] Phase 29 quality/native QA passed, published v0.26.0 build 49133656937. Upgrade rehearsal failed on legacy offscreen Save utang selector; add visible-node filtering. Recovery source evidence showed busy disabled controls after 120s, not proof of encryption failure; extend wait for native chooser.
- [ ] CI and native tests, independent backup restore, stable key and owner Google setup; historical as-of policy and global export capacity still pending.

## Phase 31 — release evidence and targeted test repairs
- [x] Phase 30 latest quality run 49137955915 passed 79 JS domain tests, 14 SQLite tests, and 20/20 Expo Doctor checks.
- [x] Inspect upgrade run 49137902965 artifact 16686109101: after actual 0.24.0 to 0.26.0 replacement, dashboard showed Total outstanding PHP850, collected PHP150, customer count 1, welcome state retained. Failure was test selecting non-clickable dashboard Customers text instead of clickable bottom tab. Correct selector and assert outstanding accessibility label.
- [x] Correct recovery script to wait for the actual post-share notice and allow slow password derivation during verification. These are test repairs, not evidence of a successful recovery.
- [ ] Latest 0.30.0 APK native receipt restart, schema 8 to 9 APK upgrade, recovery on separate installation, physical phone and owner signing. Google authorization remains disabled by default. Do not certify production.

## Phase 32 — backup interoperability release blocker
- [x] Full published 0.24.0→0.26.0 native in-place upgrade passed (49138947550), original fictional customer, PHP850 balance, welcome state.
- [x] Actual recovery diagnostic 16687302271 shows the export's own authenticated-decryption check failed, not just a chooser delay. Inspect Expo SDK 55 Android source: native fromCombined takes ByteArray; JS wrapper leaves base64 strings unchanged. Pass explicitly decoded bytes and fixed 12-byte nonce/16-byte tag; maintain original envelope and 600000 PBKDF2 rounds, self-check and authentication.
- [x] Add encoding/interoperability tests and make separate-emulator recovery a required gate before publishing new QA APKs. Test exact built bytes, not old pinned faulty APK.
- [ ] Verify new native round trip, recovery, 0.26→0.32 upgrade and physical device; owner signing and Google authorization pending. Do not use real records yet.

## Phase 33 — verify exact candidate and publication blocker
- [x] v0.32.0 quality run 49141148740: 82 JS + 14 SQLite = 96 tests, 20/20 Expo Doctor. v0.30.0 native install/extended acceptance passed in 49138947529; release creation returned HTTP 403 despite declared contents: write. No public v0.30.0 release.
- [x] Add separate exact-run schema 8→9 migration/receipt test, triggered after candidate recovery succeeds or manually dispatched. No restart of current APK build; no application or schema changes.
- [ ] v0.32.0 native and recovery outcomes, schema upgrade outcome, publication permission resolution, physical acceptance and owner signing. No production approval.

## Phase 34 — verified v0.32.0 QA release
- [x] Run 49141148773 passed apk, install-smoke, independent recovery source and receiver, and publish. Exact public APK 96,169,379 bytes; SHA256 89227b84731a3d763702932167be5224c1974149ac54cb51aaa407c52a45946c.
- [x] Run 49147781945 passed exact schema 8→9 migration (PHP850 preserved; new PHP50 receipt survives restart; final PHP800).
- [x] 96 automated tests and 20/20 Expo Doctor. Document physical owner acceptance and remaining release gates in PHASE34_OWNER_ACCEPTANCE.md.
- [ ] Physical independent recovery, owner signing, actual reminder delivery, PDF/print and Google consent. Feature freeze; production not approved.

## Phase 35 — exact published APK retest
- [x] Independently download original build artifact 16688167907, verify SHA-256 matches public release metadata (89227b84731a3d763702932167be5224c1974149ac54cb51aaa407c52a45946c), exact 96,169,379 bytes, ZIP integrity and four native ABIs.
- [x] Inspect actual Android XML from artifacts 16688791785 and 16690127199: recovered receipt UT-000001 PHP150 and PHP850 remaining; dark/large profile, missed payment/collection split, canonical recovery 2 customers, 2 debts, 2 payments, 19 total rows, PHP1700 outstanding; nonempty restore guard.
- [x] Retarget standalone acceptance workflow to exact published v0.32.0; verify checksum, size and installed version before existing extended offline tests. No source APK rebuild or new release.
- [ ] Fresh published-binary acceptance outcome, physical phone/notification/print and owner signing remain pending.
