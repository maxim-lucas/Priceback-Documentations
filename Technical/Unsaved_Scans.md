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
- `UNSAVED_SCAN_AUTO_SAVE` (ops flag): **on in production since 2026-12-29** (Maxim: *"yes for all"*; it shipped off, ground rule 6). `false` turns
  it off. The desk's **Save all that read well** does the same by hand.
- Desk: Receipts → **Rejected** → *Scans never saved* (admin.priceback.ca). Routes `/api/admin/unsaved-scans…`.

## Measured (prod, read-only, 2026-12-15)

736 unsaved captures: 353 rescanned, 86 price tags, 237 unreadable, **60 readable** (55 older than 3 days, 43
shoppers). Priceback #927, Priceback-Admin #37.

## Saving them (decided by Maxim, 2026-12-28; started 2026-12-29)

*"yes for all"*, to: save the good receipts that shoppers scanned and never saved, with no charge and no notice, the first 3 checked before the
switch is turned on.

1. **The first 3**, by `saveScan`: scans 10838 (Candiac #556, 33.96), 723 (Kanata #541, 463.19) and 4518 (Québec #503, 221.53). Every line, coupon
   and total matches the photo. No credit row and no notice on saving, `source = import`. Reviewed on the desk the same night.
2. **All 97 readable scans compared with a second reading** of the same photo (the two columns of RC-95, which place an amount by its printed
   order). 59 the same, 7 different, 12 without a second reading, 19 PDFs. Two of the 7 had a coupon on the wrong item with every total right
   (RC-97): "it proves itself" is not enough for that, so the switch waited for the fix.
3. **"No notice" means no push either.** One of the first 3 sent "You missed 1 price drop" at the next price sweep. Since Priceback #1008
   (Bugs #444) a saved scan is left out of the missed-drop push and of the monthly recap: one definition, `savedFromScanSql`. Home still counts the
   missed drop. A real drop on a saved receipt waits for a person on the desk, then is told and charged like any other.
4. **Switched on:** 2026-12-29 at 18:13 Toronto. The first run (18:45, 190 s) saved **106 receipts for 82 shoppers**, bought from April 22 to
   December 23: 26 in the last 30 days. 29 of the 82 had no receipt at all. More than the 83 counted on 12-28, because the fixes read more and more
   scans turned 3 days old. Checked after the run: every receipt has the date, the lines, the tax and the total of a fresh reading of its scan; the
   catalogue corrected 10 misread item numbers, all right; no credit row, no push; 14 missed drops recorded, none pushed; no copy of another receipt.
   The app approved 101 by itself at 19:40. 5 wait on the desk, their prices all right: 3 for the item count, 2 for a mark in a price (root causes,
   *Open* after RC-109). First real drops, waiting for a person: 3, $17 for two shoppers. Left out: 13 scans under 3 days old, which follow by
   themselves, the same two papers on two accounts (4 scans), and #226, a photo cut on its left side, dismissed by hand.

- **Judged on the text it is saved with** since #1004 (RC-106).
- **Dated by its scan** since Priceback #1009 (Bugs #445): `created_at` is the moment of the scan, the same one the receipt id carries. The first
  ones were dated by the day they were saved, so the desk counted them as scanned that day; corrected the same evening.
- **To compare again before a parser change:** read each readable scan with the old and the new bundle, line by line, from its stored envelope.
