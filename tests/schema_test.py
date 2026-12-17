import sqlite3, pathlib, unittest

class SchemaTest(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.db.execute('PRAGMA foreign_keys=ON')
        schema = (pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[1]
        self.db.executescript(schema)
        migration = (pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[3]
        self.db.executescript(migration)
        self.db.executescript((pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[5])
        self.db.executescript((pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[7])
        self.db.executescript((pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[9])
        self.db.executescript((pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[11])
        self.db.executescript((pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[13])
        self.db.executescript((pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[15])
        self.db.executescript((pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[17])
        self.db.execute("INSERT INTO customers(id,name,contact,created_at) VALUES(1,'Sample','', '2026-12-08')")
        self.db.execute("INSERT INTO debts(id,customer_id,kind,description,total,created_on) VALUES(1,1,'cash','Example',100000,'2026-12-08')")
    def pay(self, amount, kind='regular'):
        self.db.execute("INSERT INTO payments(debt_id,amount,paid_on,kind,created_at) VALUES(1,?,'2026-12-08',?,'2026-12-08')",(amount,kind))
    def test_address_update_preserves_balance(self):
        self.pay(10000)
        self.db.execute("UPDATE customers SET collection_group='Libertad',purok='Purok 1',street='Sample Street' WHERE id=1")
        self.assertEqual(self.db.execute('SELECT collection_group,purok,street FROM customers').fetchone(),('Libertad','Purok 1','Sample Street'))
        self.assertEqual(self.db.execute('SELECT balance FROM debt_balances').fetchone()[0],90000)
    def test_balance(self):
        self.pay(20000,'down'); self.pay(30000)
        self.assertEqual(self.db.execute('SELECT paid,regular_paid,balance FROM debt_balances').fetchone(),(50000,30000,50000))
    def test_overpayment(self):
        self.pay(100000)
        with self.assertRaises(sqlite3.IntegrityError): self.pay(1)
    def test_foreign_key(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO debts(id,customer_id,kind,description,total,created_on) VALUES(2,999,'cash','Invalid',100,'2026-12-08')")
    def test_down_payment_unique(self):
        self.pay(20000,'down')
        with self.assertRaises(sqlite3.IntegrityError): self.pay(20000,'down')
    def test_schema_version(self):
        self.assertEqual(self.db.execute('PRAGMA user_version').fetchone()[0],10)
    def test_reversal_preserves_history_and_reopens_balance(self):
        self.pay(20000,'down'); self.pay(80000)
        self.db.execute("INSERT INTO payment_reversals(payment_id,reason,reversed_on,created_at) VALUES(2,'Wrong entry','2026-12-09','2026-12-09')")
        self.assertEqual(self.db.execute('SELECT paid,regular_paid,balance FROM debt_balances').fetchone(),(20000,0,80000))
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM payments').fetchone()[0],2)
        self.pay(80000)
        self.assertEqual(self.db.execute('SELECT balance FROM debt_balances').fetchone()[0],0)
        with self.assertRaises(sqlite3.IntegrityError): self.pay(1)
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO payment_reversals(payment_id,reason,reversed_on,created_at) VALUES(2,'Again','2026-12-09','2026-12-09')")
    def test_no_down_reversal_or_history_mutation(self):
        self.pay(20000,'down')
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO payment_reversals(payment_id,reason,reversed_on,created_at) VALUES(1,'Wrong','2026-12-09','2026-12-09')")
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute('UPDATE payments SET amount=1')
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute('DELETE FROM payments')
    def test_v2_existing_data_migration(self):
        old=sqlite3.connect(':memory:')
        try:
            old.execute('PRAGMA foreign_keys=ON')
            scripts=(pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')
            old.executescript(scripts[1])
            old.execute("INSERT INTO customers VALUES(1,'Sample','','2026-12-08')")
            old.execute("INSERT INTO debts(id,customer_id,kind,description,total,created_on) VALUES(1,1,'cash','Example',100000,'2026-12-08')")
            old.execute("INSERT INTO payments(debt_id,amount,paid_on,kind,created_at) VALUES(1,50000,'2026-12-08','regular','2026-12-08')")
            old.executescript(scripts[3])
            self.assertEqual(old.execute('SELECT balance FROM debt_balances').fetchone()[0],50000)
        finally: old.close()
    def test_collection_group_update_preserves_debt(self):
        self.pay(20000)
        self.assertEqual(self.db.execute('SELECT collection_group FROM customers').fetchone()[0],'')
        self.db.execute("UPDATE customers SET collection_group='Purok 1',name='Updated' WHERE id=1")
        self.assertEqual(self.db.execute('SELECT customer_name,balance FROM debt_balances').fetchone(),('Updated',80000))
    def test_overview_and_history_cursor(self):
        sql=(pathlib.Path(__file__).parent.parent/'src/data/queries.ts').read_text().split('`')
        self.db.executemany("INSERT INTO installments(debt_id,due_date,amount) VALUES(1,?,?)",[('2026-12-08',40000),('2026-12-15',40000)])
        self.pay(20000,'down')
        self.pay(10000)
        self.pay(5000)
        self.db.execute("INSERT INTO payment_reversals(payment_id,reason,reversed_on,created_at) VALUES(3,'Wrong','2026-12-09','2026-12-09')")
        self.assertEqual(self.db.execute(sql[1],('2026-12-08','2026-12-08')).fetchone(),(70000,30000,1,1,30000))
        self.assertEqual(self.db.execute(sql[1],('2026-12-15','2026-12-15')).fetchone(),(70000,70000,1,1,0))
        rows=self.db.execute(sql[3],(1,None,None,None,0,2)).fetchall()
        self.assertEqual([row[0] for row in rows],[3,2])
        self.assertEqual([row[0] for row in self.db.execute(sql[3],(1,'2026-12-08','2026-12-08','2026-12-08',2,2)).fetchall()],[1])
    def test_visits_do_not_change_balance(self):
        self.pay(20000)
        self.db.execute("INSERT INTO collection_visits(customer_id,visited_on,outcome,follow_up,created_at) VALUES(1,'2026-12-09','promised','2026-12-15','2026-12-09')")
        self.assertEqual(self.db.execute('SELECT balance FROM debt_balances').fetchone()[0],80000)
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO collection_visits(customer_id,visited_on,outcome,created_at) VALUES(1,'2026-12-09','promised','2026-12-09')")
    def test_product_price_is_independent_of_debt(self):
        self.db.execute("INSERT INTO products(name,unit_price,created_at) VALUES('Example',100000,'2026-12-08')")
        self.db.execute("UPDATE products SET unit_price=200000")
        self.assertEqual(self.db.execute('SELECT total FROM debts').fetchone()[0],100000)
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("UPDATE products SET unit_price=0")
    def test_payment_intent_atomicity_and_distinct_receipts(self):
        self.db.commit()
        token='11111111-1111-4111-8111-111111111111'
        with self.db:
            self.pay(15000)
            self.db.execute("INSERT INTO payment_intents(token,payment_id) VALUES(?,1)",(token,))
        self.assertEqual(self.db.execute('SELECT balance FROM debt_balances').fetchone()[0],85000)
        # A second unacknowledged intent causes the whole transaction to roll back.
        with self.assertRaises(sqlite3.IntegrityError):
            with self.db:
                self.pay(15000)
                self.db.execute("INSERT INTO payment_intents(token,payment_id) VALUES('22222222-2222-4222-8222-222222222222',2)")
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM payments').fetchone()[0],1)
        self.db.execute('UPDATE payment_intents SET acknowledged=1 WHERE payment_id=1')
        self.db.commit()
        with self.db:
            self.pay(15000)
            self.db.execute("INSERT INTO payment_intents(token,payment_id) VALUES('22222222-2222-4222-8222-222222222222',2)")
        self.assertEqual(self.db.execute('SELECT balance FROM debt_balances').fetchone()[0],70000)
        self.assertEqual(self.db.execute('SELECT payment_id FROM payment_intents WHERE token=?',(token,)).fetchone()[0],1)
    def test_migration9_preserves_existing_payments(self):
        old=sqlite3.connect(':memory:')
        try:
            old.execute('PRAGMA foreign_keys=ON')
            scripts=(pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')
            for i in range(1,15,2):old.executescript(scripts[i])
            old.execute("INSERT INTO customers(id,name,created_at) VALUES(1,'QA','2026-12-08')")
            old.execute("INSERT INTO debts(id,customer_id,kind,description,total,created_on) VALUES(1,1,'cash','QA',100000,'2026-12-08')")
            old.execute("INSERT INTO payments(debt_id,amount,paid_on,kind,created_at) VALUES(1,15000,'2026-12-08','regular','2026-12-08')")
            old.executescript(scripts[15])
            self.assertEqual(old.execute('SELECT balance FROM debt_balances').fetchone()[0],85000)
            self.assertEqual(old.execute('SELECT COUNT(*) FROM payment_intents').fetchone()[0],0)
        finally:old.close()
    def test_migration10_preserves_v9_customer_and_balance(self):
        old=sqlite3.connect(':memory:')
        try:
            old.execute('PRAGMA foreign_keys=ON')
            scripts=(pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')
            for i in range(1,17,2):old.executescript(scripts[i])
            old.execute("INSERT INTO customers(id,name,contact,created_at,collection_group) VALUES(1,'QA','09171234567','2026-12-08','Libertad')")
            old.execute("INSERT INTO debts(id,customer_id,kind,description,total,created_on) VALUES(1,1,'cash','QA',100000,'2026-12-08')")
            old.execute("INSERT INTO payments(debt_id,amount,paid_on,kind,created_at) VALUES(1,9000,'2026-12-08','regular','2026-12-08')")
            old.executescript(scripts[17])
            self.assertEqual(old.execute('PRAGMA user_version').fetchone()[0],10)
            self.assertEqual(old.execute('SELECT name,contact,collection_group,purok,street FROM customers').fetchone(),('QA','09171234567','Libertad','',''))
            self.assertEqual(old.execute('SELECT balance FROM debt_balances').fetchone()[0],91000)
        finally:old.close()
    def test_migration11_preserves_existing_accounts_and_history(self):
        self.pay(15000)
        before=self.db.execute('SELECT * FROM payments').fetchall()
        old_customer=self.db.execute('SELECT * FROM customers').fetchone()
        self.db.executescript((pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[19])
        self.assertEqual(self.db.execute('PRAGMA user_version').fetchone()[0],11)
        self.assertEqual(self.db.execute('SELECT * FROM customers').fetchone(),old_customer+(0,))
        self.assertEqual(self.db.execute('SELECT * FROM payments').fetchall(),before)
        self.assertEqual(self.db.execute('SELECT balance FROM debt_balances').fetchone()[0],85000)
        self.assertEqual(self.db.execute('PRAGMA integrity_check').fetchone()[0],'ok')
        self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(),[])
        self.pay(85000)
        self.db.execute('UPDATE customers SET archived=1 WHERE id=1')
        self.assertEqual(self.db.execute('SELECT balance FROM debt_balances').fetchone()[0],0)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM payments').fetchone()[0],2)
        self.db.execute('UPDATE customers SET archived=0 WHERE id=1')
        self.assertEqual(self.db.execute('SELECT archived FROM customers').fetchone()[0],0)
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute('UPDATE customers SET archived=2 WHERE id=1')
    def test_atomic_edit_preserves_old_receipt(self):
        self.pay(15000)
        self.db.commit()
        with self.db:
            self.db.execute("INSERT INTO payment_reversals(payment_id,reason,reversed_on,created_at) VALUES(1,'Edited daily hulog','2026-12-08','2026-12-08')")
            self.pay(20000)
        self.assertEqual(self.db.execute('SELECT amount FROM active_payments').fetchall(),[(20000,)])
        self.assertEqual(self.db.execute('SELECT amount FROM payments ORDER BY id').fetchall(),[(15000,),(20000,)])
        self.assertEqual(self.db.execute('SELECT balance FROM debt_balances').fetchone()[0],80000)
        with self.assertRaises(sqlite3.IntegrityError):
            with self.db:
                self.db.execute("INSERT INTO payment_reversals(payment_id,reason,reversed_on,created_at) VALUES(2,'Invalid edit','2026-12-08','2026-12-08')")
                self.pay(100001)
        self.assertEqual(self.db.execute('SELECT amount FROM active_payments').fetchall(),[(20000,)])
    def tearDown(self): self.db.close()

if __name__=='__main__': unittest.main(verbosity=2)
