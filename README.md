# Utang Tracker

Android-first, offline digital collection ledger for cash and item-based utang. No payment processing, bank integrations, accounts, or cloud services.

## Local development

Requires Node.js 22.13+ and npm. Install compatible dependencies, then start Expo:

```sh
npm install
npx expo install --fix
npx expo-doctor
npm run typecheck
npm test
npm start
```

Use an Android emulator or an SDK 55-compatible Expo Go/development build. For a native Android development build, install Android Studio and run `npx expo run:android`. Confirm native dependencies with Expo Doctor. An APK is not included.

## Initial MVP scope

- Customers with optional contact info; multiple debts per customer
- Cash and multiple-item utang; optional down payment
- Daily, weekly, every 14 days, every 15 days, kinsenas, monthly and one-time schedules
- FIFO allocation, partial and advance payments, overdue balances, history
- Local SQLite persistence, atomic debt/payment writes, overpayment protection
- Dashboard, searchable customer/debt records and collection filters

## Before production use

Regular-payment correction and receipt summaries are implemented in source. Backup/restore device verification, app lock, database encryption, down-payment correction, CSV export and device-level QA are pending. Do not store real customer records until backup, recovery, privacy and on-device validation are complete. Android system backup is disabled. This is a development project, not a verified release.

Never commit database files or customer data to this public repository. Generate and commit a package-lock.json after Expo dependency checks.

See [backup and Android release gates](docs/BACKUP_AND_RELEASE.md). Portable encrypted backup and empty-ledger restore source are beta; do not store real customer data until native recovery is verified.

Collection planning: 7/30-day calendar and shareable payment acknowledgments are implemented in source. Acknowledgments are personal ledger records, not official tax receipts.

Business reporting: customer statements and Excel-compatible CSV collection export are implemented in source. CSV is plaintext; share with trusted recipients only. See docs/REPORTING_AND_PRIVACY.md.

Custom installment plans accept independent dates and amounts, with an exact balance check. Existing agreements are not rescheduled by this feature.

Optional device-authentication app lock is implemented in source. It is not database encryption. Backup logical payload v2 preserves custom schedules; use this or a newer version to restore, and keep old backups.

Existing notebook records can be entered with their original utang dates and previous hulog dates. Payment entry previews current FIFO allocations and resulting balances.

Phase 10 adds the ledger/checkmark brand, native icon and splash configuration, compact customer cards and a reorganized Home and Tools interface. Native visual QA is pending.

Collection reminders are opt-in in Tools. Named notifications are optional; scheduled alerts are refreshed after ledger reads for the next 30 days. Device notification permissions and native testing are required.

Appearance preferences: Light/Dark/System and English/Tagalog/Bisaya dashboard/navigation preview. Detailed localization and native visual QA remain pending.

Native SQLCipher is now required by the development app. Expo Go cannot open the ledger. A verified logical migration retains any original plaintext database for recovery; do not enter real records until native recovery and safe cleanup are tested. See docs/DATABASE_ENCRYPTION.md.

Collection visits and follow-up commitments are tracked separately from monetary records. Backup v3 includes visit history, with backward import of v1/v2. Use the latest app version for restore.

Phase 15 adds grouped promised-payment/follow-up reminders, 7/30-day valid receipt trends, overdue aging, and objective customer payment facts.

Phase 16 adds a reusable product catalog and reviewed bulk customer entry from spreadsheet rows. Backup v4 includes the catalog; older backups can be imported. Historical debt/payment bulk import remains pending.

Android installation: see [installation troubleshooting](docs/INSTALL_ANDROID.md). The QA workflow now attempts an emulator installation/launch check before publishing a direct APK as a GitHub prerelease. Use fictional data only.
