# Phase 13: encrypted live ledger (QA)

A compatible native binary must include SQLCipher via expo-sqlite config. At startup the app verifies cipher_version, applies a securely generated 256-bit random hex passphrase before reading the database, and refuses to fall back to plaintext. The passphrase is stored in SecureStore with device-only accessibility; it is never printed, bundled or included in portable backups. App lock remains an independent UI control, not the key itself.

New ledgers are stored in utang-encrypted-v1.db. On upgrade, the original utang.db is retained. The original receives only the existing transactional schema upgrades; a logical snapshot is validated and copied into the keyed target with fixed columns and bound parameters. Compare every normalized logical row with the source and run foreign-key and integrity checks. The initialization marker is written in the same target transaction. Only after commit is the SecureStore state marked ready. An interrupted pending operation may resume an empty target or finalize a committed marker; a ready state without its file or a target without its key fails closed. No automatic deletion, re-keying, silent reset or stale plaintext fallback. The original copy is no longer active, but it is still plaintext and may contain sensitive records; cleanup is deferred pending a verified portable recovery drill and explicit owner decision. Downgrading is unsupported and could show stale records.

This design is not yet native-verified. SQLite SQLCipher support, key accessibility, on-device file path behavior, rollback, WAL encryption and migration timing require Android testing. Key loss cannot be repaired by generating a replacement. Recover on a fresh installation from a previously verified independent passphrase-protected backup. Do not clear app data on error. Unencrypted exports or old plaintext files are not protected by this change.

## QA gates
1. Fresh install: create fictional debts, restart, verify balances; inspect database header and verify wrong/no key cannot read schema; verify WAL and journals.
2. Upgrade from old QA package with cash/item/custom debts, corrections and large histories; compare all records and balances, verify original retained and active target receives new writes only.
3. Interrupt after key storage, during schema creation/copy, after marker commit, before ready state; relaunch and verify no duplicate/missing payments.
4. Simulate missing/wrong key, missing target, unavailable SQLCipher, damaged source, restore failure, low disk space. Preserve source and target; never reset.
5. Export encrypted backup and restore on separate fresh installation; check actual recovery before offering legacy file cleanup.
6. Device lock, biometrics, notifications, dark mode, share flow and APK upgrade compatibility.

State-machine tests in Node cover fail-closed decisions but cannot prove native cryptography or migration durability. Use fictional data only until these release gates pass.

References: https://docs.expo.dev/versions/v55.0.0/sdk/sqlite/ and https://docs.expo.dev/versions/v55.0.0/sdk/securestore/.
