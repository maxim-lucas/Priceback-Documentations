# Screenshot date fit and shopper tips (2026-12-03)

Two admin-desk features that came out of one production case.

## The case

A new account at warehouse #84 (Lévis, QC) uploaded a screenshot of the Costco app's **Commandes et achats** item list
twice: `r_1796343935867_u7z8k`, dated Nov 6, and `r_1796344151318_2j4ev`, dated Nov 30. The two OCR texts are
identical, down to the status-bar clock (19:24). The screenshot prints no date and no totals block, so the shopper
picked both dates. A third receipt, `r_1796344074096_qa59r`, is a different, complete screenshot (it closes to
SUBTOTAL 232.66 + TAX 27.85 = 260.51) that shares only one line with the others.

`lib/duplicateReceipt.comparePapers` flagged the pair as **Possible copy** (14 of 14 lines in order). That was correct:
from 3 lines up, the rule ignores the date on purpose (the 2026-11-11 case).

Every item was read correctly: 14 product lines plus the eco fee and deposit (ignored lines), and both TPDs netted
(MACARONS 18.99 − 4.00, KPOP SQUISH 39.99 − 10.00). The stored "total" is the sum of the lines, and the tax is $0,
because the totals block is outside the screenshot.

**Which date is real: Nov 6.** The receipt prints MACARONS −$4.00. The official Same-Day saving for that item in
Québec, which includes #84, ran Oct 26 → Nov 8 and Nov 16 → 22, so not on Nov 30. OASIS LEGUME was bought at the full
$16.99, and its official $3.50 saving ran Nov 9 → 22, which fits Nov 6 too. The only dates the paper fits are
Oct 26 → Nov 8.

The automatic screenshot merge (`lib/screenshotReceiptMerge`) did not apply. It joins a top part with a bottom part
that prints the totals, and here both uploads were the same middle part.

## Date fit: `backend/lib/receiptDateFit.js`

For a Costco app screenshot, or any receipt with possible copies, `GET /api/admin/receipts/:id` returns `dateFit`
(additive). The web desk shows it as **Purchase date check**. Every candidate date is judged: the receipt's own date
and its copies' dates.

- **Fits:** an instant saving printed on the paper (`TPD/<item> 4.00-`) matches a saving of that amount at that
  warehouse (or province-wide) running that day.
- **Against:** official savings of that item are on record and none covers the day. Or an official saving was
  running that day on a line bought at full price, with enough units for its minimum quantity.
- Only **official** savings sources can rule a date out (every source type except `blog`, CLAUDE.md price-sweep
  rule 12). A blog post can only confirm. A saving with `saving_warehouses` rows speaks only for those warehouses.
  The purchase province is `priceDropRepo.purchaseProvinceSql` (rule 10).
- `likelyRanges` lists the days, over the last 90 days, with nothing against and the most evidence for.
  `best` names one candidate when exactly one of several fits.
- It is advice only: it never changes a date (ground rule 6).

Tests: `backend/tests/receiptDateFit.test.js` (the production case as the fixture).

## Shopper tips: send a notice without rejecting

`shared/shopperTips.js` is one list, synced to `backend/shared`. It is the sibling of
`shared/receiptRejectionReasons.js`.

| Code | Push key | Push type (switch, tap) |
| --- | --- | --- |
| `export_receipt_file` | `shopperTip.export_receipt_file` | `receipt_quality_notice` (opens the receipt) |
| `approved_export_receipt_file` | `shopperTip.approved_export_receipt_file` ("your receipts are approved" + the export tip, first sent for this case) | `receipt_quality_notice` |
| `check_purchase_date` | `shopperTip.check_purchase_date` | `receipt_quality_notice` |
| `past_receipts` | `pastReceiptsTip` (the scheduled tip's own words) | `past_receipts_tip` (opens Scan) |
| `scan_right_after` | `shopperTip.scan_right_after` | `scan_reminder` (opens Scan) |
| `claim_at_desk` | `shopperTip.claim_at_desk` | `receipt_quality_notice` |
| `mark_claimed` | `shopperTip.mark_claimed` | `receipt_quality_notice` |

The screenshot tip also asks the shopper to pick the purchase date shown at the top of the receipt in the Costco app.

- `GET /api/admin/shopper-tips` returns every tip with its exact title and body in every language. The desk's
  confirm dialog shows that text, so **the admin approves the content before it is sent** (Maxim, 2026-12-03).
- `POST /api/admin/shopper-tips/send { tip, receiptId? | userSub? }` sends it. The recipient is the receipt's owner,
  read from the database. The admin's confirmed tap is the approval. An unknown code is a 400 and nothing is sent.
- A tip never uses a new push type. An existing type keeps its category switch and its tap route on every
  installed build.
- Web desk: **Send a tip ▾** beside **Reject ▾** on a receipt, and on each price drop's details.

Adding a tip: add one entry to `shared/shopperTips.js`, add its EN + FR keys to `pushI18n.js`, and run
`node scripts/sync-shared.js`. `backend/tests/shopperTips.test.js` checks the copy, the type and the route.
