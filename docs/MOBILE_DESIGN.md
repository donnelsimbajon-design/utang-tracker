# Mobile design direction

The authoritative implementation checklist is [Mobile UI skill](../.agents/skills/mobile-ui/SKILL.md).

## Visual direction
Phase 17 uses iOS-inspired grouped surfaces, neutral canvas, high-contrast blue actions, large left-aligned headings, quieter secondary controls, native system typography and an icon-and-label tab bar. The existing launcher identity remains unchanged. This is an Android-first React Native app, not an Apple product; native dialogs remain platform-specific.

| Screen | Primary action | Supporting content |
|---|---|---|
| Home | Add utang | Outstanding, collected today, due and overdue |
| Customers | Add customer | Search, active balance, customer ledger |
| New utang | Review and save | Cash/item, down payment, weekly schedule |
| Utang detail | Record hulog | Items, paid and remaining, history |
| Collections | Record hulog | Due today, overdue, upcoming |
| Settings | Backup data | Restore, privacy, security when available |

## Example user journey
Maria buys a ₱6,000 cellphone, gives ₱1,000 down, agrees to ₱500 weekly. The form previews ten weekly installments. Recording ₱300 on week one leaves ₱200 due for that installment and ₱4,700 outstanding. The next due week shows ₱700 currently due if nothing else is paid. The app records cash received; it does not collect or transfer money.

## Release gate
Design review and Android device usability testing are required before public release. Test real interaction on a small screen, with enlarged system text and the software keyboard visible. A Markdown skill is a standard, not proof of a beautiful or fully accessible running app.

## Phase 17 design review
- Home prioritizes outstanding balance, due now and collected today, with a single collections button, grouped shortcuts and compact recent records.
- Forms have a visible top Back control and no main tab bar while editing. Existing bottom Back remains. The prior navigation model (return to tab, not a history stack) is retained.
- Collections shows date filters and search first; schedule/group filters are collapsible with their active values always visible.
- Neutral light/dark palettes, 48dp minimum action targets, 52dp fields/buttons, wrapped metrics and a 640dp content width cap. No new native dependencies or ledger/database migration.
- CI checks palette contrast and ledger regressions; Android 16 clean-install smoke verifies visible dashboard text and captures a screenshot artifact. Visual review on device, large text, dark mode, filled ledgers and actual payment recording are pending. The screenshot check is not a complete accessibility or UX test.
- QA signing can vary across CI runs. Back up before an update; never uninstall existing records without a verified backup. Download the direct GitHub release asset (around 95 MB), not an incomplete ChatGPT attachment.

## Phase 17 — first impression and dashboard polish
- One-time welcome after the privacy gate, with a local persisted preference, no account or permission prompt, a scrollable introduction and a safe-area Get started button. Tools can replay it. If preference storage fails, the user may continue for the session.
- Dashboard uses live outstanding and collected totals, separate today's dues and overdue amounts (both included in due now), and three recent valid receipts. No fake charts or sample money in the installed app. New ledgers guide the owner to add a first customer, then create a first utang.
- New utang labels customer, debt details and schedule sections. Keep existing data and domain logic. The Android release gate now checks the welcome, real empty dashboard and persistence after force-stop/relaunch and stores screenshots for review. Physical-device review and populated-ledger workflows remain pending.

Phase 17 emulator evidence: run 48787239959 installed and displayed welcome, tapped Get started and opened a real zero-balance dashboard at 320x640 dp. Test failed because the initial Add first customer control was below the viewport, not because APK installation failed. Moved first-run CTA above the balance card; reduced metric minimum width and card padding. Re-test and visual review pending.

## Phase 18 customer records
Compact search fixed above scroll list, status filters, single tap to profile; grouped balance summary, share/print, individual debt actions and payment history. PDF uses escaped HTML, complete history with correction labels, no contact/notes; bounded image capture of summary only. Native printer/sharing, long name and large-font output review pending. Avatar initials only until encrypted photo storage/recovery is verified. Expo SDK 55 recommended versions: expo-print ~55.0.19 and react-native-view-shot 4.0.3. See https://docs.expo.dev/versions/v55.0.0/sdk/print/ and https://docs.expo.dev/versions/v55.0.0/sdk/captureRef/.

## Phase 21 payment insights
Owner-only customer profile card with 7/30/90-day receipt bars (daily, 5-day, 15-day bins respectively), tap date/value and accessible text list, matured installment counts and current arrears. No customer score or shared insights. Dated FIFO replay is reconstructed from current valid receipts, not immutable historical snapshots. Today's unpaid installments are not missed until tomorrow. Down payments appear in money received, not schedule fulfillment. No new dependencies or migration. Small screen, enlarged text and filled-ledger native review pending.
