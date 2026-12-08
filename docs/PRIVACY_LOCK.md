# Device authentication privacy gate (beta)

Expo LocalAuthentication provides the native prompt with strong biometrics and device credential fallback where supported. Expo SecureStore stores only the enabled preference, never a custom PIN, password or database key. Enabling/disabling requires successful native authentication. Cold start reads the preference before mounting the ledger. Backgrounding locks and unmounts the ledger; unsaved form input may be lost. Transient inactive state covers the UI. The user must manually authenticate again. An interrupted authentication may need retry; no bypass is provided.

Limitations: this is a UI privacy gate, not encryption of SQLite, guaranteed screenshot blocking, OS task-switcher protection, or a substitute for device security. A device authentication configuration change may lock out the user. Keep independently encrypted backup copies. No clearing data or reset bypass. Native QA must verify strong biometrics, passcode fallback, cancellation, lockout, enrollment change, app restart, background, native share/picker interruptions and accessibility before production. Existing ledger writes are serialized and may complete after the UI locks. No real customer records until recovery and at-rest encryption gates pass.

Logical backup payload version 2 preserves schedule_mode. v1 imports normalize absent mode; older app versions reject v2 rather than mislabeling custom plans. The outer encryption envelope remains version 1 as the crypto format is unchanged.

References:
- https://docs.expo.dev/versions/v55.0.0/sdk/local-authentication/
- https://docs.expo.dev/versions/v55.0.0/sdk/securestore/
