# Product search: one rule, every box, English and French (2026-12-05)

Maxim, 2026-12-05: *"run an audit on the search modules for products (deals, warehouse prices, product lookup in admin,
…) and check if the search needs any optimization? do the search cover all supported languages with the most accuracy
possible? do we need to optimize something (loading time, best match, …)"*. Typo tolerance: *"1 then 2 as a fallback"*
(the accuracy and speed fixes first, then a typo fallback behind a switch).

This page is the audit (what was measured), the rules every product search follows now, the map of their one
definition, and how to change them. It extends rule 6 of the price-history rules (`Price_History_Rules.md` §9).

## 1. The audit (production, read-only, 2026-12-05)

### Speed

| Measure | Value | How |
| --- | --- | --- |
| Products searched | 16,487 Costco (+ 9 of other stores) | `SELECT count(*) … GROUP BY store` |
| Name search, WHERE only | **582 ms**, a sequential scan of every product | `EXPLAIN ANALYZE` of `foldSql(6 names) LIKE '%kirkland%' AND … '%milk%'` |
| Folding once per row instead of 12 times | 572 ms: the `translate()` itself is the cost | same, over one concatenated fold |
| `LIKE` over already-folded text | **~18 ms** | same, the fold excluded |
| The search statement in production | ~1,000 calls, mean 580–1,250 ms, **max 10.9 s** | `extensions.pg_stat_statements` |
| Indexes a name search could use | none (btree on sku / barcode only) | migrations |
| `pg_trgm`, `unaccent` | available on Supabase, not installed | `list_extensions` |

The 10.9 s searches are the broad ones (thousands of matching products): two `LATERAL` reads of `price_points` per
matching product, on the shopper path for up to 12,000 rows (Warehouse prices builds its whole list per search).

The Warehouse prices list cache (24 entries for everyone) was keyed on the signed-in shopper and on the query lower-cased
only: every shopper's typing built private lists and pushed the warmed nationwide lists out.

### Accuracy, English and French (counts from the catalogue)

| Gap | Products affected | Example that found nothing |
| --- | --- | --- |
| English `-ies` plurals (only a final `s` was dropped) | 770 | "battery" → "(2) 4.0Ah Batteries"; "strawberry" → "Strawberries" |
| English `-es` | 255 | "tomatoes" → "Roma Tomato"; "boxes" → "Storage Box"; "glasses" → "Wine Glass" |
| English `-ves` | 114 | "knife" → "Steak Knives" |
| French `-x` / `-aux` plurals | 551 | "gâteaux" → "Gâteau au fromage"; "animal" → "pour animaux" |
| Curly apostrophes | 446 (2,496 straight) | "huile d'olive" → "l’huile d’olive" |
| French elision | 1,445 | "l'huile" was one word |
| French small words required | — | "beurre des arachides" → "beurre d'arachide" |
| Numbers | — | "72%" → "72 % de cacao"; "1.5 l" → "1,5 L" |
| No French name at all | 1,009 (6%) | filled by Admin · Product names (official-name tool) |

### Consistency (one rule, one function)

Deals searched 2 names and no barcode; Warehouse prices and the admin lookup 6 names and the barcode. Four searches did
not use the rule at all: admin Product names (whole-phrase `ILIKE`), the Barcode feeder (English `ILIKE` only), the
receipt-line candidates (own word split, no plurals), Receipts › Products on the phone (`.includes`), and the web desk's
tables and drop filters (their own accent strip). The rank's JS twin gave an exact barcode 0 (SQL 3), and the SQL
"every word at a word start" let the words split across the English and the French name.

### Bugs found on the way (fixed)

1. Web desk · Product names asked `filter=missing_fr`, which the API answers with a 400; it read `displayName` while
   the API sends `name`. Only "All" loaded, with blank name columns.
2. app.priceback.ca: a search cancelled while its answer downloaded was read as `{}` and stored as the list.
3. app.priceback.ca: ticking "On sale", or opening `/deals`, set the order to "Biggest saving", so a search lost its
   best-match order (Maxim 2026-12-04: the accurate results first, unless the shopper picked the order).
4. Phone: admin Product names fetched on every keystroke (its `load` changed with every letter, so the focus effect
   re-ran) and an older answer could overwrite a newer one; the Receipts search box did nothing in "By receipt";
   Deals and Receipts lists needed two taps with the keyboard up; a Deals search with no result said "No deals match
   these filters".

## 2. The rules

1. **Case, accents and apostrophes do not matter.** One folding table (`FOLD_FROM` / `FOLD_TO`, ligatures spelled out):
   "Crème" = "creme", "Œufs" = "oeufs", "d’olive" = "d'olive".
2. **Every word must match, in any order, in any of the product's names**: English and French display names, the full
   names with size, the register's short labels. Words never match across two names.
3. **A word is searched by its forms** (`variantsOf`, at most 4, none inside another):

   | The box | Also finds | Rule |
   | --- | --- | --- |
   | eggs | egg | a final `s` (not `ss`, words of 4+ letters) |
   | batteries | battery | `-ies` → `-y` |
   | boxes, dishes, glasses | box, dish, glass | `-ches` `-shes` `-sses` `-xes` → drop `es` |
   | tomatoes | tomato | `-oes` → drop `es` (6+ letters: never shoes → sho) |
   | knives, shelves, leaves | knife, shelf, leaf | `-ives` `-lves` `-rves` `-aves` → `-f` |
   | battery, cherry | batteries, cherries | consonant + `y` → `-i` |
   | knife, shelf, leaf | knives, shelves, leaves | `-fe` (5+ letters), `-lf`, `-af` → `-ve` |
   | gâteaux, jeux, choux | gâteau, jeu, chou | `-eaux` `-eux` `-oux` → drop `x` |
   | animaux, chevaux | animal, cheval | `-aux` (not `-eaux`) → `-al` |
   | animal, cheval | animaux, chevaux | `-al` → `-au` |

4. **French elision and small words.** `l'`, `d'`, `j'`, `s'`, `n'`, `c'`, `m'`, `t'`, `qu'` at the head of a word are
   dropped ("l'huile d'olive" reads "huile olive"); an English possessive `'s` too ("kellogg's" finds "Kelloggs").
   The small words `de du des la le les et au aux en pour avec un une the of and for with an` are dropped when the box
   holds another word ("de" alone is still searched). `a` stays ("vitamin a"); `sans` stays ("sans gluten").
5. **Numbers.** A decimal comma is a decimal point ("1,5 L" is one number, not two words) and each finds the other;
   a number with its unit also reads with a space: "2%" finds "2 %", "1.5l" finds "1,5 L", "60ct" finds "60 ct".
6. **Digits** are also an item number (exact, then by prefix; real SKUs only) or a whole barcode.
7. **The best match first** (rank 3 … 0): an exact item number or barcode; a display name (EN or FR) that starts with
   the words; every word (one of its forms) at a word start **in one display name**; the rest. Shopper lists then put
   the priced rows first, in stock first (`shared/productInfo.rankSearchRows`), on the default order only: a sort the
   shopper picked is theirs. On app.priceback.ca, an order the page set by itself (On sale, `/deals`) is not a pick.
8. **Searching as you type starts at 2 characters** (any number of digits). Enter searches anything.

## 3. One definition each

| Rule | JS (phone, web desk, server) | SQL |
| --- | --- | --- |
| Folding | `shared/productSearch.foldText` | `lib/productSearchSql.foldSql`; stored: `products.search_text` (0080) |
| Reading the box | `shared/productSearch.parseSearch` → `{ text, groups, tokens, digits }` | the same object, passed to the SQL builders |
| A word's forms | `shared/productSearch.variantsOf` | — (the alternatives are LIKE'd) |
| Matching | `shared/productSearch.matchesSearch` (`backend/lib/productFilters` re-exports it) | `lib/productSearchSql.matchSql` |
| Ranking | `shared/productInfo.matchRank` (+ `rankSearchRows`) | `lib/productSearchSql.rankSql` (+ `exactSql`) |

`products.search_text` is a stored generated column: the 6 names joined by a newline, folded with the same table, line 1
the English display name, line 2 the French one. Postgres recomputes it on every write of a name; no code keeps it.
It is not declared in `db/schema.js` on purpose (a bare `select()` of products never carries it); never run
`drizzle-kit push` against a database that has it.

Every search calls these:

| Surface | Where |
| --- | --- |
| Warehouse prices (app), app.priceback.ca, admin Price lookup | `adminPriceLookupRepo._searchByQuery` (`matchSql`, `rankSql`) |
| Deals (app) | `dealsRepo.applyDealsQuery` → `matchesSearch` over `search_text` and the barcode |
| Admin · Product names (app and web desk) | `pricesRepo.listProductsForAdmin` (`matchSql`, best match first) |
| Admin · Barcode feeder | `pricesRepo.listUnlinkedProducts` (French names and item numbers too now) |
| Web desk · receipt line candidates | `receiptLineCandidatesRepo.combined` |
| Receipts › Products, "By receipt" (app) | `ReceiptsScreen` → `matchesSearch` (printed text, both product names, item number) |
| Web desk tables, Price drops / Potential filters | `Priceback-Admin` `DataTable.tsx`, `lib/drops.ts` → `src/shared/productSearch.js` (synced) |

## 4. Speed and cost

- The name search reads the stored text: ~580 ms → ~20 ms of database time per search (re-measure after the deploy:
  `pg_stat_statements` mean of the new statement). Storage: +~3 MB. No new job, no extension.
- The shoppers' list search no longer counts every matching product's price points (`f.pointCounts = false`; the
  admin lookup still shows them).
- Warehouse prices' list cache: keyed on the words as the search reads them (`parseSearch(q).text`), and on the
  shopper only when no place is sent (the one case the list depends on who asks). Search lists have their own room,
  bounded by their rows together (`WH_SEARCH_MAX_ROWS` = 40,000), so typing never evicts the warmed browse lists.

## 5. Changing a rule

- **A word form, a small word, a number rule**: `shared/productSearch.js` only (the SQL reads the same alternatives),
  then `node backend/scripts/sync-shared.js` and, in `Priceback-Admin`, `npm run sync-shared`. Add the case to
  `__tests__/productSearch.test.js` (the corpus of real product names, EN and FR).
- **The folding table**: it changes what `search_text` must hold. Write a migration that drops and re-adds the column
  with `productSearchSql.SEARCH_TEXT_EXPRESSION`; `backend/tests/productSearchSql.test.js` fails until it exists.
- **The rank**: `matchRank` and `rankSql` together; the DB half of `productSearchSql.test.js` runs both on the same
  products and fails on any difference.
- A new search box calls `matchesSearch` (JS) or `matchSql` / `rankSql` (SQL). A screen never re-derives matching.

## 6. Typo tolerance, as a fallback (Maxim: "1 then 2 as a fallback", 2026-12-05)

Behind the switch **`SEARCH_TYPO_FALLBACK`** (shipped off; Maxim turned it on 2026-12-05 20:35 Toronto).

### 6.1 What Maxim's first test showed, and the fix (2026-12-05, evening)

*"I typed bead instead of bread, (juce, juixe, juive) instead of juice and nothing."* Two causes, measured on prod:

1. **Trigrams cannot fix a one-letter typo in a short word.** "juce" ~ "juice" scores 0.375, "juixe"/"juive" 0.33:
   under pg_trgm's 0.5, by the method, not the tuning. Lowering the bar would flood long words with noise.
2. **"bead" is a real word of the catalogue** (4 products: earrings, beaded rings), so the exact search found
   something and the fallback never ran.

The fix is a **spelling correction against the catalogue's own words**, asked before the trigrams
(`backend/lib/searchSpelling.js`):

| Rule | Value | Why / measured |
| --- | --- | --- |
| Vocabulary | every word (letters, 3+) of the store's `search_text` with how many products hold it (df); ~20k words at Costco; read once an hour per store, a stale copy answers while the new one loads | the catalogue's words, EN + FR, folded like the box |
| A word is corrected when | the catalogue does not hold it (not inside any of its words), 3+ letters, no digit | "walmart", item numbers, "2l" are never corrected |
| Distance | optimal string alignment (wrong, missing, extra letter, two swapped); a key next to the meant one costs 0.5 | "juixe"/"juive" → juice at 0.5; "apinaxh" → spinach (two slips, 1.0) |
| How far | 3 letters: one neighbouring-key slip; 4–7: 1; 8+: 2 | |
| A word being typed | its start, from 6 letters ("chocalat" → chocolat) | from 5, "uncle" read "unbleached" |
| Best first | distance − 0.45 × log10(1 + df) | grid over 2,500 typos (half on a neighbouring key) + 40 everyday misspellings: 0.5 / 0.45 picked the meant word first for 91.8% and 38/40 ("juce" → juice, not "jude"); no weight: 36/40 |
| Candidates | one-word box: those within 0.25 of the best (3 at most); several words: 6 each, the other words narrow them (AND) | "juce": juice, not puce; "burts beea" → Burt's Bees |
| "Also" (a rare real word) | a one-word box whose word ≤ 5 products hold, one edit from a word 50+ and 20× more hold, same first letter, not shorter: the exact rows first, then that word's, said *"Also showing results for "bread""* (`alsoFor`) | "bead" (4) → bread (120); never silk → milk, kate → date, bluey → blue, oeufs → boeuf |

The corrected words go through the one rule (`productSearchSql.matchSql`), so a correction finds what typing the word
would. Tiers (`productSearchSql.typoPlan`): 1. the corrected words; 2. the trigram closeness below; the first that finds
a product answers.

Measured on the dev catalogue (test rows out) with production's real searches: 28 of the 81 searches that found
nothing since 2026-12-03 are corrected (juce, juixe, juive, kream, pepai, xumin, gingerbreqd, spinah / apinaxh
florentine, pellicuke / pellilule plastique, apple ipai, kirklnd, burts beea, …). The rest are item numbers, stores or
brands Costco does not sell (walmart, lego), or words typed into another (*"frotête de moine"*). **None of the 150
searches that found something changes**, except a rare word's "also". A correction takes < 25 ms; the vocabulary
loads in ~1 s once an hour.

### 6.2 The trigram closeness (tier 2)

**What it does.** When the correction finds nothing, on the first page: the products whose
names hold every word, each word **as typed or close to a word of the names**, at most 20, best first, said as
*"No exact match for "…". The closest products:"* / *« Aucun résultat exact pour « … ». Les produits les plus
proches : »* (`search.closest`, app + app.priceback.ca).

**The one definition**: `backend/lib/productSearchSql.typoPlan` (tiers) and `closestSql(alias, parsed)` (+
`closestProductIds` for Deals, whose feed is matched in memory: it asks the database for the closest ids among the
feed's products, never a JS copy).

| Rule | Value | Why |
| --- | --- | --- |
| Closeness | `pg_trgm` strict word similarity, the `<<%` operator (≥ 0.5), served by the GIN trigram index `products_search_text_trgm` (migration 0081) | one word against one word of the names, not the whole string |
| Short words (4–5 letters) | also `strict_word_similarity ≥ 0.6` | at 0.5 "frome" offered 12 products holding "from", "miin" 28 holding "min" |
| Words under 4 letters, numbers, item numbers | only as typed, never corrected | "tea" would find "pea", "sea", "ten" |
| Order | the words' closeness, then the exact rank (`rankSql`), then the shortest name | |
| Limit | 20 (`CLOSEST_LIMIT`), no paging | a suggestion, not a list |

Real searches that found nothing and that it rescues (app_usage_events, 2026-12-03 → 05): "gingerbreqd",
"spinah florentine", "pellicuke plastique", "burts beea", "apple ipai".

**Where it runs.** Warehouse prices (app + app.priceback.ca, `GET /api/me/warehouse-prices` and the public twin),
Deals (`GET /api/deals`), the admin lookup (`GET /api/admin/prices/search`). Each answer says `closest: true`, or
`alsoFor: "<word>"` (not on Deals) (additive: an older build lists the rows like any answer, with no line above them). The usage log records such a
search as **0 results**, so the no-result count still measures what the exact search misses.

**The switch.** Admin web desk → Prices: *Typo fallback for shoppers: On/Off* (`GET/POST /api/admin/search/settings`,
live, no redeploy; turning it clears the cached warehouse price lists). While it is off, *Typo preview* tries it on the
desk only (`closest=1`, admin route only).

**Production.** 0081 (`pg_trgm` in schema `extensions`, the trigram index) applied by hand on prod 2026-12-05 with its
ledger row (`f87244d7bcda`), before the code.

Tests: `backend/tests/searchSpelling.test.js` (Maxim's typos, "bead" → also "bread", the production cases, what is
never corrected, the vocabulary cache), `productSearchSql.test.js` (the SQL, the thresholds, the switch off by
default, Deals' ids), `adminPriceLookupDb.test.js` (off → nothing, preview, on, exact never marked closest, "mlik"),
`warehousePricesRoute.test.js`, `__tests__/warehousePricesBrowse.test.js`.

## 7. Found elsewhere: a search the place does not have (Maxim, 2026-12-05)

> *"sometimes the search doesn't show up and I think the items are in other warehouses or business centers instead so I
> want the app and the website to find the product in other warehouses or warehouses types with a small hint"*

**Why it happened.** A search reads one place: the shopper's warehouse (its own storefront only,
`lib/storefrontScope`), a province or nationwide. A product the place does not sell (a Business Centre product, an item
not listed at that warehouse, a regional price) is not in the list, so the box said nothing. Measured on prod the same
evening: `frank and oak` 0 at warehouse 802 and 6 nationwide; `green pepper` 0 at 524 and 4 nationwide; `bab 0m` 0 at 516
and 1 nationwide. (Most other no-result searches were item numbers the catalogue does not hold at all: nothing to find.)

**The rule** (`server.js` `_foundElsewhere`, called by the warehouse-prices route):
1. Only when the client asks (`elsewhere=1`; the app from its next build, app.priceback.ca now). A build that does not
   ask reads its place exactly as before (backward compatibility: no silent rows from another place).
2. Only for words (never the browse list), never with "Only at …", and only when the place found nothing or only the
   typo fallback's closest products. An exact match elsewhere beats a guess here.
3. Read, with the words as typed (no typo fallback), nationwide: first the other warehouses of the place's storefront
   (skipped for a nationwide place), then the other storefront. The first that finds the words is the answer.
4. Said `foundElsewhere: "warehouses" | "business_centre" | "costco"` (additive). The screens print one line above the
   rows (EN + FR, `search.elsewhere.*`): *Not found here. Found at other Costco warehouses:* · *Not sold here. Found at
   Costco Business Centres only:* · *Not sold at Business Centres. Found at Costco warehouses only:*.
5. The place stays the one picked (`warehouse`, `place`). The prices are the nationwide official line. At a warehouse,
   each row carries **that warehouse's own** stock reading (out of stock, not sold here, or none: "Stock update not
   available") and, by the one rule (`shared/nearbyStock`), the nearby warehouses **of the row's storefront** that have
   it: the existing "In stock nearby" badge (`_withNearbyStock(…, { storefront })`).
6. Usage logging counts the search as 0 results at the place (what the no-result measure means).

Cost: one or two extra list reads, only for a search the place does not answer; the nationwide lists are cached like
any list (`_warehousePriceList`). Tests: `backend/tests/warehousePricesRoute.test.js` (found elsewhere),
`__tests__/warehousePricesBrowse.test.js`.

## 8. Online prices: a product with only a costco.ca price (Maxim, 2026-12-06)

> Proposal approved: *list them with their costco.ca price, labelled "Online price at costco.ca", never as the warehouse
> price, and without a stock chip.*

**Why.** The costco.ca discover pass (`Product-Catalog-Harvest.md`) took the catalogue from 16,505 to 21,650 Costco
products in one night, but a search still hid most of them: a warehouse list shows a shelf price (warehouse or Same-Day
`regular_price_kinds`), and a costco.ca price is `website`, national, never a shelf price (rule 3). A row with nothing
else is hidden (`shared/productInfo` rule 1). On 2026-12-06, 8,227 Costco products had only a costco.ca price and 2,707
no price at all; 10,716 had a shelf price. `flexsteel` found nothing although five Flexsteel products were in the
catalogue.

**The rule** (`backend/lib/onlinePrices.js`, called by the warehouse-prices route; switch `SEARCH_ONLINE_PRICES`, off):
1. Only when the client asks (`online=1`: the app from its next build, app.priceback.ca) **and** the switch is on. A
   build that does not ask reads its list exactly as before: it never receives a row whose `price` is null.
2. A search only (words in the box). The browse list is the place's own price list.
3. Only a row with nothing else to say (no shelf price, no saving, no stock reading): it gets `onlinePrice` (CAD) and
   `onlinePriceSeen` (when the harvest last read it) from `priceHistoryRepo.websitePrices`. `price` stays null. A row with
   a warehouse price never shows the online one.
4. Costco's storefront only: costcobusinesscentre.ca prints no price on its pages (the JSON-LD offer has the currency and
   no amount, 2026-12-06), and the storefronts are never mixed.
5. `shared/productInfo.hasShopperInfo` counts the online price as something to say (`hasOnlinePrice`); `hasPrice` does
   not, so these rows sort after every priced row (group d) and every price filter or price sort leaves them out or last.
6. Said on screen as **Online price at costco.ca** / **Prix en ligne sur costco.ca** (app `warehousePrices.onlinePrice`,
   web `price.online`), the figure in the secondary colour, with no stock chip (app) and no stock badge (web).
7. Switch: Admin desk (web) › Prices › *Online prices for shoppers* (`POST /api/admin/search/settings { onlinePrices }`).

Cost: one indexed read of `product_regular_prices` per search list built with the switch on (the list is cached).
Tests: `backend/tests/onlinePrices.test.js`, `backend/tests/warehousePricesRoute.test.js` (online prices),
`__tests__/productInfo.test.js`, `__tests__/warehousePricesBrowse.test.js`.

**Switched on in production 2026-12-12 03:52 UTC** (Maxim: "Turn it on now"). Before that, 15,236 Costco products had
only a costco.ca price, all hidden and counted in "n more products match, but we have no price or stock for them yet",
which is why that line never changed for the same search.

## 9. Receipt prices: a product only a shopper's receipt knows (Maxim, 2026-12-12)

> Approved: *show "Last paid at a Costco in <province>, <date>" when there is no official price, never as the shelf
> price, never used for drops.*

**Why.** Costco publishes no in-warehouse catalogue. Same-Day (Instacart) lists about 9,100 products per warehouse and
costco.ca sells online items; seasonal toys, apparel, bags and assortments sold only in the warehouse are on neither
(LOLE BAG 2925874, "LEGO CITY/FRIENDS" 2709700). Such a product exists only because a shopper scanned it, and was hidden
forever. On 2026-12-12: 2,969 Costco products had no official price; 470 had a receipt in the last 180 days, 558 only a
social post, 1,909 nothing at all.

**The rule** (`backend/lib/receiptPrices.js`, `priceHistoryRepo.receiptPrices`; switch `SEARCH_RECEIPT_PRICES`, on):
1. Only when the client asks (`paid=1`, the app from its next build) **and** the switch is on; a search only; never the
   public site (a shopper's receipt is the shopper's data, Maxim 2026-11-30).
2. Only a row with nothing else to say, after the online price (`shared/productInfo.hasShopperInfo`).
3. Only a receipt (`receipt_ocr`), its receipt not deleted, in the last 180 days; never a social post or an unverified
   tag. The place's province first, then anywhere in Canada; the newest; the shelf price the receipt printed
   (`regular_unit_price`), else what was paid.
4. `receiptPrice`, `receiptPriceSeen` (purchase day), `receiptPriceProvince`; `price` stays null, so the row sorts with
   group d and price filters leave it out. Display only: no sweep, drop, vote or Potential card reads it.
5. Said **Last paid at a Costco in Québec (shopper's receipt) · 2026-11-28** / **Dernier prix payé chez Costco (Québec,
   reçu d'un membre) · 2026-11-28** (`warehousePrices.receiptPriceIn`, `.receiptPrice` when the province is unknown).

Open (owner's call): the 558 products known only from a social post (deal sites) stay hidden.
Tests: `backend/tests/receiptPrices.test.js`, `receiptPricesDb.test.js`, `warehousePricesRoute.test.js` (receipt
prices), `__tests__/productInfo.test.js`, `__tests__/warehousePricesBrowse.test.js`.

## Tests

`__tests__/productSearch.test.js` (corpus, forms, elision, numbers, rank), `__tests__/priceHistoryShared.test.js`,
`__tests__/productInfo.test.js`, `__tests__/receiptsScreenProductLabels.test.js`, `__tests__/deals.test.js`,
`backend/tests/productSearchSql.test.js` (migration parity; SQL = JS on the database), `productFilters.test.js`,
`adminPriceLookupDb.test.js`, `adminCatalogRouteHygiene.test.js`, `adminReceiptsReviewDb.test.js`;
`Priceback-Admin/src/lib/drops.test.ts`; `Priceback-Prices/src/lib/api.test.ts`.
