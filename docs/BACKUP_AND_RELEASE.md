# Portable backup beta and Android release gate

Backup is a versioned logical export of every ledger table under the serialized transaction boundary. This supersedes the earlier raw SQLite snapshot proposal: no live WAL file copying or importing executable SQLite schema. Native Expo Crypto AES-256-GCM with random nonce, random 16-byte salt and PBKDF2-HMAC-SHA256 (600,000 rounds via noble-hashes) protect the file. No plaintext file is written; the owner must retain the passphrase and save the encrypted file outside app storage. Strong passphrases are essential. Native recovery remains unverified. Phase 13 introduced SQLCipher for the active database, with retained legacy plaintext migration copies requiring separate review.

Restore is deliberately limited to an empty ledger. It validates the format, row shape, references, installment totals, item totals and active balances before inserting known columns with parameters. Original IDs, dates and reversal records survive. All writes are in one transaction; no existing data is deleted. Size limit: 64 MiB encrypted envelope, 250,000 logical rows, 32 MiB plaintext export. Legacy unknown-frequency records may be rejected by an older schema constraint; do not discard a backup on a restore error. Do not enter real data before Android recovery tests pass.

## Required native recovery checks
- Create fictional customers, cash and item debts, daily/kinsenas/weekly schedules, partial and corrected payments.
- Export, save externally, reinstall a test build, restore, compare exact balances and history.
- Test wrong passphrase, damaged file, oversized file, nonempty database, interruption, app restart, and slow low-end devices.
- Verify no unencrypted file, no key/passphrase logging, app background/privacy controls and performance.
- Enable at-rest encryption through a separately reviewed migration and test secure key loss/recovery.

## Android internal APK
The preview EAS profile requests an APK (not Play Store AAB). Owner must link an Expo project and authenticate:
```sh
npm install
npx expo install --fix
npx expo-doctor
npm run typecheck
npm test
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
```
Do not commit signing keys, credentials or customer files. No APK is claimed until a build succeeds and installation is tested.

References:
- https://docs.expo.dev/versions/v55.0.0/sdk/crypto/
- https://docs.expo.dev/versions/v55.0.0/sdk/filesystem/
- https://docs.expo.dev/versions/v55.0.0/sdk/document-picker/
- https://docs.expo.dev/versions/v55.0.0/sdk/sharing/
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- https://docs.expo.dev/build-reference/apk/

## GitHub QA APK workflow
A GitHub Actions workflow builds a standalone, debug-key-signed QA release artifact using Expo prebuild and Gradle. It uses an isolated .qa application ID so test installations do not replace a future production installation. This is not a production release, signing identity is not guaranteed stable across runners, and it must only contain fictional data. It runs on workflow creation/update and is manually runnable afterward. Download the APK artifact only once the run has succeeded; verify the published checksum and test installation. Do not publish QA artifacts to Play Store.

Phase 16 installation hardening: public direct APK prerelease only after archive, signature, ABI, alignment and Android 16 emulator installation/launch checks. See INSTALL_ANDROID.md. Build success is not physical-device verification.

## Phase 19 backup and sync
Manual share to Drive or Files, not direct OAuth. After saving externally, choose the saved file again; decrypt and validate and compare canonical SHA-256 to current logical rows. Last verification records only selected file validity and equality, not a cloud upload or external location. Verification may mark a readable older file as stale. Restore previews counts and balance and compares all canonical rows inside the write transaction before commit. No passphrase or plaintext backup persisted. Encrypted share cache is OS-reclaimable, not an independent backup. Native recovery drill remains mandatory.

## Phase 27 — upgrade validation
See PHASE27_SIGNING_AND_UPGRADES.md. Do not confuse the normal QA certificate with a stable owner signing identity. The fixed-pair upgrade rehearsal is non-destructive and uses fictional data. Owner-controlled QA signing is manual and disabled until configured; no real-data release claim.
