# Operations lab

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
