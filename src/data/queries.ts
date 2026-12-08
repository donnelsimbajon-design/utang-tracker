// Read models: parameterized SQL, independent of the UI.
// All monetary values are integer centavos.
export const overviewSql = `
WITH due AS (
 SELECT debt_id,SUM(amount) AS scheduled_due FROM installments
 WHERE due_date<=? GROUP BY debt_id
)
SELECT
 COALESCE(SUM(b.balance),0) AS outstanding,
 COALESCE(SUM(MAX(0,COALESCE(due.scheduled_due,0)-b.regular_paid)),0) AS due_now,
 COUNT(CASE WHEN COALESCE(due.scheduled_due,0)>b.regular_paid THEN 1 END) AS due_debts,
 COUNT(DISTINCT CASE WHEN COALESCE(due.scheduled_due,0)>b.regular_paid THEN b.customer_id END) AS due_customers,
 (SELECT COALESCE(SUM(amount),0) FROM active_payments WHERE paid_on=?) AS collected_today
FROM debt_balances b LEFT JOIN due ON due.debt_id=b.id
`;
export const paymentPageSql = `
SELECT p.*,r.reversed_on,r.reason AS reversal_reason
FROM payments p LEFT JOIN payment_reversals r ON r.payment_id=p.id
WHERE p.debt_id=? AND (? IS NULL OR p.paid_on<? OR (p.paid_on=? AND p.id<?))
ORDER BY p.paid_on DESC,p.id DESC LIMIT ?
`;
