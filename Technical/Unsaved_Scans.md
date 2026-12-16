# Unsaved scans: every refusal on the Rejected list, the good ones saved

**Decided by Maxim, 2026-12-15.** *"the rejected … should have been found in the rejected receipts, same logic
rule"* and *"any rejected receipt that has been rescanned should be skipped but if the user is still active and didnt
retry and the receipt is good to parse do it"*. "Still active" = **the account exists and is not flagged** (chosen over
an app-opening window of 7, 30 or 60 days).

## Why

The app refuses a scan on the phone for many reasons and reported only two (poor photo, store not supported). On
2026-12-15, 36 shoppers who never saved a receipt had a readable Costco receipt in their scans; most never scanned again.
A refused scan leaves its OCR capture unlinked (`lib/ocrCapture` links a capture only to the receipt it became), so the
server can find every one of them, whatever the app said.

## The rule (one definition: `backend/lib/unsavedScans.js`)

Each unlinked capture is read again with the server's copy of the app parser and gets one outcome
(`unsaved_scans`, migration 0093):

| Outcome | Means |
| --- | --- |
| `rescanned` | the shopper saved this paper or scanned it again: a receipt of theirs (live or deleted) or a later scan (14 days) carries 60 % of its item numbers, or a receipt has the same date and total. Skipped. |
| `readable` | not retried and the reading proves itself (`receiptServerParse.proves`: lines + tax = total, the figure rules, the printed SUBTOTAL or TOTAL). |
| `unreadable` | not retried and it does not (no store, no date, no total, or it does not close). |
| `not_a_receipt` | the app's price-tag (or other) flow. Never listed. |
| `saved` / `dismissed` | done on the desk (or by the switch). |

**Compare by item number, never by raw text.** A raw scan's "item-like" lines include the warehouse address (`1100 BOUL
MALONEY OUEST`): two trips to one warehouse sharing one item read as one paper (caught by the route test).

**Saving** creates the shopper's receipt with no notice and no charge, `source = import`, not reviewed, the parser's
cleaned text as `raw_ocr`, the shopper's province and latest device, and links the scan's captures. Automatically only
when: the account exists and is not flagged, the scan is over 3 days old (the app's offline queue may still be saving
it), and no other account has a receipt or scan with the same date and total (the same paper on two accounts would vote
twice). The admin's **Save anyway** takes a typed date / store / warehouse.

## Where it runs

- Hourly at :45 (`classifyPending`, cheap when nothing is new); a new parser build re-reads open scans.
- `UNSAVED_SCAN_AUTO_SAVE` (ops flag) ships **OFF** (ground rule 6); the desk's **Save all that read well** saves the backlog.
- Desk: Receipts → **Rejected** → *Scans never saved* (admin.priceback.ca). Routes `/api/admin/unsaved-scans…`.

## Measured (prod, read-only, 2026-12-15)

736 unsaved captures: 353 rescanned, 86 price tags, 237 unreadable, **60 readable** (55 older than 3 days, 43
shoppers). Priceback #927, Priceback-Admin #37.
