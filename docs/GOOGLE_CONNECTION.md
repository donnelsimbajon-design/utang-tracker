# Google Sheets — Phase 20 Android pilot
Tools > Backup & sync > Google Sheets. Source implements official native Google account consent, drive.file only, dedicated private app-created workbook, manual sync, read-back verification, open spreadsheet and revoke/disconnect. No direct upload of encrypted backups yet; Phase 19 manual Drive share remains independent. Google sign-in uses the free legacy Android SDK wrapper 16.1.5 for this pilot; Google has deprecated that SDK. Migrate to modern Credential Manager/AuthorizationClient before production and verify compatibility. iOS Google connection is disabled.

## Owner configuration required
1. Create a Google Cloud project under the owner's account, enable Drive API and Sheets API, configure OAuth consent and add the owner's test account.
2. Provision a stable Android release keystore outside GitHub source; store credentials only in approved CI secrets. Register the exact package name and certificate SHA-1 in an Android OAuth client. QA package ends in .qa and ephemeral debug certificates are not suitable for live use. Never share passwords or private keys in chat.
3. For a registered pilot build set EXPO_PUBLIC_GOOGLE_SHEETS_ENABLED=true at build time. Default public QA builds leave this unset. No web OAuth client secret or API key required by this pilot. Test using fictional data. Do not enable for arbitrary builds.
4. Connect in Settings, choose Google account and grant file scope. The app makes a dedicated spreadsheet tagged with a random app marker. It refuses non-owned/shared files and unexpected tabs. Manual Sync now confirms replacement of managed reporting tabs, verifies every written cell, and stores last verified export timestamp and ledger fingerprint. Readback is not a permanent cloud availability guarantee. A retry replaces the same rows rather than appending duplicates. A large report beyond the bounded batch limit fails explicitly. Do not manually edit managed tabs. No sheet edits imported.
5. Verify with a test account, cancellation, revoked permissions, lost connectivity, repeat sync, renamed/deleted/shared workbook, empty and large data, account changes, and disconnect. Confirm the workbook is private and values match ledger. Google API usage is not yet live tested. Disconnect revokes access; old workbook remains for owner to manage.

The reporting spreadsheet contains names, debt descriptions, payment amounts and minimal visit facts (no contact numbers, private notes, correction reasons or passphrases); it is not encrypted recovery data. Use a separate verified .utang file. No automatic background sync.

References:
- https://react-native-google-signin.github.io/docs/original
- https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
