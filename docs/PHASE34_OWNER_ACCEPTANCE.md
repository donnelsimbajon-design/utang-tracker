# Phase 34 — verified QA release and owner acceptance
## Release identity (verified December 14, 2026, Philippine time)
- Version 0.32.0, Android QA package com.donnelsimbajon.utangtracker.qa.
- Build commit de70530e0eef7562f7e46b9e43c1f0ccccce734f. Release https://github.com/donnelsimbajon-design/utang-tracker/releases/tag/qa-phase32-49141148773-1.
- APK: https://github.com/donnelsimbajon-design/utang-tracker/releases/download/qa-phase32-49141148773-1/utang-tracker-QA.apk
- Exact size: 96,169,379 bytes. SHA256: 89227b84731a3d763702932167be5224c1974149ac54cb51aaa407c52a45946c (GitHub release asset metadata).
- Quality 49141148740 and 49141993710: 82 JS + 14 SQLite tests; Expo Doctor 20/20.
- Native 49141148773: apk, install-smoke (151171811458), recovery/source (151176386853), recovery/receiver (151182586597) and publish-qa all successful. Source log explicitly confirms encrypted export and external file matching the original. Receiver log explicitly confirms wrong password and tampering rejection, restored original canonical fingerprint and balance on separate fresh emulator, and nonempty restore refused.
- Exact candidate migration 49147781945 (151187392546) passed: published 0.26.0 upgraded to candidate 0.32.0 without uninstall, original PHP850 balance preserved, new PHP50 receipt reopened after process restart, final PHP800. Prior 0.24→0.26 rehearsal also passed.
- Release authorization previously failed for 0.30.0; publication of this release succeeded. No permission bypass performed. These are QA signatures, not evidence of stable owner key custody or future signing consistency.
## Owner acceptance on physical phones
Use fictional data only. Do not uninstall, clear storage, downgrade, or root any phone. If an existing installation contains real data, stop before changing it; retain records and independent copies. Use a separate empty test phone if possible.
1. In Chrome open the public release URL above. Confirm full download 96,169,379 bytes (about 96.17 MB). Install as an update only if Android accepts its signing identity; record the exact error if rejected. Record device model, Android version, version shown in Tools, date, and release tag. Never override a certificate mismatch.
2. Offline create QA Marylyn with one-time cash utang PHP1000; record PHP150 cash. Remaining PHP850. Force-close before pressing Back on the receipt, reopen; receipt PHP150 and balance PHP850 should appear. Acknowledge, verify exactly one payment in history. Record another deliberate PHP50; PHP800 and two payments. Search Marylyn by name and verify balance.
3. Add QA Daily item utang PHP1000, PHP100/day, starting two days ago. Due now PHP300. Record PHP150; remaining PHP850, overdue PHP50, today PHP100, due now PHP150, tomorrow PHP250 if nothing else paid. Cancel a payment review and verify no change. Record a promise for today without changing debt/schedule. Verify collection queue. Add independent weekly and kinsenas sample debts to check schedule dates.
4. In Backup & sync choose a unique test passphrase (never share it with anyone or include it in test notes). Export to Drive or Files, confirm the external file actually exists, then select that copy in Verify and confirm current-ledger match. Store the test passphrase separately. On a separate empty physical installation select Restore, verify counts/balances, confirm restore, restart and verify original external file again. Wrong passphrase must reject; existing records must not be overwritten. Never restore into the source phone or erase it to simulate loss.
5. On sample customer profile share PDF and picture to a controlled destination; print preview; verify correct names, amounts, payment history where applicable and no unrelated customer's information. No real data or public upload.
6. Enable reminders with permission, configure a future reminder near current time, test delivery with app backgrounded and screen locked. Check privacy settings, dark/light, font scale and one-handed navigation with owner. Record observed delivery time rather than assume.
7. Owner-controlled signing remains a separate gate: dedicated key, protected environment, custody/offline copies, actual owner-signed update rehearsal. Google live reporting remains disabled in QA; configure only after signing and consent setup. Encrypted recovery and Sheets reporting are distinct.
## Acceptance record (complete locally; never put real names, passphrases or financial records in public GitHub)
Device / Android / release tag / date:
Install/update result:
Payment/restart/history result:
Collection schedule result:
External backup and second-device restore result:
PDF/image/print result:
Notification delivery result:
Owner accessibility feedback:
Redacted evidence and unresolved blockers:
Overall: pending physical acceptance.
## Go/no-go
Automated recovery and schema migration now pass for exact v0.32.0 QA. Production NO GO until physical owner acceptance, independent physical recovery and stable owner-controlled signing are demonstrated. Notifications, print and live Google still require native validation. No new feature or application schema change in Phase 34; retain exact verified APK.
