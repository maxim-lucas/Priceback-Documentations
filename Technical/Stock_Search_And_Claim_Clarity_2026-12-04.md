# Stock from one table, rows that say something, the search order, and a drop's two clocks (2026-12-04)

Maxim's list of 2026-12-04, for both browse screens (Deals and Warehouse prices) and the receipt screen. What each
rule is, where its one definition lives, and the production case behind it.

## 1. Stock: one table, every reading in it

**Case.** #1929749 (Gingerbread House 3-Piece Set) read *out of stock* on Deals and nothing (or *in stock*) on
Warehouse prices and in its nearby comparison.

**Root cause (proved on production).** Two places held stock readings, and each screen read one of them:

| Reader | Read from |
| --- | --- |
| Deals (`dealsRepo.loadRawRows`) | the newest of the saving's `flags.stock` (savings harvest), `flags.liveChecks` (live check) and `warehouse_stock_reads` (daily read) |
| Warehouse prices, its nearby comparison, the price checker (`warehouseStockRepo.readsForProducts` / `inStockReadsAt`, `priceCheck.stockOf`) | `warehouse_stock_reads` only |

On 2026-12-05 00:39 UTC the savings harvest read the product out of stock at 11 warehouses. For 7 of them
`warehouse_stock_reads` had no row, and for 4 an older *in stock* (e.g. 530, 1798).

**Fix (write path).** Every stock reading lands in `warehouse_stock_reads`, the newest reading winning:
`warehouseStockRepo.mirrorSavingReads(savingIds)`, called by `savingsRepo.recordHarvestStock` (each Same-Day harvest
run) and `savingVerifyRepo.storeLiveCheck` (each live check). The table is the one answer; Deals' newest-of-three
gives the same result. A reading of the same instant replaces the row (`<=`, as `saveHarvestReads`). Rows heal on the
next harvest run: no backfill was run.

Pinned by `backend/tests/savingsHarvestDb.test.js` ("the same readings in the one stock table").

## 2. A row with nothing to say is not listed

**Rule (Maxim):** *"Dont show any products with no information at all … should be hidden but should have a message to
clarify that this might be a product isnt stored yet in our database and check later."*

One definition: `shared/productInfo.hasShopperInfo` — a price, a running saving or a stock reading. Applied by the
server: `_buildWarehousePriceList` (the list is built without such rows, so every count, department and filter is over
what is shown) and `dealsRepo.applyDealsQuery`. The Warehouse prices answer carries `hiddenNoInfo` (additive); the app
says "n more products match, but we have no price or stock for them yet …" under a search, or a titled empty state
when only such products matched. The public site already listed priced rows only (`catalogueOnly`).

## 3. The search order

**Rule (Maxim):** *"always priorities by the accurate results first but if it is not relevant (no prices) show the one
with prices and stock availability in top of the list then the rest."*

One definition: `shared/productInfo.rankSearchRows` — priced rows first; among them the best match
(`matchRank`, the twin of the SQL rank in `adminPriceLookupRepo`: exact item number 3, name starts with the words 2,
every word at a word start 1, else 0); then in stock first; then the order it came in. Applied on the default order
only (Warehouse prices `recent`, Deals `saving`): a sort the shopper picked is theirs.

Pinned by `__tests__/productInfo.test.js`.

## 4. A drop's two clocks (Sherry's claim)

**Case.** A shopper (Gloucester receipt of 2026-11-05) was told on 2026-11-16 of a $6 drop on B/S Breasts; the saving
ended 2026-11-18. On 2026-12-03 the app showed "2 days left" (the receipt window, closing 2026-12-05); she asked at
the desk and Costco refused: the saving had ended.

**Root cause (proved on production).** The released-drops list (`priceDropQueueRepo.releasedForUser`) dated each drop
by `savingEndsJoin`, which looks for a price point at the **told price**. A sold-by-the-pack drop's price is the
shopper's own (paid − the saving, rule 8): no price point carries $32.13, so the end came back null and the phone
fell back to the receipt window. The push itself had stored the end (`price_drop_notifications.saving_ends =
2026-11-18`).

**Fix.** The released list's `savingEnds` is the end the shopper was **told** first
(`priceDropRepo.toldSavingEnds`: the push's, a re-drop's), then the price points'. Pinned by
`backend/tests/releasedDropsDb.test.js` ("keeps the end it was told").

**Clarity on the receipt screen.** A drop now shows its two clocks apart — *Saving ends …* and *Receipt window: n days
left* — with one sentence: Costco refunds a drop only while the saving runs. A **See the deal** button (on the drop
card and on each dropped line) opens the product's price page at the receipt's warehouse.

**The Expired badge.** A line claimed after its saving ended reads **Expired · saving ended {date}**
(`productStatus.claimedAfterSavingEnded`; the end from the server's new additive `toldSavingEnds` on a claimed line,
else the phone's own record). It stays in the Claimed history.

## 5. Subscribe, in sight

A shopper did not know how to subscribe. For a Pay-as-you-go shopper only (`premium === false`, the server's verdict
through the healed cache; never for a subscriber, never while the plan loads):

- Home's header: a **Subscribe** button.
- Home's guarantee strip: its button reads **Subscribe ›** and opens the plans (it opened Manage subscription).
- Profile: the hero card's button reads **Subscribe or buy credits**, and the same button sits full-width under the card.

Pinned by `__tests__/subscribeButtons.test.js`.

## 6. Open: costco.ca against Same-Day (#1785046)

The Christmas tree read $6 off on Same-Day and $60 off on costco.ca. Production holds Same-Day's $6 only, in 8
provinces: costco.ca's coupon pages (`costco_coupons`) had no saving for it, and the weekly costco.ca catalogue
(`costco_ca_catalog`, last run 2026-11-29) does not carry the item. So there is nothing to compare yet. A costco.ca
product-page saving is often **Online Only** (the coupon harvest skips those tiles on purpose: Costco warehouses do
not match them). Proposal, for Maxim's go-ahead: read the costco.ca product page's price and saving for products with
a running Same-Day saving, flag every disagreement on the web desk (information only), and measure how often each
source was right before any precedence rule (costco.ca wins, or the higher saving wins) is switched on.

### Finding (2026-12-04, after Maxim's go-ahead)

- costco.ca's product page prints its price in JSON-LD: **$179.99**, online out of stock. Its "$60 OFF" is not in the
  page: it is filled by Costco's internal price service (`gdx-api.costco.com/catalog/product/dispprice-api`, keys
  embedded in the page). Calling it was refused by the session's permission check; it is an unofficial use of
  Costco's internal API, so it waits for Maxim's explicit approval.
- Same-Day: warehouse shelf **$159.99**, saving $6 → **$153.99**. costco.ca after its $60 is $26 above what a warehouse
  shopper pays: the $60 is an online saving on a higher online price (about $239.99). Applying it to the warehouse
  price would have told shoppers $99.99, which the desk refuses.
- Decision pending: no automatic costco.ca saving and no precedence rule. With approval, the web desk flag compares
  costco.ca's online price and saving against the warehouse price after Same-Day's saving, and marks an online-only
  saving as such.
