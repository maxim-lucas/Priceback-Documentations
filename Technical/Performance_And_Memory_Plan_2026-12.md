# Performance and memory plan (2026-12-12)

**Asked (Maxim, 2026-12-12):** *"the main target is to get the best performance and less memory consumption anywhere in
the app (deals, warehouse prices, receipts, tracking, harvest, price sweep …) we have a small volume and we already see a
lot of problems that we need to fix before scaling more"*; *"find a better solution for the full price history
organizations (warehouse, province, nearby, compare, BC, harvest catalogue, savings …)"*; *"is it better to read the
stock for the list … or load everything and then the filters in the app exclude the in stock and out of stock"*.

Everything below was measured on production, read-only, on 2026-12-12 (`pg_stat_user_tables`, the tables themselves,
the code). Background: `Operations/Bugs_Common_Fixes.md` #409 (index bloat, Priceback #912) and #410 (this page's first fix).

## 1. What costs memory today

The database is 586 MB on a 1 GB instance. The heavy tables are not big because of what they hold, they are big because
the jobs **rewrite rows that did not change**:

| Table | Live rows | Size | Writes since the stats reset | What rewrites it |
|---|---:|---:|---|---|
| `warehouse_stock_reads` | 1.04 M | 183 MB | 16.5 M updates | every catalogue pass updates every product × warehouse (`read_at`), changed or not |
| `product_regular_price_history` | 719 K | 106 MB | 719 K inserts | the three leaks of #410 (≈ 1 row in 3 is noise) |
| `product_details` | 25 K | 87 MB | 419 K updates | the details pass rewrites each product's JSON every run |
| `product_regular_prices` | 251 K | 74 MB | 15.0 M inserts, 14.8 M deletes, 3.3 M updates | checkpoint insert-then-delete (fixed in #410); `last_seen_at` on every run |
| `saving_warehouses` | 194 K | 30 MB | 6.0 M updates | the hourly savings harvest touches every row (`last_seen_at`) |
| `savings` | 20 K | 26 MB | 1.3 M updates | same, `updated_at` / `last_run_id` |
| `catalog_items` | 37 K | 21 MB | 282 K updates | the catalogue re-stamps every item |

A rewrite leaves a dead row and a new index entry; autovacuum and `jobs/reindexBloated` clean up after it, but the
working set the 1 GB server must hold keeps growing with products × warehouses × runs, not with shoppers.

**The one rule that fixes most of it: a job writes a row only when its content changed.** Freshness ("updated today",
"last seen") moves to one small record per pass (which warehouse, which run, when it finished) instead of a timestamp
rewritten on a million rows.

## 2. Answer: stock in the list, server or phone?

**Keep it on the server, as it is.** The server already "loads everything once and filters": each list (place + words +
storefront + membership + the shopper's day) is built once with its stock and kept in memory
(`lib/warehousePriceListCache`); In stock / Out of stock / On sale / department / price are applied to that cached list
on each request, then one page is sent. Moving the filters to the phone would mean:

- sending the whole list (≈ 5,900 rows at Gatineau, a few MB of JSON) to every phone on every refresh, against one page
  today: more mobile data, more phone memory, a slower first screen on low-end Android;
- the storefront rule (what a Costco shows vs a Business Centre) still needs stock on the server, so the server would
  read it anyway.

What does need fixing is the **cost of a stock reading** (item P2) and **how often a list is rebuilt** (item P8): today a
list is rebuilt on a 30-minute clock even when no harvest wrote anything since.

## 3. Answer: how the price history should be organised

Keep the data in four layers, each with **one writer** and read through **one timeline function**:

| Layer | Table(s) | Holds | Writer (only one) |
|---|---|---|---|
| Official current price | `product_regular_prices` | the province's price, plus a warehouse row only where that warehouse differs | the catalogue (end of a whole-province read); savings / upload only where the catalogue has no answer (P6) |
| Official history | `product_regular_price_history` | a span only when a price really changed | `writeRegularPrices`, nothing else |
| Official savings | `savings`, `saving_warehouses` | each saving once, its warehouses only when it is warehouse-specific | the savings harvest |
| Community | `price_points` | receipts, tags, social posts, by evidence tier | the receipt / tag / post paths |
| Freshness | `catalog_runs`, `savings_source_runs`, new `warehouse_passes` (P2) | when a warehouse / source was last read whole | the job, once per pass |

Every screen asks the same function for a product at a place over a period: Warehouse prices and Deals (a warehouse),
province and nationwide (a province / all), Nearby (n warehouses), Compare (n products), Business Centre (the place's
storefront), the admin price lookup and the harvest views, a saving's history. Today `priceHistoryService`,
`adminNearbyPrices`, `adminPriceLookupRepo`, `dealsRepo` and the list builder each read the tables with their own SQL;
P9 folds them onto one function (CLAUDE.md, *one rule, one function*).

**Why not one big table of every price at every warehouse:** writing each warehouse explicitly would hold ≈ 1.5 M current
rows instead of 251 K (7 K products × ~110 warehouses × 2 kinds): six times the memory on a 1 GB server. The
"province + exceptions" layout is the right one; it went wrong only because several writers fought over the province row
and the writers rewrote unchanged rows. Those are the items below.

## 4. The menu (pick by id)

Impact is on the database's working set and write volume unless said otherwise. **Done** items are live after their PR.

| Id | What | Impact | Effort | Needs |
|---|---|---|---|---|
| **P1** | Regular prices: no insert-then-delete on checkpoints; no history for a run's own rows absorbed by the province; savings / upload never delete warehouse rows (#410) | ~1 M row writes and ~13 K noise history rows a day; a real price bug fixed | S | **Done**, Priceback PR (this page's date) |
| **P1b** | Prod cleanup of the history noise P1 stops (stitch split spans, drop spans equal to the province, drop "province seen early" rows), behind a full backup | ≈ 200 K of 719 K history rows; ~30 MB | S | backup taken (`backup.prh_full_20261212`); waiting for Maxim's confirmation of the delete in Supabase |
| **P2** | Stock: write a reading only when `available` / `listed` changes; one `warehouse_passes` row per completed warehouse pass carries the time; the age shown = the newer of the two. `fillfactor 80` on the table | ~2 M updates a day → the few % that change; 183 MB table stops growing | M | approval (the label rule `shared/stockDay` is unchanged) |
| **P3** | Savings: the hourly harvest updates a saving / its warehouses only when something changed; "still listed" from the run that read it | 6 M + 1.3 M updates → changes only | M | approval |
| **P4** | `product_details`: write only when the content's hash changes | 419 K updates → changes only; 87 MB table | S | approval |
| **P5** | `product_regular_prices.last_seen_at`: refreshed at most once per 20 h (`ON CONFLICT … DO UPDATE … WHERE`), so an unchanged price writes nothing | ~3 M updates | S | approval (its only reader, `regularsForSavings`, uses a 35-day threshold) |
| **P6** | **One owner of a province's Same-Day price**: the catalogue where it read the province; the savings harvest and the admin upload fill gaps only (the rule Bug 6 already applies to in-store regulars) | stops the province price flipping hourly between two sources, each flip rewriting warehouse rows and history; prices shown stop changing between runs | S | **business rule: Maxim** |
| **P7** | Province price stability: when warehouses split (e.g. half at $4.39, half at $4.53), keep the current province price unless the other wins by a clear margin | fewer province changes → fewer warehouse rewrites; each warehouse's own price is unchanged | S | **business rule: Maxim** |
| **P8** | Lists rebuilt when their data changed (a generation counter bumped by the catalogue, savings and stock writers), not on a 30-minute clock | most of the day zero rebuilds; API CPU, memory and database egress down | M | approval |
| **P9** | One price-timeline function for every place and screen (section 3) | fewer queries per screen, one rule; easier to cache | L | approval, after P1–P6 |
| **P10** | Database 1 GB → 2 GB (~US$15/month) | headroom | — | Maxim (money); re-measure after P1–P5 first |

Recommended order: **P1b, P6, P5, P4, P2, P3, P8, P7, P9.** P5 and P4 are small and safe; P2 and P3 are the biggest
memory wins; P6 must come before P7 (one owner first, then its stability rule).

## 5. Measurement to repeat after each item

```sql
-- write volume per table (compare RATES over a known window, never totals alone)
select relname, n_live_tup, n_tup_ins, n_tup_upd, n_tup_del, pg_size_pretty(pg_total_relation_size(relid))
  from pg_stat_user_tables where schemaname = 'priceback' order by pg_total_relation_size(relid) desc limit 12;
-- noise in the price history: warehouse spans under a day, last 2 days
select count(*) from priceback.product_regular_price_history
 where warehouse_id is not null and held_to > now() - interval '2 days' and held_to - held_from < interval '1 day';
```

Baseline 2026-12-12: 17,170 short warehouse spans in 2 days (13,081 of them "province seen early").
