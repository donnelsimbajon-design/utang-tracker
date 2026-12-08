# Payment correction and receipt reporting

A regular hulog may be reversed once, with a mandatory reason. This is a bookkeeping correction, not a refund or actual transfer. Original payments and correction rows remain immutable. Down payments cannot currently be corrected because changing the original agreement requires separate schedule handling. Record the intended replacement payment after reversing an incorrect entry.

The SQLite v3 migration retains existing debt and payment rows, adds a correction table, filters active payments for balances and overpayment validation, and prevents payment/correction deletion or mutation. All writes run through the serialized local transaction boundary.

Reports show valid receipts by original receipt date (including down payments, excluding reversed entries). Weekly means Monday through the current day; monthly means first of month through current day. Corrections recorded in the selected period are a separate count and amount, not deducted again. This is not a historical as-of snapshot or a cashflow/refund statement.

Due now combines outstanding installments with due dates on or before today, grouped by debt. The quick payment form pre-fills the current due amount, editable before confirmation. Customer-specific debt lists filter by stable customer ID, not by ambiguous names.

## QA
CI includes domain tests and SQLite tests including v2 migration. Android keyboard, screen reader, correction confirmation and persistence after restart must be verified on a device. Backup/restore remains a release blocker.
