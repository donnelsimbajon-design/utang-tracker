---
name: mobile-ui
description: Design, implement and review mobile-first React Native and Expo interfaces for Utang Tracker. Use for every new or changed screen, navigation, component, form, dashboard, collection flow, and accessibility review.
---

# Utang Tracker mobile UI skill

## Product and UX
A calm, trustworthy offline collection ledger, not a lending or payment platform. Optimize for Filipino users recording cash or item-based utang and weekly hulog, often one-handed and on inexpensive Android phones. Use plain, respectful language. Default to English with familiar terms such as Utang and Hulog; design for Filipino localization. Format money as PHP with two decimals, dates unambiguously, and never imply a real transfer occurred.

## Design tokens
Use a shared theme module, not ad hoc color values. Phase 17 light palette: canvas #F2F2F7, surface #FFFFFF, primary #0058C8, primary pressed #00449D, primary soft #E8F0FC, text #1C1C1E, secondary text #595961, border #D1D1D6, error #B42318, warning #92510D. Use the dark palette from appearance.ts. White on primary; use text labels with every status. Verify 4.5:1 contrast for normal text, 3:1 for large text and meaningful UI indicators. Do not use red for ordinary balances or green to imply profit.
Spacing: 4, 8, 12, 16, 24, 32; screen gutters 16–20 dp. Radius: 14 buttons/fields, 20 cards, 28 large surfaces. Typography: native system font, title 28/34, section 20/26, body 16/24, metadata 13–14/20, balance 32/40 tabular figures. Allow font scaling and wrapping; no fixed text heights. Avoid decorative gradients, excessive shadows, oversized headers, and nested cards.

## Navigation and layout
Bottom destinations: Home, Customers, Utang, Collections, with settings/reports reachable from Home until standalone destinations are warranted. Keep one clear primary action per view. Respect safe areas, system bars and keyboard. Use native scroll/virtualized lists; no desktop-style tables or horizontal overflow. Test 320–430 dp widths, large font scaling, landscape or supported rotation, and tablet layout. Every interactive control is at least 48x48 dp with visible focus and accessibility labels/roles. Label icon-only controls. Do not make gestures the only way to operate a feature.

## Screens
- Home: outstanding balance, today's collected amount, due/overdue amount, primary Add utang, recent customer records, offline indicator. Clearly distinguish total outstanding from currently due.
- Customers: searchable names, optional contact, active balances; empty state with Add customer. Customer detail groups open and paid debts and shows history.
- New utang: choose customer, Cash or Item, item rows with quantity and unit price, down payment, payment frequency (weekly default), first due date and installment amount; preview schedule and exact final installment. Show total and remaining balance before Save. Preserve unsaved input on errors.
- Utang detail: customer, original total, paid, remaining, next due, item list, schedule and chronological payment history. Use labeled progress, not color alone.
- Collections: Due today / Overdue / Upcoming / All filters, sorted by due date; show amount now due separately from remaining balance. One tap opens Record hulog.
- Record hulog: current balance, due amount, amount input with decimal keypad, actual payment date, optional note, explicit Review/Save payment. Preview allocation oldest due first, including advance/partial amounts. Reject overpayment and invalid dates inline. Prevent duplicate submit; show success only after database commit. Never call it Send money or Pay now.
- Settings: backup/restore, language, security and reports only when implemented; unavailable features must not pretend to work.

## Interaction and accessibility
Use native inputs and pressable components, persistent visible labels, inline validation below fields, keyboard avoidance, safe area padding, clear Cancel/Back actions, accessible announcements for save/errors, and loading/empty/error states. Use system motion preferences; brief functional transitions only. Avoid auto-clearing input on failure. Provide confirmation for irreversible changes and payment corrections; keep audit history. No sensitive data in logs, analytics, sample screenshots, or public repo.

## Required workflow
1. Read this skill and inspect existing UI and shared theme before changing any screen.
2. Identify user goal, primary action, data states and navigation; sketch layout for a small Android device.
3. Reuse tokens and components. Keep business math in src/domain and database calls in src/data.
4. Build loading, empty, error, success, partial/overdue/paid states where relevant.
5. Run typecheck, ledger tests and native-device checks. Review contrast, font scaling, touch sizes, safe areas, keyboard, long names, large peso values, one-handed use and duplicate taps. Never mark device QA done unless actually run.
6. Record deviations and test evidence in PR description.

## Definition of done
A user can create a customer, enter an item with weekly installments, verify the schedule, record a partial hulog and locate the updated balance without guidance. A small-screen user with larger text can perform the same flow. No confusing money movement language, clipped controls, color-only status, untested balance logic, or inaccessible tap targets.

## Appearance
Use the AppearanceContext/useStyles palette for every screen. Never hardcode text or surface colors. Both palettes must maintain 4.5:1 for normal text. Language preview covers dashboard/navigation only; do not claim full localization. Test both themes and translations on narrow screens with large text.

## First launch and dashboard
Welcome should be optional after first use, replayable from Tools, private, and free of permission prompts or sample entries. Home shows real balances, today's collections and arrears separately with clear labels, plus at most three recent valid payments. Fresh ledgers have a meaningful first action. Avoid adding dense charts when the main task is collection.
