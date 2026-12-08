# High-volume collections

## Implemented foundation
Each debt has independent frequency, amount, first due date and schedule; multiple debts per customer. Daily, weekly, every 14 days, every 15 days, monthly, kinsenas (15th/end of month), and one-time. Kinsenas must start on a valid payday. FIFO allocations handle missed, partial and advance payments. Existing v1 debts migrate with unknown frequency instead of guessing.

## UI requirements
Group current due installments by debt, show oldest unpaid date and combined currently due amount. Customer totals sum across debts without mixing their payment ledgers. Search name/contact/item, filter by frequency and due date; provide due today, overdue, upcoming, all. Quick record hulog with confirmation and updated balance. No bulk payment allocation across debts until explicit distribution is reviewed. Custom schedule editor is deferred.

## Scale release gate
The current snapshot groups schedules in linear time but still loads all records. Before large-scale production, use SQL aggregate and keyset-paginated queries, FlatList virtualization, lazy history/detail, indexed search, bounded upcoming date range, and customer groups/routes if useful. Benchmark synthetic 1,000 customers, 3,000 debts and 100,000 installments/payments on a lower-end Android phone. Verify no duplicate/omitted debts on pagination, totals against the ledger, and fast saves/reloads. No claim of tested scale until benchmarks pass. Local-only single-device MVP; multi-collector access requires later sync architecture.

## Collection groups (schema v4)
Customers may have an optional barangay, purok or route label. The same label (case and whitespace normalized) groups customers across all debts. Existing records default to unassigned; owners can edit the label without changing debt IDs or history. Customer and collection filters support group and text search. The synthetic 100,000-row test checks grouping correctness only; it is not a native device performance benchmark.
