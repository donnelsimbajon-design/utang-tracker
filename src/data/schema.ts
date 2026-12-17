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

// Apply after schema v2, including on a fresh database. Historical payments are immutable.
export const migration3 = `
CREATE TABLE payment_reversals(
 id INTEGER PRIMARY KEY,
 payment_id INTEGER NOT NULL UNIQUE REFERENCES payments(id),
 reason TEXT NOT NULL CHECK(length(trim(reason))>0),
 reversed_on TEXT NOT NULL,
 created_at TEXT NOT NULL
);
CREATE TRIGGER regular_only_reversal BEFORE INSERT ON payment_reversals BEGIN
 SELECT CASE WHEN COALESCE((SELECT kind FROM payments WHERE id=NEW.payment_id),'') <> 'regular'
 THEN RAISE(ABORT,'Only regular payments can be corrected') END;
 SELECT CASE WHEN NEW.reversed_on < (SELECT paid_on FROM payments WHERE id=NEW.payment_id)
 THEN RAISE(ABORT,'Correction date precedes payment') END;
END;
CREATE TRIGGER immutable_payments_update BEFORE UPDATE ON payments BEGIN SELECT RAISE(ABORT,'Payment history is immutable'); END;
CREATE TRIGGER immutable_payments_delete BEFORE DELETE ON payments BEGIN SELECT RAISE(ABORT,'Payment history is immutable'); END;
CREATE TRIGGER immutable_reversal_update BEFORE UPDATE ON payment_reversals BEGIN SELECT RAISE(ABORT,'Correction history is immutable'); END;
CREATE TRIGGER immutable_reversal_delete BEFORE DELETE ON payment_reversals BEGIN SELECT RAISE(ABORT,'Correction history is immutable'); END;
CREATE VIEW active_payments AS SELECT p.* FROM payments p WHERE NOT EXISTS(SELECT 1 FROM payment_reversals r WHERE r.payment_id=p.id);
DROP TRIGGER no_overpay;
CREATE TRIGGER no_overpay BEFORE INSERT ON payments BEGIN
 SELECT CASE WHEN NEW.amount > (SELECT total FROM debts WHERE id=NEW.debt_id) - COALESCE((SELECT SUM(amount) FROM active_payments WHERE debt_id=NEW.debt_id),0) THEN RAISE(ABORT,'Payment exceeds balance') END;
END;
DROP VIEW debt_balances;
CREATE VIEW debt_balances AS SELECT d.*,c.name AS customer_name,COALESCE(p.paid,0) AS paid,COALESCE(p.regular_paid,0) AS regular_paid,d.total-COALESCE(p.paid,0) AS balance FROM debts d JOIN customers c ON c.id=d.customer_id LEFT JOIN (SELECT debt_id,SUM(amount) AS paid,SUM(CASE WHEN kind='regular' THEN amount ELSE 0 END) AS regular_paid FROM active_payments GROUP BY debt_id) p ON p.debt_id=d.id;
CREATE INDEX IF NOT EXISTS payment_date ON payments(paid_on);
PRAGMA user_version=3;
`;


// Collection routes are optional free-text labels; migration preserves every prior row.
export const migration4 = `
ALTER TABLE customers ADD COLUMN collection_group TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS customer_group_name ON customers(collection_group COLLATE NOCASE,name COLLATE NOCASE,id);
PRAGMA user_version=4;
`;

// Keep the old frequency constraint intact; custom schedules store the explicit plan.
export const migration5 = `
ALTER TABLE debts ADD COLUMN schedule_mode TEXT NOT NULL DEFAULT 'standard' CHECK(schedule_mode IN ('standard','custom','legacy'));
UPDATE debts SET schedule_mode='legacy' WHERE frequency='unknown';
PRAGMA user_version=5;
`;

// Bounded payment history reads, ordered by date and stable ID.
export const migration6 = `
CREATE INDEX IF NOT EXISTS payment_history_page ON payments(debt_id,paid_on DESC,id DESC);
PRAGMA user_version=6;
`;

// Visit notes are separate from immutable monetary transactions.
export const migration7 = `
CREATE TABLE collection_visits(id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), visited_on TEXT NOT NULL, outcome TEXT NOT NULL CHECK(outcome IN ('not_home','no_payment','promised','contacted')), follow_up TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '' CHECK(length(note)<=500), created_at TEXT NOT NULL, CHECK(follow_up='' OR follow_up>=visited_on), CHECK(outcome<>'promised' OR follow_up<>''));
CREATE INDEX collection_visits_customer ON collection_visits(customer_id,visited_on DESC,id DESC);
PRAGMA user_version=7;
`;

export const migration8 = `
CREATE TABLE products(id INTEGER PRIMARY KEY,name TEXT NOT NULL CHECK(length(trim(name))>0 AND length(name)<=120),unit_price INTEGER NOT NULL CHECK(unit_price>0),created_at TEXT NOT NULL);
CREATE INDEX product_name ON products(name COLLATE NOCASE,id);
PRAGMA user_version=8;
`;

// Local receipt delivery journal; financial rows remain immutable and backup v4 unchanged.
export const migration9 = `
CREATE TABLE payment_intents(token TEXT PRIMARY KEY NOT NULL CHECK(length(token)=36),payment_id INTEGER NOT NULL UNIQUE REFERENCES payments(id),acknowledged INTEGER NOT NULL DEFAULT 0 CHECK(acknowledged IN (0,1)));
CREATE UNIQUE INDEX one_unacknowledged_payment ON payment_intents(acknowledged) WHERE acknowledged=0;
PRAGMA user_version=9;
`;

// Optional local address fields. Preserve every existing customer and financial row.
export const migration10 = `
ALTER TABLE customers ADD COLUMN purok TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN street TEXT NOT NULL DEFAULT '';
PRAGMA user_version=10;
`;

// Reversible customer removal. Existing ledger rows and immutable receipts are retained.
export const migration11 = `
ALTER TABLE customers ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));
PRAGMA user_version=11;
`;
