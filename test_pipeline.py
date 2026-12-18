import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from collections import Counter
from openpyxl import load_workbook
from pipeline import audit, examples, sandbox, readable, approve, queue, extract


class WorkflowTests(unittest.TestCase):
    def test_audit(self):
        with TemporaryDirectory() as tmp:
            paths, receipts = examples(Path(tmp))
            for i, path in enumerate(paths):
                _, key, currency, amount, *rest = extract(path)
                self.assertEqual(key, "B"+str(min(i+100,128)))
                self.assertEqual(currency, "EUR" if i%4==0 else "USD")
                self.assertEqual(amount, 300)
            output = Path(tmp)/"test.xlsx"
            audit(paths, receipts+[("Z999","USD","10.00")], output)
            book = load_workbook(output)
            rows = list(book.active.values)[1:]
            book.close()
            self.assertEqual(Counter(r[5] for r in rows), {"Matched":26, "Duplicate":2,
                "Outstanding":1, "Missing invoice":1, "Currency mismatch":1})
            self.assertEqual(rows[5][4],20)
            self.assertIsNone(rows[7][4])

    def test_sales(self):
        db=sandbox()
        leads=[dict(id=str(i),status="open",due="2026-12-17",draft="Draft") for i in range(4)]
        leads.extend([leads[0],dict(leads[1],status="opted out"),dict(leads[2],status="replied")])
        leads[3]["due"]="2027-01-01"
        queue(db,leads,"2026-12-18")
        self.assertEqual(db.execute("select count(*) from drafts").fetchone()[0],1)
        db.execute("update drafts set body='Edited'")
        self.assertFalse(approve(db,"0","Draft"))
        self.assertTrue(approve(db,"0","Edited"))
        queue(db,leads,"2026-12-18")
        self.assertFalse(approve(db,"0","Edited"))
        queue(db,[dict(leads[0],status="replied")],"2026-12-18")
        self.assertEqual(db.execute("select blocked from drafts").fetchone()[0],1)

    def test_retrieval(self):
        db=sandbox()
        db.executemany("insert into passages values (?,?,?,?,?)",[
            ("sales","Sales",1,"Lead policy",1),("support","Service",2,"Issue policy",1),
            ("all","Old",3,"Expired policy",0),("all","Guide",4,"Global policy",1)])
        self.assertEqual([r[0] for r in readable(db,"sales","policy")],["Sales","Guide"])
        self.assertEqual([r[0] for r in readable(db,"support","policy")],["Service","Guide"])
        self.assertEqual(readable(db,"support","Lead"),[])
        db.execute("delete from passages where source='Guide'")
        self.assertEqual(readable(db,"sales","Global"),[])
        self.assertEqual(readable(db,"sales","unknown"),[])

