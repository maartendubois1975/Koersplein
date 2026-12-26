import sqlite3
import tempfile
import unittest
from pathlib import Path
from transfer_ledger import classify, complete_rows, persist


class Ledger(unittest.TestCase):
    def test_review(self):
        self.assertEqual(classify(['existing','existing']), 'both_match')
        self.assertEqual(classify(['existing','snapshot']), 'one_matches')
        self.assertEqual(classify(['existing','conflict']), 'conflict')
        self.assertEqual(classify(['snapshot','trade_review']), 'trade_review')
        self.assertEqual(classify(['existing','unit_review']), 'unit_review')
        register = [dict(mic=m, isin='TEST', complete=True) for m in ('AAAA','BBBB')]
        evidence = [('AAAA','TEST','2026-12-21','close','register.json',0,'existing',False)]
        rows = list(complete_rows(register, evidence, {}))
        self.assertEqual([r[3] for r in rows], ['existing','missing'])
        with self.assertRaises(ValueError):
            list(complete_rows(register[::-1], evidence, {}))

    def test_atomic(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            row = ('AAAA','TEST',0,'snapshot','snapshot','unconfirmed','','')
            with self.assertRaises(sqlite3.IntegrityError):
                persist(root,'m',[row,row])
            self.assertFalse(list(root.iterdir()))
            target = persist(root,'m',[row])
            before = target.stat()
            self.assertEqual(persist(root,'m',[row]).stat().st_ino, before.st_ino)
            self.assertEqual(before.st_mode & 0o077, 0)
            with sqlite3.connect(target) as db:
                db.execute('DELETE FROM review')
            db.close()
            with self.assertRaises(ValueError):
                persist(root,'m',[row])
            root.chmod(0o755)
            with self.assertRaises(ValueError):
                persist(root,'m',[row])


if __name__ == '__main__':
    unittest.main()
