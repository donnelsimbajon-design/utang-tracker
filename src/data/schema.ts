export const schema = `
CREATE TABLE IF NOT EXISTS customers(id INTEGER PRIMARY KEY, name TEXT NOT NULL CHECK(length(trim(name))>0), contact TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS debts(id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), kind TEXT NOT NULL CHECK(kind IN ('cash','item')), description TEXT NOT NULL, total INTEGER NOT NULL CHECK(total>0), created_on TEXT NOT NULL, frequency TEXT NOT NULL DEFAULT 'once' CHECK(frequency IN ('daily','weekly','biweekly','every15days','kinsenas','monthly','once')));
CREATE TABLE IF NOT EXISTS debt_items(id INTEGER PRIMARY KEY, debt_id INTEGER NOT NULL REFERENCES debts(id), name TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity>0), unit_price INTEGER NOT NULL CHECK(unit_price>0));
CREATE TABLE IF NOT EXISTS installments(id INTEGER PRIMARY KEY, debt_id INTEGER NOT NULL REFERENCES debts(id), due_date TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>0), UNIQUE(debt_id,due_date));
CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY, debt_id INTEGER NOT NULL REFERENCES debts(id), amount INTEGER NOT NULL CHECK(amount>0), paid_on TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('down','regular')), note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS debt_customer ON debts(customer_id);
CREATE INDEX IF NOT EXISTS payment_debt ON payments(debt_id);
CREATE INDEX IF NOT EXISTS installment_due ON installments(due_date,debt_id);
CREATE UNIQUE INDEX IF NOT EXISTS one_down_payment ON payments(debt_id) WHERE kind='down';
CREATE TRIGGER IF NOT EXISTS no_overpay BEFORE INSERT ON payments BEGIN
SELECT CASE WHEN NEW.amount > (SELECT total FROM debts WHERE id=NEW.debt_id) - COALESCE((SELECT SUM(amount) FROM payments WHERE debt_id=NEW.debt_id),0) THEN RAISE(ABORT,'Payment exceeds balance') END;
END;
CREATE VIEW IF NOT EXISTS debt_balances AS SELECT d.*, c.name AS customer_name, COALESCE(p.paid,0) AS paid, COALESCE(p.regular_paid,0) AS regular_paid, d.total-COALESCE(p.paid,0) AS balance FROM debts d JOIN customers c ON c.id=d.customer_id LEFT JOIN (SELECT debt_id,SUM(amount) AS paid,SUM(CASE WHEN kind='regular' THEN amount ELSE 0 END) AS regular_paid FROM payments GROUP BY debt_id) p ON p.debt_id=d.id;
PRAGMA user_version=2;`;