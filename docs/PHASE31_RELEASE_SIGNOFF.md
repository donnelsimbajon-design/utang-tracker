# Phase 31 — release sign-off checklist
Evidence baseline: commit 42e53192eeab49c15f93741d39b63390facbb39d. Latest quality run 49137955915 passed TypeScript, 79 JS tests, 14 SQLite tests and 20 Expo Doctor checks. Latest published at audit: QA v0.26.0, tag qa-phase26-49133656937-1, 96,164,943 bytes, SHA256 bc8eadcf97dca2606af91ff4cc0fa06d819d70ac98560d1e87b66b13a04b4800. Phase 30 native run 49137956085 pending. No new public APK claimed.
## Evidence gates
- [x] Domain and database tests for schema 9 payment journal.
- [x] Published 0.26.0 extended Android acceptance.
- [x] Partial upgrade evidence: 0.24.0 to 0.26.0 installed in place with original dashboard values (run 49137902965); profile verification failed because test selected dashboard statistic. Corrected selector, still require full rerun.
- [ ] Native v0.30.0 force-stop after receipt save; reopen receipt; acknowledge once; exact balance persists.
- [ ] Actual 0.26.0 to 0.30.0 migration on existing fictional ledger (after exact APK publication). Compare original receipt, debt, installment, correction and profile history. Never downgrade schema 9.
- [ ] Separate encrypted recovery: export, reselect independent copy, wrong passphrase, tamper rejection, canonical restored ledger, restart, nonempty guard. Recovery run 49137902936 still running at audit; cannot claim pass. Selector/timeouts corrected in follow-up. Physical device recovery and share target remain separate.
- [ ] Owner-controlled stable signing, approved key custody, physical-device update and restore on empty receiver.
- [ ] Native PDF, printing, reminder delivery, accessibility with actual owner. Live Google authorization and consent, private workbook and retry; disabled in ordinary QA.
## Owner acceptance
Use fictional data only for now. Record phone model, Android version, APK tag and digest, test date, expected and actual balance, redacted screenshots. Confirm independent encrypted file remains readable with passphrase. Never remove an installed ledger, clear data or expose private credentials to debug update errors. Production go/no-go remains NO GO until safety gates pass. No app schema, UI or monetary logic changes in Phase 31; changes limited to test selectors and evidence documentation.
Phase 32: full fixed-pair 0.24→0.26 upgrade passed (49138947550); recovery diagnostic confirms fresh encryption self-check fails on old APK. New release gate requires independent recovery; no production signoff until actual pass. Existing v0.26.0 should remain fictional-data-only; no uninstallation or downgrade.

Phase 33: 96 automated tests and 20/20 Expo Doctor on v0.32.0 source. v0.30.0 native acceptance passed, publication HTTP 403. Separate exact-candidate schema9 workflow added; requires APK, native acceptance, source and receiver recovery successes before testing migration. Pending until run completes. No signing or OAuth changes.

Phase 34: all candidate emulator recovery and migration gates passed and v0.32.0 published. See PHASE34_OWNER_ACCEPTANCE.md for immutable release identity, exact jobs/log evidence and physical acceptance checklist. Production still NO GO pending owner/physical checks and stable signing.
