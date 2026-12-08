# Business reporting and privacy

Customer statements use the stable customer ID, not a name search. They reconcile original debt amounts, valid receipts, outstanding balances and due-now amounts; list every debt and payment, including corrected entries. A shared statement excludes contact numbers and private notes. The screen progressively displays 20 debts/payments at a time. Native share is explicitly confirmed.

Collection CSV contains receipt and correction event rows within the chosen report period. Valid receipts exclude reversed entries; corrections appear separately on their reversal date. Sum the Valid receipt (PHP) column for the same total as the app report. Do not subtract the Correction amount column again. Original amounts are informational and must not be summed across event types. CSV uses UTF-8 BOM, quoted text, escaped quotes and neutralizes formula-like text, including leading spaces and fullwidth symbols. Verify actual Excel and LibreOffice behavior before release; formula protection is not a universal guarantee for re-saved CSV files. CSV files are plaintext, not backups, and must be shared only with trusted recipients. Temporary cache cleanup is best effort. No automatic sending.

## App lock decision
Use native Expo LocalAuthentication with device credential fallback when supported, requiring device-level verification of lockout, enrollment changes, background/foreground and sharing/picker interruptions. Do not rely on an app lock as a substitute for at-rest encryption. SecureStore secrets may become inaccessible after uninstall or biometric enrollment changes. Keep independently encrypted portable backup recovery separate from device-bound keys. App lock and encrypted live DB remain pending; no real customer data until release gates pass.

References:
- https://wstg.owasp.org/latest/11-Injection/18-CSV_Injection/
- https://docs.expo.dev/versions/v55.0.0/sdk/local-authentication/
- https://docs.expo.dev/versions/v55.0.0/sdk/securestore/

Native share, file cleanup timing, large statement size and device accessibility are not yet tested. CI covers pure reporting logic.
