# Stock everywhere, missed drops, the told saving end, promo codes, design C filters (2026-12-05)

What changed after Maxim's review of 4.1.0 (build 75), why, and where each rule lives. App PR on `maxim-lucas/Priceback`.

## 1. Stock reads the same on every screen

**Case:** #1929749 (Gingerbread House 3-Piece Set) at Abbotsford #163: Deals said "out of stock", Warehouse prices and
the product page said nothing. Same before and after #857.

**Root cause:** Deals read the savings harvest's reading on the saving (`savings.flags.stock`); every other screen read
`warehouse_stock_reads`. #857 mirrors a saving's readings into the table (`mirrorSavingReads`), but only when the
savings harvest next writes. The last run (00:39 UTC) was before the deploy, so the BC readings (#163, Richmond #54…)
never reached the table.

**Fix:**
- `warehouseStockRepo.mirrorLiveSavingReads`: every live saving's readings, once after each boot (bootMaintenance).
  4,452 live savings with readings on prod, three statements; idempotent (newest reading wins).
- Deals sends `stockReading` (any age, `{ status: in|out, at }`, the shape every other screen gets) and the row draws
  the one `StockChip`. `stock` (24 h) stays for installed builds.
- No reading at the warehouse: "Stock update not available" (`StockChip showMissing`), never blank: Deals rows at a
  warehouse, Warehouse prices rows, the product page and each nearby warehouse on it.
- Nearby stock: `shared/nearbyStock` now applies when the product is not in stock HERE (out, or no reading), on search
  rows and (new, additive `nearbyInStock` on `/warehouse-prices/history`) on the product page; a tap shows the nearby
  warehouses.
- The stock note is short ("Stock may have changed since this update."), only with an in-stock reading, under the
  price card, unframed.

## 2. Nearby comparison: adding a type never removes a warehouse

**Case:** 50 mi around Abbotsford: 6 warehouses; "+ Business Centres" made Richmond #54 disappear.
**Cause:** one cap (6) over the merged list; the nearer Business Centres pushed the farthest warehouse out.
**Fix:** `shared/priceHistory.comparisonWarehouses({ maxPerType })`: each type capped on its own.

## 3. Search order

Maxim's order (`shared/productInfo.rankSearchRows`): (a) the best match with a price, (b) other priced rows in stock,
(c) other priced rows, (d) the rest. Inside a group: better match, in stock, the order it came in.

## 4. Sherry's account (`113061211916122422153`), explained

- **TH BELT** (Nov 5, #1362, $26.99): told $7 (to $19.99) until Nov 29, not claimed; re-dropped Dec 4 with the saving
  until Dec 6. Costco's 30-day window for a Nov 5 purchase closes ON Dec 5, so Dec 4 was the last day: at 00:00 Toronto
  it left "To claim" and is a missed $7. Nothing was lost; no bug.
- **B/S BREASTS** (sold by the pack, $38.13): told $6 until Nov 18, then a $5 re-drop until Nov 29; she tapped Claimed
  ($6) on Dec 3. Maxim: the claim stays Claimed. The $5 re-drop is missed.
- After the fix: claimed $6, missed $12 ($5 + $7), to claim $0.

### The told saving end, in the main logic
A sold-by-the-pack drop's price is the shopper's own (paid − the saving, rule 8), so no price point carries it and
`priceDropRepo.savingEndsJoin` found no end; the phone then counted the receipt window. #857 patched the released drops
only. Now `savingEndsJoin({ item })` takes the later of the told end (`toldSavingEnds`: pushes and re-drops) and the
price points' end, for every per-line caller: released drops, claim reminders, unreachable-shopper rows, reminder
emails.

### Missed drops that have no row
`missedDropsRepo.lapsedToldDrops` (pure, the one rule): per line, one drop per told price (its latest end). Missed when
its saving ended, except the drop the line shows now (the phone counts it, `productStatus.isMissedLine`) and, on a
claimed line, the drop closest to what was claimed and any drop that ended on/after the claim day. `summaryFor` adds it
to the `missed` total (additive `ended` / `told` breakdown), so every build's hero says it.

## 5. Missed drops have a place

Purchases › **Missed drops** (link under Claimed, with the total; the hero's missed line opens it): the products whose
drop was missed, each "Missed $x"; on top, the total and the part listed by no product (savings that ended before we
could tell, an earlier drop on a product claimed later; never charged). One rule: `productStatus.isMissedLine`.

## 6. Purchases tab
The Receipts | Products selector is back under the store pills (Products by default); the link to the receipts under
the products is gone (`ReceiptListBody` draws the same list as the store pages' Receipts screen).

## 7. Product details
`productAttributes.isMeaningfulSpec`: a pack of one ("1 set", "1 each"), a placeholder or a value repeating its label is
not a detail. Nothing meaningful → no details card at all.

## 8. Promo codes
The paywall shows a code applied only when opened from the active Black Friday panel (`panelPromoCode`). Any other
opening takes a code left on the account off it (`DELETE /api/me/promo-code`, `promoCodesRepo.detachAll`), so the
server never applies one the shopper did not type. "Remove" on an applied code. Bonuses already paid are untouched.

## 9. Filters: design C as approved (canvas artboard C3)
One sheet on Deals, Warehouse prices and the admin Price lookup (`TwoPaneFilterSheet` + `warehousePane`): no chip row,
no badges (a set pane's rail label is green), no Membership, no "Show only"; Warehouse full width (type on top,
Compare as two pills, Distance, then the searchable list of that type, nearest first, names in full); "Or your own
range" under Price (server `min`/`max`, Deals additive); Deals' only difference: the "Ending soon" sort. The admin keeps
Store, Source, Period and Only (savings, verified).

Also fixed: 4.1.0's `WarehousePricesScreen` rendered stray JSX text after the sheet (`)} showLabel=… />` as raw text
outside `<Text>`), pinned by `twoPaneFilterSheet.test.js`.

## Profile
"Subscribe or buy credits" sits right before Earn free credits (Pay-as-you-go only).
