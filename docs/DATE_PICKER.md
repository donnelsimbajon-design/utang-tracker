# Native date selection

SDK 55 documented datetimepicker 8.6.0. Utang date and payment date cannot select future dates; payment date is bounded by origination; scheduled dates may be future but not before origination. Text entry remains available, and existing domain/write validators remain authoritative. Local date components are used instead of UTC string conversion to avoid off-by-one-day errors. Android uses the system dialog; iOS inline with Done. Test selection, cancellation, manual text, leap days, timezone, app lock, and screen readers on actual devices. No dark mode change in this commit.
Reference: https://docs.expo.dev/versions/v55.0.0/sdk/date-time-picker/
