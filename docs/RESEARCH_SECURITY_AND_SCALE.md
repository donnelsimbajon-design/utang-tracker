# Engineering research: security, recovery and scale

Decision: stay on the existing Expo SDK 55 / TypeScript / local SQLite stack for now. No payment processing, cloud accounts or external database added.

## References
- Expo SQLite SDK 55: https://docs.expo.dev/versions/v55.0.0/sdk/sqlite/
- SecureStore SDK 55: https://docs.expo.dev/versions/v55.0.0/sdk/securestore/
- LocalAuthentication: https://docs.expo.dev/versions/v55.0.0/sdk/local-authentication/
- DocumentPicker: https://docs.expo.dev/versions/v55.0.0/sdk/document-picker/
- Sharing: https://docs.expo.dev/versions/v55.0.0/sdk/sharing/
- React Native list optimization: https://reactnative.dev/docs/optimizing-flatlist-configuration

## Backup and security ADR
SQLCipher is an appropriate native at-rest encryption candidate. It requires a native development build and is not available in Expo Go. SecureStore is for small secrets, not full backups. A random database key held in device secure storage must not be the sole means of restoring a portable backup. Design an independently passphrase-protected, authenticated backup format using audited cryptographic primitives; no custom cipher, hardcoded key or plaintext financial data shared through a file picker. Confirm supported native primitives, KDF and recovery behavior before implementing it.

Use SQLite backupDatabaseAsync within the serialized DB access boundary for a consistent database snapshot (not copying a live WAL-mode main file). Validate integrity, schema version, foreign keys and ledger invariants on an isolated restored copy before swapping anything. Preserve existing database until restore verification and recovery are complete. Test interruption, invalid passphrase, corrupt backup, older schema, new device, key loss and biometric enrollment changes. Do not treat biometrics as encryption or claim app lock is implemented until device tested.

## Scale
Current FlatList virtualization limits mounted rows, not the data loaded into JS. Next: query aggregate due balances in SQLite; use stable keyset pagination by ID/date, lazy payment history and indexed customer lookup. Use synthetic 1,000 customers / 3,000 debts / 100,000 installments and payment rows in release-mode Android tests. Validate totals and no skipped/duplicate records. This commit adds grouping correctness test and optional collection group index; not a native benchmark or a completed pagination implementation.

## Release gates
Encrypted portable backup/restore and recovery drill, data encryption migration, privacy and app lock, device usability and low-memory performance testing, release APK. Do not enter real customer data before these are verified.
