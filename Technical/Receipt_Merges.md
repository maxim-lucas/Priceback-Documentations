# Receipt merges: one paper, one receipt

**Added 2026-12-22** · Priceback #981 (backend) + Priceback-Admin #53 (web desk) · no migration (the `merged`
deletion type is migration 0065, 2026-11-25).

A shopper sometimes scans one paper as several receipts. Three ways put it back together. All three fold the other
receipts into the kept one by the same rule (§4).

| | What it joins | When | Switch |
|---|---|---|---|
| **Two Costco app screenshots** (RC-66b, since 2026-11-25) | the top and the bottom of a receipt the Costco app shows | after every upload | Admin · `RECEIPT_SCREENSHOT_MERGE` (on) |
| **Print-preview pages** (RC-89, new) | the pages of a Costco PDF receipt screenshotted from the iPhone's print preview | after every upload | Admin · `RECEIPT_PRINT_PREVIEW_MERGE` (on) |
| **The desk's Merge** (new) | 2 to 10 receipts of one shopper and one store, picked by an admin | on the admin web desk | none: an admin's action |

## 1. The case (prod, 2026-12-22)

A shopper (Sherbrooke #1367, purchase 2026-11-26) opened the Costco app's 4-page PDF receipt, pressed Print and
long-pressed one page at a time in the print preview. The three screenshots were scanned about 30 s apart and became
three receipts:

| Receipt | Scanned (Toronto) | Page | Lines stored | Σ lines | Tax stored | Photos |
|---|---|---|---|---|---|---|
| `r_1797936221963_ye5cj` | 05:43:42 | 1 | 34 | 813.23 | 0.00 | 3 |
| `r_1797936253948_zmouu` | 05:44:14 | 2 | 36 | 917.05 | 0.00 | 2 |
| `r_1797936285220_gez0r` | 05:44:45 | 3 | 5 | 126.87 | 0.00 | 2 |
| **The three together** | | | **75** | **1 857.15** | | **7** |
| **The paper** | | | **50** | **1 209.89** | **115.17** | TOTAL **1 325.06**, 48 articles |

Each screenshot shows:
- one page large;
- the page behind it, smaller;
- the print sheet's page menu ("Commencer à la page 2", "Arrêter après la page 2", "Ignorer la page 2" …);
- a "Page 2 sur 4" pill.

Read whole, a screenshot is two pages interleaved. The parser paired prices with the wrong rows and took Costco coupon
numbers (39xxxx / 40xxxx) for item numbers. Root cause and proof: RC-89 in `Technical/Receipt_Parser_Root_Causes.md`.
The fourth page was never scanned. The first three carry every item and the totals, and prove on their own.

**Datafix, 2026-12-22 about 11:47 Toronto.** Maxim asked: *"consolidate the receipt in 1 receipt only including all the
media pointing to the one receipt and review it, do the datafix in prod now"*, then *"should balance to the cent"*.
- **Backups:** `backup.rcpt_merge_20261222_*`: receipts 3, receipt_items 75, price_points 100, ocr_captures 7,
  products 51, quality_checks 3, review_queue 4, watch_registrations 1.
- **The receipt kept, `ye5cj`:** 50 lines read from the three photos, 1 209.89 + 115.17 = 1 325.06, 48 articles, instant
  savings 158.00. TPS 39.19 and TVQ 75.98 close from the line tax letters.
  - 29 price points removed, 43 written.
  - 3 junk products deleted (coupon numbers read as item numbers).
  - 3 crowd copies removed.
  - The watch registration went from 23 to 28 entries.
  - Marked reviewed, with every line desk-confirmed. No notice to the shopper.
- **`zmouu` and `gez0r`:** deleted as `merged`. 41 lines, 35 price points, 25 watch entries, 3 crowd copies and 4 junk
  products went with them. Their 4 photos moved to `ye5cj`, which holds all 7. The 4 drops the sweep had only staged
  went with their lines.
- **Spec:** `backend/data/bad-scan-repairs/r_1797936221963_ye5cj.json`. The app parser's reading of the three pages as
  the PDF (§2) gives the same 50 lines, item number for item number.
- **Open (Maxim's call):** the shopper paid three scans for one receipt. The two extra scan credits are not refunded.

## 2. The print-preview merge (automatic)

`backend/lib/printPreviewPages.js` (the pages) and `backend/lib/printPreviewReceiptMerge.js` (the merge).

**Reading a screenshot as a page: denoise, never extract** (`Technical/Receipt_Parser_Design_Rules.md`).
- `pageOfCapture` keeps only the words of the large page and reads the page's number from the menu.
  - The large page is found by text height. Its text is about twice the size of the page behind it (28 px against
    15 px on a 2 000 px screenshot). The menu, the pill and the status bar are larger still.
  - The number must be named by two menu rows ("… page 2").
  - Anything less is not a page.
- `documentOf` lays the pages out in page order as the PDF itself, one page per number. When a page was shot twice, the
  sharpest capture wins.
- The app's own parser then reads that as the PDF it was printed from:
  `lib/appReceiptParser.bundle.js` `parseReceiptText(text, { isPdf: true, words })`.
- No parser rule changed. A photo, a PDF or an app screenshot never gets here: it has no page menu.

**When it runs.** After every upload, once the captures are linked and the two-screenshot merge has settled. It is
skipped when that merge merged (`server.js`, `pagesMerging`). The upload's automatic review then judges the receipt that
was kept.

**A receipt is a candidate** when it is:
- live and Costco;
- not corrected by the shopper and not reviewed by a person;
- without a line with history (§4);
- and its stored text keeps the page menu (`mayBePrintPreviewText`: two menu rows naming one page; cheap, before any
  photo is read).

Its partners are the same shopper's other candidates scanned within 60 minutes either side, nearest first. At most 20
are looked at and 6 parts merged.

**A set of parts is one receipt only when** all of these hold. Larger sets are tried first.
1. Each page comes from one receipt only, and the pages run 1, 2 … k with none missing.
2. The pages, read as the PDF, are a Costco receipt (not a refund) with lines, a TOTAL and a TAX.
3. They prove on their own paper. These checks of the desk badge must pass (`receiptAutoFix.readingConfidence`, the
   `MUST_PASS` list): lines + tax = the printed TOTAL, the printed SUBTOTAL and TOTAL are the reading's, and the
   items-sold count is the lines'. No check may fail.
4. The part with page 1 was stored with the date and the warehouse the paper prints. Otherwise: `header_mismatch`.

Anything less merges nothing. The receipts stay as scanned, for a person (§3).

**What it writes.**
- The part with page 1 keeps the receipt, through the one repair path (`lib/badScanRepair`, mode `reparse`):
  - 2-digit item numbers kept (RC-82, the same warehouse), each number checked against the catalogue, the reader
    `parser`;
  - no admin marks, no product renamed, no notice;
  - a drop the sweep only staged goes with its line.
- Its OCR text becomes the PDF's paper. A missing header or footer is filled, and the purchase type is `warehouse`.
- The other parts are folded into it (§4).
- It is **not** marked reviewed: the app's approval judges it like any upload.
- The log line reads `[print-preview-merge] <ids> → <kept>: pages 1,2,3, 50 lines, total 1325.06`.

**The switch: on.** Maxim chose this automation (2026-12-22, root-cause option 3: "the server merges them by itself"). Turn
it off with Admin · `RECEIPT_PRINT_PREVIEW_MERGE` (read on every upload): the pages then stay as scanned, for the desk's
Merge. Measured before it shipped:
- **Prod, last 120 days:** 3 of 941 receipts carry two or more menu rows ending in "page N", and they are exactly this
  case.
- **Committed captures:** none of the 247 is taken for a page (228 receipts, 4 refunds, 15 Best Buy). This is pinned by
  `printPreviewPages.test.js`.

**Known limits.**
- Only French print sheets have been seen. The English menu names its page the same way ("Skip Page 2") and the
  patterns read it, but no English capture exists yet to prove it.
- A page shot only at 1 200 px can read a different paper: a fee lost, the total misread. Then nothing proves, nothing
  merges, and the desk does it.
- A part the shopper corrected or a person reviewed is never merged automatically.

## 3. The desk's Merge (admin web desk)

*"a button on admin web desk to select multiple receipt to merge"* (Maxim, 2026-12-22).

**Route.** `POST /api/admin/receipts/merge` (`backend/lib/deskReceiptMerge.js`). Admin only (403 `ADMIN_ONLY`). It shares
the desk's rate limit (`admin-reviews`).

| Field | Meaning |
|---|---|
| `receiptIds` | 2 to 10 receipt ids |
| `keepId` | the receipt kept (optional; used when the lines are joined) |
| `dryRun` | **true unless it is `false`**: the preview runs the whole merge and writes nothing |
| `allowUnbalanced` | `true` merges lines that do not add up to the printed TOTAL (the red "Merge anyway") |

The answer has `method`, `keepId`, `removeIds`, `lines`, `items`, `sum`, `tax`, `total`, `balanced`, `proven`,
`warnings` (`{ code, text }`, written for the admin) and, after a real merge, the kept `receipt`.

**How the kept receipt reads: the first way that applies.**
1. `print_preview`: the receipts are print-preview pages that prove one receipt (§2's own rule, `planSet`). Kept on
   page 1.
2. `screenshot`: two Costco app screenshots that prove one receipt (RC-66b's own rule, `planMerge`, a reviewed part
   allowed). Kept on the part that prints the totals.
3. `joined`: every receipt's lines in the order they were scanned (repair mode `merge`).
   - The TOTAL and the TAX are the paper's, read from the last receipt that prints them
     (`shared/receiptPrintedFigures`).
   - When none does, the total is the largest tax stored plus the lines' sum, and the preview says so.
   - Kept on the receipt the admin picks, else the first one scanned.

**Refusals: nothing is written.**
- 400 `INVALID_MERGE`: fewer than 2 or more than 10 receipts, or a kept receipt that is not among them. 400
  `INVALID_SPEC`: the merged lines are not valid.
- 404 `NOT_FOUND`.
- 409:
  - `DELETED`, `FOREIGN_RECEIPT` (two shoppers), `STORE_MISMATCH`;
  - `HAS_HISTORY`: a line was claimed, notified, unlocked or reviewed;
  - `UNBALANCED`: lines that do not add up, without `allowUnbalanced`;
  - and the repair's own refusals.

**Warnings: the merge still runs.**
- `dates_differ` and `warehouses_differ`.
- `kept_page_one` and `kept_bottom`: the admin's pick was overruled.
- `header_mismatch` and `print_preview_not_proven`: the pages were joined as lines instead.
- `no_printed_total` and `unbalanced`.

**Screen** (Priceback-Admin, Receipt review).
- **Picking:** a checkbox on every row. Picking never opens the receipt. Picks stay across filters and pages until
  merged or cleared, and are left out of the CSV.
- **The button:** "Merge N receipts…". It is off, with the reason beside it, unless the picks are 2 to 10 live receipts
  of one shopper and one store.
- **The drawer** shows:
  - how the receipts will be merged, in words;
  - the verdict: proven, adds up with no printed total, or does not add up;
  - the figures to the cent and the warnings;
  - the receipts, kept or merged into it, with a Kept choice when the lines are joined (it previews again);
  - the lines the kept receipt will carry.
- **Merging:** "Merge N receipts", or the red "Merge anyway" when the lines do not add up. Then the list refreshes and the
  kept receipt opens for review. Esc closes.
- Error messages never show a raw code (`src/lib/receiptMerge.ts`).

## 4. The fold: one rule for every merge

`backend/lib/receiptPartsFold.js`, `foldParts(tx, { keepId, partIds, by })`. It runs inside the repair's transaction,
after the repair has written the kept receipt's lines. It is called by all three merges.

**Refused, and the whole transaction rolls back,** when:
- a receipt is missing or already deleted;
- a part belongs to another shopper;
- any part line, live or deleted, has history (`LINE_HAS_HISTORY`).

History means a claim, a push, an unlock, or a review-queue row anyone acted on. A drop the sweep only staged is not
history: pending or superseded, never reviewed, never told. This is the repair's own rule.

**Each other part:**
- is deleted as `merged`. The shopper's phone drops it on its next sync, on builds 3.0.7 and later;
- loses its staged drops, then its lines, **for good**. A repair deletes the lines it replaces and a rejection a
  rejected receipt's the same way. A soft-deleted line would keep its junk product referenced, and the prune below
  could not remove it;
- loses its receipt price points: the same paper's observations now belong to the kept receipt. They are matched
  exactly, `starts_with(source_ref, '<partId>:')` (`lib/receiptPointRef`), never `LIKE '<partId>:%'`: an id holds
  `_`, LIKE's wildcard, and the phone chooses the id (Bugs_Common_Fixes #431);
- has its OCR captures (the photos and Vision's answers) moved to the kept receipt;
- leaves every watch registration. The registration is touched now, so a stale copy cannot put the entries back. The
  rewritten list goes to the server's registry once committed (`server.js`, `takeWatchRegistrations`);
- has this device's crowd copies of a price removed when no line of this device that day carries it any more (the
  repair's own function, `badScanRepair.removeCrowdCopies`);
- has the products only its lines referred to pruned, with a copy kept (`repos/junkProductsRepo`).

**Since 2026-12-22 the two-screenshot merge folds its top part this way too.** Before, the top part's lines were only
soft-deleted, and its photos, watch entries, crowd copies and junk products stayed behind.

## 5. What a merge never does

- It never merges across shoppers or stores, or a line with history.
- It never touches another receipt's price points: every match on a receipt's points is exact (`lib/receiptPointRef`).
- It never marks the receipt reviewed: the desk's Merge opens it for review, and the automatic merge leaves it to the app's
  approval.
- It never notifies the shopper.
- It never moves credits. The extra scans stay charged: refunding them is Maxim's call.

## 6. Old app builds

- **Additive.** One new admin route, one new repair mode (`merge`), one new Admin switch. Nothing a shipped build reads
  changes shape.
- **A merged part:** builds 3.0.7 and later drop it on their next sync, as they do for a desk deletion and for RC-66b
  since 2026-11-25. Older builds keep showing it until it is deleted on the phone.
- **The kept receipt** syncs its new lines the way every repair does.

## 7. Tests

| File | Covers |
|---|---|
| `backend/tests/printPreviewPages.test.js` | the page, its number, the PDF layout, the 50 lines to the cent, the 247-capture no-false-page sweep |
| `backend/tests/printPreviewReceiptMerge.test.js` | candidates, partners, page sets, the proof, the header check, the upload hook, the switch |
| `backend/tests/deskReceiptMerge.test.js` | the three methods, warnings, refusals, Merge anyway |
| `backend/tests/receiptMergeDb.test.js` | the fold end to end on the database, a history line rolling everything back, a wildcard-shaped part id never reaching another shopper's points, the route (403, preview, merge, 409, 400) |
| `backend/tests/receiptPointRef.test.js` | a receipt's points matched exactly (`starts_with`), never by LIKE; the refusals |
| `backend/tests/screenshotReceiptMerge.test.js` | the two-screenshot merge through the fold |
| Priceback-Admin `src/lib/receiptMerge.test.ts` | the selection rule, the request, the words, the figures, no raw code |
