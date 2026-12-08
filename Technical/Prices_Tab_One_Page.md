# The Prices tab: one page, two sides (2026-12-08)

Priceback #891 (server), #892 (app), release 4.2.0 (build 78). Approved by Maxim on the proposal canvas, option A
for "no saving", no "Ending this week", Clear filters resets the order.

## Why

Maxim, 2026-12-08:

- "the user input is refined on every char which always lead to fake not found results and show always the message
  not found and results are below (this is not acceptable)";
- "the results should always show then if there is none at all we show the messages";
- "clear filters doesnt clear all the filters (should always keep the warehouse selection)";
- "always show the search bar … always respect the tab selection";
- "in stock filter should be available for both sections and in the same place";
- "any path … pointing only at the warehouse prices page or deals only should now point only to the new design page";
- "should improve overall performance on cold load".

## Root causes found

| Symptom | Cause |
| --- | --- |
| "Not found" above results | A search on On sale made two requests: savings (fast) and regular prices (slow). The empty card rendered as soon as the savings came back empty, and the regular prices were then listed under it. |
| Message for the words before | The empty state read `status` only. An answer for "mi" was still on screen while "mil" was pending. |
| Tab choice ignored | While a search ran, the switch was dimmed and the search read both sides. |
| Sale item on top of best matches | Savings were always listed first, above the regular prices. |
| Clear filters inconsistent | There were four different resets. They kept the quick pills, the sort or Compare in different combinations. |
| Slow first open | The server built a warehouse's full list (about 6,000 rows, 6 to 13 s) on the first open of each Toronto day. It kept only 24 lists, for 56 keys in use. |

## The rules (one definition: `src/services/pricesTab.js`)

1. **The search box is always there.** Its × clears the words only. The words apply to the side the shopper is on.
2. **The side is the shopper's.** On sale lists savings only, in best-match order while searching. All prices is
   every price. Nothing switches the side except the shopper, or the shopper's tap on "See the n regular prices".
3. **Results first, a message only when there are none.** A message is shown only for the latest words and filters,
   once their answer is in (`answered`: the answer's key equals the request's key). While a new answer is on its way,
   the last rows stay, dimmed, with "Updating…". The first load is asked at once. A change while typing waits 300 ms.
4. **On sale's empty states, in this order** (`onSaleEmptyState`):

   | Order | When | What the shopper sees |
   | --- | --- | --- |
   | 1 | A filter hides the savings | Clear filters |
   | 2 | No saving, but a regular price here | "No saving on “milk” this week · 14 products match at their regular price" and **See the 14 regular prices**, which opens All prices with the words |
   | 3 | No saving, found at other warehouses | **See where it is sold** |
   | 4 | Found nowhere | "Nothing found for …" |
   | 5 | No words | No saving at this warehouse right now |

   Until All prices has answered for the same words, the On sale side shows a spinner, never a message. The typo
   fallback's "closest" products are not matches, so they count as 0.
5. **One filter row on both sides:** Filters · In stock · Bought before (`PRICES_ROW_QUICK`). In stock appears at a
   warehouse only. "On sale" left All prices' row (the switch is it). "Ending this week" left On sale's row (the
   *Ending soon* order covers it). The server reads `/api/deals?quick=instock` as the warehouse's stock reading, any
   age.
6. **One Clear filters** (`clearedDealFilters`, `clearedWarehouseFilters`), used by the sheet's Reset, the banner and
   the empty card:
   - It resets the department, the price and range, the product filters, In stock, Bought before, the membership,
     Compare and the order.
   - It keeps the warehouse or area, the words and the side.
7. **One request builder per side** (`dealsRequest`, `warehousePricesRequest`), used by the screens and the
   app-start prefetch. A prefetched list therefore has exactly the cache key the screen asks for.
8. **No store pill on the tab.** When a second store has deals, the store choice goes into Filters.

## Speed

- **Server (#891):** every (warehouse, membership) that shoppers use is kept ready. That is each shopper's home, plus
  every warehouse opened on the Prices tab in the last 7 days: 56 keys on prod.
  - The lists are warmed after a deploy.
  - From 06:00 to 22:59 Toronto, every 30 minutes, each list older than 3 hours (or built on another Toronto day) is
    rebuilt. A younger list costs nothing.
  - `WH_FULL_MAX_ENTRIES` went from 24 to 80.
  - Cost: `Operations/Infrastructure_Cost_Rules.md`.
- **App (#892):**
  - All prices stays mounted, hidden behind On sale, so it is ready on switch. Its answer also gives On sale its
    "n regular prices".
  - Both opening lists are read 1.5 s after the tabs mount (`prefetchPricesOpening`).

## Old routes

The standalone Warehouse prices screen and the `DealsBrowse` stack card were removed. Their route names are kept as
redirects to Main › Deals (`src/navigation/pricesRedirect.js`, animation off):

| Old route | Opens |
| --- | --- |
| `WarehousePrices { warehouse, q }` | All prices, with that warehouse and those words |
| `DealsBrowse { storeId, warehouse, q }` | On sale, with that warehouse and those words |

These routes are still in use: the store space's tool, a push, and back from a product's price history
(`backTarget.PARENTS`).

## Not yet verified

- On a device: the memory of the hidden All prices list on low-end Android, and the redirect's one blank frame.
- Usage events: a search typed on the tab records a Deals event and a WarehousePrices event, as before.
