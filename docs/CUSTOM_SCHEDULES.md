# Custom installment plans

A new debt may have irregular dates and different amounts. Sum must exactly equal principal less down payment. Rows are sorted, unique by date, positive, and no earlier than creation date. At most 520 installments. Fully prepaid debts use an empty plan. FIFO allocation, reports and calendar reuse the stored installment rows. Existing agreements are not edited/rescheduled by this feature.

Schema v5 adds schedule_mode to debts without rebuilding existing tables or touching immutable payment history. Custom rows use stored frequency once plus schedule_mode custom; reads expose effective frequency custom. Legacy unknown is kept distinguishable. Backup validator normalizes missing schedule_mode in older version-1 envelopes. Restore maps legacy unknown to once plus legacy mode so old records remain identified correctly on fresh schema. Older app versions cannot be assumed to restore custom plans correctly; use the same or newer app version.

QA: mixed amounts and dates, duplicate rejection, exact sum, partial payments, advances, rollover, v4-to-v5 migration, export and restore. Native testing remains required.
