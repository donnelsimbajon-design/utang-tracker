import sqlite3, pathlib, unittest

class SchemaTest(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.db.execute('PRAGMA foreign_keys=ON')
        schema = (pathlib.Path(__file__).parent.parent/'src/data/schema.ts').read_text().split('`')[1]
        self.db.executescript(schema)
        self.db.execute("INSERT INTO customers VALUES(1,'Sample','', '2026-12-08')")
        self.db.execute("INSERT INTO debts(id,customer_id,kind,description,total,created_on) VALUES(1,1,'cash','Example',100000,'2026-12-08')")
    def pay(self, amount, kind='regular'):
        self.db.execute("INSERT INTO payments(debt_id,amount,paid_on,kind,created_at) VALUES(1,?,'2026-12-08',?,'2026-12-08')",(amount,kind))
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
        self.assertEqual(self.db.execute('PRAGMA user_version').fetchone()[0],2)
    def tearDown(self): self.db.close()

if __name__=='__main__': unittest.main(verbosity=2)
