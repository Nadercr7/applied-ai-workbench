# Operations lab

![A second payment](overview.png)

[Case study](https://nadercr7.github.io/work/applied-ai-workbench/) · [Change a receipt](https://nadercr7.github.io/applied-ai-workbench/site/#invoice)

[Try the seven examples](https://nadercr7.github.io/applied-ai-workbench/site/). Independent demonstrations using public data and fictional records. No client work or production outcomes are implied.

## What would you reorder?

A retailer needs to set next week's order quantities. Pick a product, change the stock on hand and compare three forecasts. The calculator rounds forecast demand up, adds a unit buffer and subtracts available stock, with a minimum purchase of zero. It assumes no incoming orders and one week of coverage.

[Online Retail](https://doi.org/10.24432/C5BW33), D. Chen (2015), UCI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modified into weekly totals for 24 frequently sold product codes. Only positive price and quantity lines with conventional product codes are included. Credits are excluded. Missing weeks count as zero recorded units. Product selection uses only the initial 40 full weeks starting 6 December 2010.

The forest uses six lagged weeks, a four-week mean and six-week volatility. We fit once, then supply actual past sales at each weekly cutoff. Across 288 one-week predictions in weeks 41–52, the four-week mean scored 176.5 units MAE, the forest 199.9 and the previous week 213.3. The comparison informed model choice. It cannot establish future savings or account for unavailable stock.

Run `python -m pip install pandas numpy scikit-learn openpyxl` then `python build.py` to rebuild the stock file. Serve with `python -m http.server 8000 --directory site --bind 127.0.0.1`. The source archive stays local.

## Other workflows

- [Sales](site/#sales) — sample n8n export with manual trigger and template drafts. The browser shows separately generated, reviewed Qwen examples. Editing clears approval. Download only.
- [Policy](site/#policy) — three saved Nomic retrievals over 32 fictional PDF passages. Live keywords require every term. Results are source excerpts, including possible false positives. Run `python models.py` with local Ollama, nomic-embed-text and qwen3:8b to regenerate raw examples.
- [Invoice](site/#invoice) — adjust one payment, compare balances and download a CSV. The Excel download contains the original example.
- [Support](site/#support) — three queues and a 65% review threshold. Scores from 30 fictional training messages are illustrative and uncalibrated.
- [Booking](site/#booking) — optional browser speech recognition and an ICS download. Recognition may use your browser vendor's servers. Reservations last until refresh.
- [Research](site/#research) — opt-in Crossref metadata lookup and DOI shortlist export. Verify papers before citing them.

No Google account, live mailbox, shared calendar or production data is connected.

## Reproduce the invoice audit

[Example workbook](site/sample-audit.xlsx) · [Extraction code](pipeline.py) · [Tests](test_pipeline.py)

Run these commands in an isolated Python environment and use Node 22 for the browser logic tests.

```sh
python -m pip install -r requirements.txt
python pipeline.py
python -m unittest -v test_pipeline
node --test test_lab.mjs
```

The script creates 30 fictional invoices in three layouts. The audit matches 26, holds two duplicate rows, flags one short payment and one currency mismatch. It preserves each matched field's page and source line. A separate test introduces a receipt with no invoice. The parser targets these layouts. The examples do not establish accuracy on arbitrary documents.

For an optional local visual read, install Ollama with qwen3-vl:4b and call `extract(Path("example.png"))` from Python after importing Path and extract. The image stays on localhost. A visual read always needs review. Image-only PDFs should be rendered to page images first.

## Approval and access examples

[Google Sheets sandbox](sheets.gs) · [n8n export](site/workflow.json)

In a blank sandbox spreadsheet, add a Leads sheet with the eight headers listed in sheets.gs. Format Due as plain text and add checkboxes in column G. Copy the bound script into Apps Script. Use fictional records with status open and a draft. Checking a single box writes eligible entries to Test inbox in the workbook. Row edits clear the checkbox. The local tests cover eligibility logic, not a live Google account. No mail service is called.

The Python tests exercise a separate SQLite inbox, stale draft rejection and team filtering before keyword matching. Use a trusted server identity for real permissions. The public browser samples have no private data or authorization layer.

The stock calculator now accepts incoming units and 1–12 weeks of lead time at constant forecast demand. Appointment display supports time zones and releasing a slot within the current tab. Research exports include reading notes and deduplicate DOIs. The support queue lets reviewers adjust the threshold.
