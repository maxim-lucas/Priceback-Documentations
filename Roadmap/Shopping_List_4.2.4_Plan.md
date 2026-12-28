# Shopping list 4.2.4: quantities, selection, clear, in the cart, share

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Status:** merged 2026-12-27 (Priceback #992), server live. Not built: waits for Maxim.

**Goal:** a shopper manages the whole list by unit and in bulk, and uses it in the warehouse, even with no signal.

**Architecture:** quantity and "in the cart" are two columns on the existing line, saved to the account. The app shows
every change at once; quantity and ticks are kept on the phone until the server takes them. Three additive routes work on
several lines in one request, because one request a line would hit the 120-request limit on a 200-line list.

**Tech stack:** Postgres (migration 0100), Express, React Native 0.83.

**Spec:** the approved design below. Existing rules: `Technical/Shopping_List.md`.

## Approved design (Maxim, 2026-12-27: "yes approved, go ahead with 4.2.4 but dont build yet")

- **Quantity:** − / + on each product, from 1, and an estimated total before tax.
- **Select** one, several or all, then remove, mark as in the cart, or turn alerts on or off.
- **Clear list:** asks first, and says the alerts go too.
- **In the cart:** a tick on each product; ticked products move to the bottom.
- **Share** the list as text.
- **Easier to find:** "See my list" after adding, and a shortcut on Home.
- **"Voir les prix" losing "prix"** on Android: fixed in the shared button label.

**Approaches:** saved to the account (picked) or on the phone only (simpler, lost with the phone).

**Not in it:** the On sale search and the paywall after Scan (separate work). No store build, version bump or tag yet.

## Calls made while planning

| Call | Why |
| --- | --- |
| Quantity goes from 1 to 99; removing is its own button, so − stops at 1 | A tap too many must not delete a line |
| The total counts only what is sold by the pack and has a price at the warehouse; the rest is said as not counted | A per-kg price times a number of packs is wrong; an online price is not the warehouse's |
| A tick or a quantity that cannot be sent stays, and goes at the next read | Costco warehouses often have no signal |
| Share sends what is not in the cart yet, or everything when all of it is | It is what is left to buy |
| "Remove these" beside the ticked products | Clears what was bought and keeps the rest |
| The Home shortcut is a row, shown while something is left to buy | The Home header has no room for another button |

## Global constraints

- Additive only: 4.2.3 (build 81) keeps working on the same routes. Migration on production before the merge.
- Every label in `en` and `fr`. One rule, one function: a bell is refused by the same code, one line or many.

## Review focus

- No signal while ticking: the tick stays, and survives closing the app.
- Fast taps on +: the last number wins, none is dropped.
- A list saved on the phone by 4.2.3 (no quantity): reads as 1, not in the cart.
- Clear while another phone adds a product: the new one stays.
- Alerts turned on for many, some refused: the others are on, and the reason is said.

## Tasks

### Task 1: database and server

**Files:** `backend/db/migrations/0100_shopping_list_quantity.sql`, `meta/_journal.json`, `db/schema.js`,
`repos/shoppingListRepo.js`, `server.js`; tests `shoppingListDb`, `shoppingListRoutesDb`, `migrationJournalLedger`.

**Produces:**
- Columns `quantity integer NOT NULL DEFAULT 1` (1 to 99) and `in_cart boolean NOT NULL DEFAULT false`.
- Each line answers `quantity`, `inCart`; so does the data export.
- `PATCH /api/me/shopping-list { items: [{ productId, quantity?, inCart? }] }` → `{ ok, saved: [productId] }`
- `POST /api/me/shopping-list/remove { productIds }` → `{ ok, removed: [productId], restockAlerts }`
- `PUT /api/me/shopping-list/restock-alerts { productIds, on }` → `{ ok, items, refused: [{ productId, reason, limit }], restockAlerts }`

- [x] Failing tests, then the code, then `node --test` on the three files.

### Task 2: the list in the app

**Files:** `src/services/shoppingListService.js`, `src/utils/shoppingListTotal.js`; tests beside them.

**Produces:** `editShoppingList(ids, { quantity?, inCart? })`, `removeManyFromShoppingList(ids)`, `setRestockAlerts(ids, on)`,
`MAX_QUANTITY`, `lineTotal(item)`, `listTotals(items)` → `{ products, units, amount, uncounted }`.

- [x] Failing tests (the Review focus lines), then the code.

### Task 3: the screen

**Files:** `src/screens/ShoppingListScreen.js`, `src/components/spaces/QuantityStepper.js`, `src/utils/shoppingListText.js`, `i18n.js`.

- [x] Failing tests: stepper and total, tick and order, select one / several / all, each bulk action, clear, share, French.

### Task 4: finding the list, and the missing word

**Files:** `src/components/spaces/ListAddedBar.js`, `ListShortcut.js`, `labelChildren.js`; `DealsScreen`,
`WarehousePriceHistoryScreen`, `HomeScreen`, `StoreSpaceScreen` (the Costco page, which is Home for a shopper with one store).

- [x] Failing tests: the bar after an add, the Home row, the label's spare room on Android only.

### Task 5: finish

- [x] Mobile suite, `i18n:check`, typecheck, every backend file that uses the list.
- [x] Migration on dev then production with its ledger row. PR, `deploy:check`, merge, check `/health` and the routes.
- [x] `Technical/Shopping_List.md`, `Operations/Task_Log.md`, `Operations/Bugs_Common_Fixes.md`.
- [ ] **At build time:** see "Voir les prix" on an Android phone or emulator before submitting.
