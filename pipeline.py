"""Offline examples. Run python pipeline.py to create synthetic PDFs and an audit."""
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path
import base64, csv, json, re, sqlite3
from urllib.request import Request, urlopen

from fpdf import FPDF
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from pypdf import PdfReader


def extract(path):
    """Keep a page reference and the exact lines for human review."""
    if path.suffix.lower() == ".pdf":
        pages = [page.extract_text() or "" for page in PdfReader(path).pages]
    else:
        # Optional local OCR for PNG or JPEG files. All visual reads require review.
        if path.suffix.lower() not in (".png", ".jpg", ".jpeg"):
            raise ValueError("Expected a PDF or image")
        payload = dict(model="qwen3-vl:4b", stream=False, think=False,
                       prompt="Transcribe only. Preserve line breaks. No commentary.",
                       images=[base64.b64encode(path.read_bytes()).decode()])
        req = Request("http://127.0.0.1:11434/api/generate", json.dumps(payload).encode(),
                      {"Content-Type": "application/json"})
        with urlopen(req, timeout=150) as result:
            pages = [json.load(result)["response"]]
    ids, totals = [], []
    for page, text in enumerate(pages, 1):
        for line in text.splitlines():
            m = re.fullmatch(r"(?:Invoice(?: ID)?|Bill)\s*[:#]?\s*([A-Z]\d{3,8})", line.strip(), re.I)
            if m:
                ids.append((m[1].upper(), page, line.strip()))
            m = re.fullmatch(r"(?:Amount due|Total|Balance)\s*:?\s*(USD|EUR)\s*(\d{1,8}\.\d{2})", line.strip(), re.I)
            if m:
                totals.append((m[1].upper(), Decimal(m[2]), page, line.strip()))
    if len(ids) != 1 or len(totals) != 1:
        return (path.name, "", "", None, "", "", "Check source")
    key, p1, l1 = ids[0]
    unit, amount, p2, l2 = totals[0]
    return path.name, key, unit, amount, f"p.{p1} {l1}", f"p.{p2} {l2}", (
        "Review OCR" if path.suffix.lower() != ".pdf" else "")


def reconcile(rows, receipts):
    counts = Counter(row[1] for row in rows)
    paid = defaultdict(list)
    for key, currency, amount in receipts:
        if not re.fullmatch(r"[A-Z]\d{3,8}", key) or currency not in ("USD", "EUR"):
            raise ValueError("Invalid payment reference")
        if not re.fullmatch(r"\d{1,8}\.\d{2}", str(amount)):
            raise ValueError("Use nonnegative amounts with two decimals")
        paid[key].append((currency, Decimal(amount)))
    for name, key, unit, amount, ref, total_ref, reason in rows:
        delta = None
        if not reason:
            if counts[key] > 1:
                reason = "Duplicate"
            elif any(c != unit for c, _ in paid[key]):
                reason = "Currency mismatch"
            else:
                delta = amount - sum(p for _, p in paid[key])
                reason = "Outstanding" if delta > 0 else "Overpaid" if delta < 0 else "Matched"
        yield name, key, unit, amount, delta, reason, ref, total_ref
    for key in paid.keys() - counts.keys():
        yield "", key, "", None, None, "Missing invoice", "", ""


def audit(files, receipts, output):
    book = Workbook()
    ws = book.active
    ws.title = "Audit"
    ws.append(["File", "Invoice", "Currency", "Total", "Balance", "Status", "Reference", "Total reference"])
    for row in reconcile([extract(p) for p in files], receipts):
        ws.append(list(row))
        for cell in ws[ws.max_row]:
            if cell.data_type == "f":
                cell.data_type = "s"
            cell.fill = PatternFill("solid", fgColor="E1F3E9" if row[5] == "Matched" else "FFF1D6")
    for col, width in zip("ABCDEFGH", (22, 14, 14, 14, 14, 24, 30, 34)):
        ws.column_dimensions[col].width = width
        ws[col+"1"].font = Font(bold=True, color="FFFFFF")
        ws[col+"1"].fill = PatternFill("solid", fgColor="143E34")
    ws.freeze_panes = "B2"
    ws.auto_filter.ref = ws.dimensions
    book.save(output)


def examples(root):
    root.mkdir(exist_ok=True, parents=True)
    paths, receipts = [], []
    for i in range(30):
        key = "B"+str(100+i if i != 29 else 128)
        unit = "EUR" if i % 4 == 0 else "USD"
        a, b = [("Invoice", "Total"), ("Invoice ID", "Amount due"), ("Bill", "Balance")][i % 3]
        pdf = FPDF()
        pdf.add_page()
        pdf.set_font("Helvetica", size=18)
        pdf.multi_cell(0, 12, f"Example shop {i%3+1}\n{a}: {key}\n{b}: {unit} 300.00")
        path = root/f"sample-{i:02}.pdf"
        pdf.output(path)
        paths.append(path)
        receipts.extend([(key, unit, "180.00"), (key, "EUR" if i == 7 else unit, "100.00" if i == 5 else "120.00")])
    return paths, receipts


def readable(db, team, query):
    """team must come from the trusted application, never from the search text."""
    rows = db.execute("SELECT source,page,body FROM passages WHERE team IN (?, 'all') AND active=1", (team,))
    terms = set(re.findall(r"\w+", query.lower()))
    return [r for r in rows if terms and terms <= set(re.findall(r"\w+", r[2].lower()))]


def queue(db, leads, day):
    blocked = {row["id"] for row in leads if row["status"] != "open"}
    with db:
        for row in leads:
            if row["id"] not in blocked and row["due"] <= day:
                db.execute("INSERT OR IGNORE INTO drafts VALUES(?,?,0)", (row["id"], row["draft"]))
        for key in blocked:
            db.execute("UPDATE drafts SET blocked=1 WHERE id=?", (key,))


def approve(db, key, reviewed_text):
    """The local test inbox stores one approved draft per lead. No email is sent."""
    with db:
        return db.execute("""INSERT OR IGNORE INTO inbox SELECT id,body FROM drafts
                           WHERE id=? AND body=? AND blocked=0 AND trim(body)<>''""",
                          (key, reviewed_text)).rowcount == 1


def sandbox():
    db = sqlite3.connect(":memory:")
    db.executescript("""
    CREATE TABLE drafts(id TEXT PRIMARY KEY, body TEXT, blocked INTEGER);
    CREATE TABLE inbox(id TEXT PRIMARY KEY, body TEXT);
    CREATE TABLE passages(team TEXT,source TEXT,page INTEGER,body TEXT,active INTEGER);
    """)
    return db


if __name__ == "__main__":
    folder = Path("output")
    files, payments = examples(folder)
    audit(files, payments, folder/"audit.xlsx")
    print("Open output/audit.xlsx and filter by Status.")

