# Google connection design (Phase 20)
Location: Tools > Backup & sync > Google Sheets. Current Phase 19 shows Not connected and does not display a fake authorization button. Owner can manually save the encrypted .utang file via system share to Drive and reselect for verification.

Planned real action: Connect Google Sheets -> official Google consent -> create a private app-owned workbook -> display linked file and last successful export -> Sync now / Open spreadsheet / Disconnect. Use drive.file only, per-file authorization; do not request access to entire Drive or all spreadsheets. Store credentials via platform secure mechanisms; do not ask for a Google password, API key or service account key in the app UI. Never publish public sheets. Use separate consent for readable data vs encrypted backup. The owner needs to configure a Google Cloud project, enable Sheets and Drive APIs, configure consent/test users, and register the package + SHA-1 for stable Android signing; QA build signing is not stable today. Google account linking is not yet implemented. No background upload promises; offline changes are local until verified sync.

References:
- https://developers.google.com/workspace/sheets/api/scopes
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- https://developer.android.com/identity/authorization
