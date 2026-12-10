# Phase 12 personalization
Light, Dark and System choices are persisted in SecureStore independently of ledger data. React context regenerates styles in all app screens, including backup, calendar, receipts, privacy gate and reminder settings. The native system dialogs may follow OS appearance; splash retains brand green. The language preference is deliberately labeled preview: navigation and dashboard labels are translated in English, Filipino/Tagalog and Cebuano/Bisaya, while detailed forms, errors, alerts, reports, notifications and receipts are not yet fully localized. User-entered data is never translated. Preferences do not change financial calculations, schema or backups.

CI tests palette contrast, theme resolution and dictionary key parity. Native QA: Android/iOS theme changes, restart, locked screen, large text, long localized labels, contrast in actual controls and date picker. Filipino and Cebuano wording requires native speaker review before release.

The Phase 11 Android build failed during Gradle dependency download with Maven Central HTTP 429; typecheck and ledger tests passed. This workflow adds official Gradle setup caching and up to three attempts only on rate-limit or 503 evidence. No APK is claimed until a new build succeeds. No security/recovery gates are waived.

References: https://docs.expo.dev/versions/v55.0.0/sdk/system-ui/ and https://docs.github.com/en/actions/tutorials/build-and-test-code/java-with-gradle.

Phase 13 fixes a React Native ColorSchemeName type mismatch that caused both Phase 12 CI and APK to stop at typecheck. Latest CI must verify the fix.
