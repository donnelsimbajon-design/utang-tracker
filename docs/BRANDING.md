# Visual identity and Phase 10

Utang Tracker uses a ledger with a checkmark as its original geometric mark. Emerald (#12664E), warm canvas and white surfaces continue to be the shared design tokens. Native launcher and adaptive icons use checked-in PNG artwork; splash uses the transparent mark over emerald via expo-splash-screen. Verify native cropping and splash on a release build. The in-app brand and line icons use react-native-svg (SDK 55 documented version 15.15.3), not an icon font. No user data in brand assets.

Home prioritizes current collections; balance metrics and two counts use existing data. Quick actions group navigation. Settings & tools collects backup, privacy and reporting. Customer card taps open a statement, compact actions preserve adding, editing and browsing debts. Debt cards use an accessible progress bar and a numeric paid label. Tabs retain text labels and larger touch targets. The underlying ledger schema and calculations are unchanged.

Native verification is pending: 320dp width, large fonts, TalkBack, keyboard, system navigation, long customer names and money values, icon clipping and splash on standalone APK, and prior record access after app update. Date picker, dark mode, localization and notifications remain future work. No claim of complete UI QA.

SDK references: https://docs.expo.dev/versions/v55.0.0/sdk/svg/ and https://docs.expo.dev/versions/v55.0.0/sdk/splash-screen/.
