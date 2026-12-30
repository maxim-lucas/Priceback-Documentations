# The shopping list and its "Back in stock" alert

**Asked (Maxim, 2026-12-22):** *"finalize the add to shopping list button on the warehouse prices and deals pages, to be
visible, use a representative icon (as a cart or wishlist or something understandable easily)"*, *"with another option
to renotify the user when restocked if possible"*, and, about the admin push of the same day, *"it should always mention
the warehouse name not number, also i didnt activate this notification, it should work in a separate type of
notifications for users"*. Priceback #983, migration 0099.

**Then (Maxim, 2026-12-27):** *"all items should be managed by unit we want to manage all the products in the shopping
list using a select (item, multiple or all), clearing the full shopping list, adding quantity if needed or any possible
feature that can help the shopper in the app"*. Migration 0100, app 4.2.4. Plan: `Roadmap/Shopping_List_4.2.4_Plan.md`.

## What the shopper sees

- **A cart on every Costco row** of Prices, On sale and All prices, and on the product page ("Add to my shopping list").
  A tap adds the product at the warehouse on screen; the cart turns green with a check. A second tap takes it off.
- **A cart with a count** at the top of Prices opens **My shopping list**: photo, name, price, stock, with the warehouse
  the product was added at, a bell ("Back in stock alert") and Remove. The last list is kept on the phone, to be read in
  a warehouse with no signal.
- **The bell is off until it is tapped.** Then: one push each time the product is back in stock at that warehouse,
  "An item on your shopping list is back in stock at Costco Gatineau." The product is not named (a push shows on a locked
  phone). A tap opens the product; a push that speaks of several opens the list.
- A bell that would not be heard says so: "Back in stock" or all notifications off in the app, or the phone's permission
  off.

### From 4.2.4

- **How many**: − and + on each line, 1 to 99. − stops at one; taking a product off is always the Remove button.
- **What it adds up to**: products, units and an estimated total before tax, at the prices the rows show. What is not in
  it is said: a product with no price at its warehouse, or sold by weight.
- **In my cart**: a tick on each line. Ticked products go to the bottom, under "In my cart (n)" with "Remove these".
- **Select**: one, several or all; then in the cart or not, alerts on or off, or remove.
- **Clear list**: removes what is on the screen. A product added on another phone meanwhile stays.
- Every bulk removal asks first, and says the alerts go too when one is on.
- **Share**: the list as text (what is not in the cart yet, or everything once it all is).
- **Finding it**: "Added to your shopping list · See my list" for 5 seconds after a cart is tapped; a row on Home (under
  the stores and receipts) and on the Costco page while something is left to buy.

## Decided

| Decision | By |
| --- | --- |
| Alerts are **free and unlimited for everyone for now**; a limit can be turned on later from the server, no new build | Maxim, 2026-12-22 |
| The bell is **off by default** | Maxim, 2026-12-22 |
| A notification always names the warehouse's place, never its number (`Technical/Warehouse_Names.md` rule 7) | Maxim, 2026-12-22 |
| The admins' "back in stock" push has its own switch, off until turned on; the shoppers' is another type with its own switch | Maxim, 2026-12-22 |
| Sent 09:00 to 21:00 the shopper's time, checked every hour | The hours every push keeps |
| "Not listed" counts as out of stock; "no answer" changes nothing; a reading older than 48 hours is never told | Built so, 2026-12-22 |
| In stock when the bell is tapped: nothing is sent until it runs out and comes back. Never read yet: its first in-stock reading is told | Built so, 2026-12-22 |
| The bell stays on after a push. Several restocks in one hour are one push | Built so, 2026-12-22 |
| A bell at a warehouse whose stock is not read (no reading in 7 days; today only #156 Edmonton) is refused, and the app says why | Built so, 2026-12-22 |
| "Reset all data" and a deletion request erase the list at once | Built so, 2026-12-22 |
| Costco products only (Costco is apart: price and stock are by warehouse). At most 200 products | Built so, 2026-12-22 |
| Quantity, total, Select, Clear, the cart ticks, Share, "See my list" and the Home row | Maxim, 2026-12-27 |
| 1 to 99 of a product; the total counts what is in the cart too (it is what the till will ask) | Built so, 2026-12-27 |
| A number or a tick made with no signal is kept and sent later; it never goes back | Built so, 2026-12-27 |
| The Home row sits under the stores and receipts, which keep the first screen (Maxim's 2026-11-28 rule) | Built so, 2026-12-27 |

## Where each rule lives

| Rule | Defined in |
| --- | --- |
| The list, the bell, what is due | `backend/repos/shoppingListRepo.js` |
| What a restock is, when it is told | `backend/jobs/restockAlerts.js` (cron `12 * * * *`, API service) |
| In stock / out of stock | `services/priceCheck.stockOf`; the repo's SQL twins are pinned to it by `tests/shoppingListDb.test.js` |
| A line's price and stock | the functions All prices uses (`server.js _shoppingListRows`), never a second pricing |
| The place in a push | `backend/lib/officialWarehouses.js` (`warehousePlace`, `namingPlaces`) |
| Switches | `shared/notificationCategories.js`: `notifRestockAlerts` (type `restock_alert`), `notifAdminRestock` (type `price_drop_restock`) |
| What a line and the list add up to | `src/utils/shoppingListTotal.js`, read by the rows, the summary and the shared text |
| Why a bell is refused, one or several | `server.js _restockAlertsAllowed`, one rule for both routes |
| What the server does not have yet | `shoppingListService` `_edits`: laid over whatever is read, saved on the phone, sent in one request at the next change or read |
| The list on the phone | `src/services/shoppingListService.js`, one list in memory for every screen |
| Who uses it (the desk's App usage tab) | one usage event for each product added, `lib/usageEvents.recordListAdd` (0101): `Technical/App_Usage_Tracking.md` |
| Buttons and screen | `src/components/spaces/AddToListButton.js`, `ShoppingListCart.js`, `RestockBell.js`, `QuantityStepper.js`, `ListAddedBar.js`, `ListShortcut.js`, `src/screens/ShoppingListScreen.js` |

**No new request to Costco.** The job reads `warehouse_stock_reads`, which the harvests already write about once a day
per product and warehouse. That table keeps the newest reading only, so "it was out" is kept on the line
(`restock_armed`). A crash can lose a push, never double it: the restock is taken before the send, and given back when
the send fails.

## API (new paths, no installed build calls them)

| Route | Answer |
| --- | --- |
| `GET /api/me/shopping-list?tz=` | `{ items: [line + product + price + stock], restockAlerts: { enabled, limit, used } }` |
| `GET /api/me/shopping-list/ids` | the same lines without prices: the cart buttons and the count |
| `POST /api/me/shopping-list { productId, warehouse? }` | 201 new, 200 already there; 404 no such product; 409 `shopping_list_full` |
| `DELETE /api/me/shopping-list/:productId` | `{ removed }` |
| `PUT /api/me/shopping-list/:productId/restock-alert { on }` | 409 `restock_alerts_off`, `warehouse_needed`, `no_stock_updates`, `restock_alert_limit` |
| `PATCH /api/me/shopping-list { items: [{ productId, quantity?, inCart? }] }` | `{ saved: [ids] }`; an id not in it is no longer on the list |
| `POST /api/me/shopping-list/remove { productIds }` | `{ removed: [ids], restockAlerts }` |
| `PUT /api/me/shopping-list/restock-alerts { productIds, on }` | `{ items, refused: [{ productId, reason, limit }], restockAlerts }`: the others are changed |

The last three, and `quantity` and `inCart` on every line, are 4.2.4's. 4.2.3 calls none of them and ignores both fields.

## Changing it without a build

`app_config` (Admin, configuration), read at the next run:

- `RESTOCK_ALERTS_ENABLED` = false: no push on the next run, and the app hides the bells.
- `RESTOCK_ALERT_FREE_LIMIT` = 3: a free account keeps 3 alerts at most; the app says so and offers the plans. 0 = no
  limit. A subscriber never has one. Alerts already on stay on.

## Data

One row per (account, product): `priceback.shopping_list_items`, RLS on, deleted with the account, in the data export
(`shoppingList`). A product merge moves the line to the real product. App Store label and manifest: covered by "Other
User Content". Play Data safety and the privacy policy: see `Publishing-Compliance/Play_Data_Safety_Answers.md`.

## Known limits

- On iPhone, VoiceOver cannot reach the cart inside an On sale / All prices row, because the row itself is one button
  (the "Available in nearby stores" tag has the same limit). The product page's button is reachable.
- The catalogue worker deploys apart. Until its next deploy, a misread product it merges or sweeps takes its list line
  with it instead of moving it.
