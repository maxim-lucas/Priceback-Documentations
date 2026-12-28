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
| **P1b** | Prod cleanup of the history noise P1 stops (stitch split spans, drop spans equal to the province, drop "province seen early" rows), behind a full backup | ≈ 200 K of 719 K history rows; ~30 MB | S | **Done 2026-12-12** (Maxim: "cleanup history"): 718,899 → 517,619 history rows. 83,745 split spans stitched (122,648 stitch rows deleted, 33,542 live rows back-dated), 12,297 spans equal to the province and 66,335 "province seen early" rows deleted. Checked after: 0 warehouse overlaps, 0 history after a live `price_since`, 0 negative spans, every row still in the backup; 423 same-price neighbours left differ in eco fee (real). Backups `backup.prh_full_20261212` and `backup.prp_price_since_20261212`, drop after 2026-12-26 |
| **P2a** | `fillfactor 80` on `warehouse_stock_reads` (38 % HOT) and `saving_warehouses` (15 % HOT), autovacuum 2 % on `saving_warehouses` | the stock pass's ~1 M updates become mostly HOT: no index writes, pages pruned in place, less index bloat | S | **Done**, migration 0089 (#916), applied on prod and dev 2026-12-12 |
| **P2b** | Stock: write a reading only when `available` / `listed` changes; one `warehouse_passes` row per completed warehouse pass carries the time; the age shown = the newer of the two | write volume (not memory: the rows are still read to compare) | M | **Deferred** (2026-12-12): every reader of `read_at` changes (the six `warehouseStockRepo` readers, the stock-age label rule Maxim ranks first); revisit if WAL or disk grows after P2a |
| **P3** | Savings: the hourly harvest updates a saving / its warehouses only when something changed; "still listed" from the run that read it | 6 M + 1.3 M updates → changes only | M | **Re-measured 2026-12-16, parked with P2b.** Since P2a (12-12) `saving_warehouses` took ~315 K updates in 4 days (~79 K a day, not the totals' impression), ~69 % of them HOT (was 15 %): no index write, pruned in place. Its only reader of `last_seen_at` is `savingsRepo.recordHarvestStock` ("listed this run" = in stock), so the link write could be throttled if the run passed its listed pairs in memory. The bigger half, the `savings` rewrite, is `flags.stock.at`: the clock behind "updated today" (Deals reads it, `mirrorSavingReads` copies it). Cutting it needs the per-pass freshness record of P2b. Worth doing together with P2b, not alone |
| **P4** | `product_details`: write only when the content changed | 419 K updates → changes only; 87 MB table | S | **Done 2026-12-16**, Priceback #936. Measured first (7 days of `catalog_runs`): the Same-Day *listings* part, rebuilt from stored listings before each of the 4 daily details passes, rewrote all ~11,050 rows each time, unchanged but for its `at`: ~44 K of ~51 K daily writes. That part (`CHANGE_ONLY`) is now written only when it changed. The paged parts (`sameday_core`, `costco_ca`) still write: their `at` is when the page was read, and the passes read the oldest first |
| **P5** | `product_regular_prices.last_seen_at`: refreshed at most once per 20 h (`ON CONFLICT … DO UPDATE … WHERE`), so an unchanged price writes nothing | ~3 M updates | S | **Done** (#913). Readers count days: shown only past 14 days, freshness windows 35 days |
| **P6** | **One owner of a province's Same-Day price**: the catalogue where it read the province; the savings harvest and the admin upload fill gaps only (the rule Bug 6 already applies to in-store regulars) | stops the province price flipping hourly between two sources, each flip rewriting warehouse rows and history; prices shown stop changing between runs | S | **Done** (#913, Maxim approved 2026-12-12): `yieldToCatalogue` |
| **P7** | Province price stability: when warehouses split (e.g. half at $4.39, half at $4.53), keep the current province price unless the other wins by a clear margin | fewer province changes → fewer warehouse rewrites; each warehouse's own price is unchanged | S | **Done** (#913, Maxim approved): the stored price stays while within 1.25× of the most common |
| **P6b** | **The warehouse's price is always the real one** (Maxim, 2026-12-12): a warehouse row ends only when that warehouse was READ at the province's price; one not read (out of stock that night, a stopped run) keeps its last real price; a run reading a few warehouses per province (the weekly `full` run reads 2) never decides a province's price the nightly fill set | accuracy; fewer delete-and-recreate cycles | S | **Done** (#913) |
| **P8** | Lists rebuilt when their data changed (a generation counter bumped by the catalogue, savings and stock writers), not on a 30-minute clock | most of the day zero rebuilds; API CPU, memory and database egress down | M | **Re-assessed 2026-12-16, parked behind P2b.** Since the 12-11 audit the ready lists rebuild every 3 h (`readyRefreshMs`), and the writers a list reads run most hours from 23:00 to 14:00 (night fill, morning and midday reads, savings runs). A table-wide write counter would mostly save a few warm-ups between 14:00 and 23:00; most of the gain needs per-warehouse change tracking, which the write-on-change of P2b would provide. A cheap, complete-by-construction counter if it is wanted alone: the sum of `pg_stat_user_tables` write counts over the tables a build reads, read at most once a minute, with the 3 h ceiling kept for `now()`-relative SQL |
| **P9** | One price-timeline function for every place and screen (section 3) | fewer queries per screen, one rule; easier to cache | L | approval, after P1–P6 |
| **P10** | Database 1 GB → 2 GB (~US$15/month) | headroom | — | Maxim (money); re-measure after P1–P5 first |

Recommended order (updated 2026-12-16): ~~P1b~~, ~~P2a~~, ~~S1~~, ~~D1~~, ~~P4~~ done. P3 and P8 re-measured: most of
what is left of both is P2b's work (a write only on change, freshness from one record per pass), so the next step is
**P2b with P3 and P8 together** (one design, the stock-age rule kept), then **P9**. Both need Maxim's go-ahead (they
touch every stock and price reader). P5 and P4 are small and safe; P2 and P3 are the biggest
memory wins; P6 must come before P7 (one owner first, then its stability rule).

## 4b. Stock several times a day, and the missing products (Maxim, 2026-12-12)

*"the stock updated daily and if we can few times a day to be the most accurate (this is one of the main functions users
love) … a lot of products are still missing and i want also the harvest to have always all warehouse products in all
categories with stock and prices"*.

**Stock before 2026-12-12:** every province nightly (23:00 → 07:00 Toronto), Ontario and Québec again in the morning
(`CATALOG_DAY_*`). **Since #916: every warehouse three times a day** (night, 06:00, ~11:00). Median warehouse reading 8.3 h old; one warehouse 24 days old (it lists 11 products: to check).
Each pass rewrites ~1 M rows, and only 37.8 % of those updates are HOT (no index write): the table's pages are full.

| Id | What | Needs |
|---|---|---|
| **P2a** | `fillfactor 80` on `warehouse_stock_reads` and `saving_warehouses` | **Done** (#916, migration 0089). Correction: `catalog_items` (8 % HOT) and `price_points` (2.5 %) would **not** gain: their updates change an indexed column (`last_seen_at`, `observed_at`), and an update that changes an indexed column is never HOT, whatever the free space |
| **P2b** | write a stock reading only when it changed | **Deferred** (see the menu) |
| **S1** | the day run re-reads **every** province and the Business Centre once their read is 5 h old (`CATALOG_DAY_REFRESH_ALL`), until 14:00 (`CATALOG_DAY_UNTIL_HOUR`), on 6 sessions: a morning and a midday read on top of the night's | **Done** (#916, 2026-12-12); prod rows set to 14 and 6. ~+62k Same-Day requests a day; watch for a wall |

**Why the day run was slow (measured 2026-12-12):** the morning read ON + QC at ~67 requests/min (the night: ~214) because
it used 3 sessions and its lanes wait while a savings harvest runs (`savingsGate`). The savings harvest's hourly probe
(`harvestSavings.decideWatched`, warehouses 1261 and 163) starts a full 107-warehouse run (~40 min) for any key it has not
seen, including a known saving newly listed at a probe warehouse and a restock flicker: 17 of the last 40 full runs found
no new saving (~630 minutes over 10 days), each one holding the day run. Changing what wakes the full run is a business
rule: Maxim's call.

**Products:** Same-Day's product sitemap lists 9,112 Costco products; the weekly run resolves 8,820 (251 unresolved, 41
without an item number) and the nightly fill reads those at every warehouse: a warehouse lists a median 6,458 of them
(2,800 in stock). 10,788 products have a warehouse price somewhere, of 26,376 Costco products known (the rest come from
costco.ca, receipts, the flyer). So a product missing at a warehouse is one of:

1. **not on Same-Day at all** (warehouse-only: no delivery listing), so no Same-Day harvest can see it;
2. **on Same-Day, but sold only at warehouses the weekly run never searched.** It searched 25 of 107: ~350 products
   (fixed by #914, below);
3. new on Same-Day since the weekly sitemap read (up to 7 days late);
4. Same-Day does not sell it at that warehouse (its own per-warehouse assortment; our reading matches Same-Day's).

(Correction: the "149 skipped by cap" of run 204 are category reads, not products: every sitemap product is searched
regardless.)

**Maxim's examples, traced 2026-12-12** (Same-Day sitemap of the day, 9,171 products; the database; live probes):

| Example | What it is | Case |
|---|---|---|
| Cranberry walnut brie bake | not in the Same-Day sitemap (Same-Day has "Baked Brie and Fig", 2108268, which we price), not on costco.ca, no receipt | 1 |
| Lolë 9944333 | not in the database at all; Same-Day sells only 2 Lolë items (a backpack, joggers), both priced | 1 |
| 1847431 Earls Alfredo Sauce | priced, listed at 52 warehouses. Same-Day does not sell it at any Québec warehouse (0/25) nor at 33 of 45 in Ontario. Probed live at 7 warehouses: our reading matched every one | 4 |
| 2059363 "CANADIENS" | known from one receipt only (2026-12-09); Same-Day sells one Canadiens item, a throw blanket (2101016, priced) | 1 |
| Kids' clothes | Same-Day lists ~120 kids' items in all. We have 205 kids' clothing products: 54 from Same-Day (priced, stock), 149 from costco.ca (online price), 2 from receipts | mostly 1 |
| Lego | Same-Day lists 10 Lego sets. We have 45: 13 from Same-Day, 20 from costco.ca, 12 from receipts / the flyer | mostly 1 |
| Kids' snow clothes (2026-12-12) | Same-Day lists 16 Sunice snowsuits (boys 1809000–1809007, girls 7025450–7025457) and kids' gloves and mittens (Roots 2021197, Hudsen 2030290 / 1931897, Heatfit 2012768, Karbon 1818416–1818420, PUMA fleece pant 8452000): every one priced, with a stock reading of the day at each warehouse that lists it (snowsuits listed at 94 warehouses; boys' in stock at 23, girls' at 60). 12 more (Bearpaw, Dakine, Eddie Bauer, Gusti, Lolë, Miles, Puma, Spyder, Sunice) are costco.ca only: an online price, no warehouse stock | covered; the rest 1 |

**Case 2, measured:** 38 of an 833-product sample of the sitemap were unknown to the catalogue (4.6 %, ~420 products).
Read at all 107 warehouses, 36 of the 38 are sold somewhere (32 with an item number: regional dairies and cheeses, a
Gatineau chocolate milk, an Ottawa Senators blanket, produce, Business-type supplies). Fixed by **#914**: the weekly
run searches every warehouse until nothing is missing (+650–750 requests a week).

| Id | What | Status |
|---|---|---|
| **D0** | search every warehouse for a Same-Day product (was 25) | **#914** |
| **D1** | read the sitemap **daily** and look up only the new products, so a new Same-Day product is priced the next night, not up to 7 days later | **Done 2026-12-16**, Priceback #937: night shards `sameday_costco_discover` / `sameday_business_centre_discover` (`harvestCatalog.runSamedayDiscoverPass`, adapter mode `discover`). They skip what is on file and what the last sitemap listed (`kv_state` `catalog:sameday_sitemap:<weekly code>`, kept after a complete pass only), write found products as the weekly source's reading, no prices (the next fill, 06:00 at the latest). A quiet night = the sitemap only (2–3 requests); the first night searches the ~300 unresolved once (~860 requests). First night (2026-12-16 09:16 UTC, both `success`): Same-Day searched 106, **found 39** new products, 447 requests, 6 min 40 s; Business Centre searched 41, **found 21**, 111 requests, 1 min 48 s; both sitemaps remembered, so the next nights search only what is new |
| **D2** | items Same-Day never lists (case 1): there is no official per-warehouse source. What reaches them: receipts and shelf-tag scans (real warehouse prices, already ingested), the flyer, costco.ca (an online price, said as such by the price-history rule). Lever: ask for a tag scan where a product is missing ("Not listed here? Scan the tag") | Maxim: product decision |
| **D3** | stock for case-1 items: no source exists (Same-Day is the only per-warehouse stock reading) | none |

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

## 6. Speed: the 2026-12-18 audit (sweep, screens, database)

**Asked (Maxim, 2026-12-18):** *"optimize the service performance and speed performance specialy for the major features
and most importantly for the user experience in every single screen. this morning an alert arrived to the mailbox for
sweep jobs very slow. i want a full audit on how to fix the performance overal even if it means we should scale the
service somehow but try to find the lowest costs first"*; *"the price sweep was configured every 5 hours and the status
in the app was last run more than 6 or 7 hours ago"*.

Measured on production, read-only (`job_runs`, `pg_stat_statements` deltas between two snapshots, never a reset;
Railway HTTP logs per route; `railway metrics`).

**Findings.**

- **The database is the bottleneck; the API is idle** (0.01 of 8 vCPU, 0.7 of 8 GB). More Railway capacity buys nothing.
  The pool (10) still runs dry several times a day (`[db-pool] waiting`, up to 45 right after a deploy).
- **Query shapes, not data volume** (875 receipts, 9.8 K lines, 62 K price points, 740 MB). The sweep went from 1.1 s
  (11-10) to 13–35 s; the priority check from 0.9 s to ~7 s; adminAlerts (every 5 min) from 0.4 s to ~2.4 s. All three
  run the same `findNotifiable`-shaped query (0.8–2.3 s a call, ~10 plan variants from variable `IN (…)` lists).
- **What shoppers feel:** Warehouse prices p95 4.2 s (max 11 s), public prices p95 7.5 s, when the server builds a list
  (another warehouse, a filter, after a deploy). Other screens are fine (bootstrap p50 0.28 s, deals 0.08 s).
- **"Every 5 hours, but the last run was 6–7 h ago" was real:** the countdown restarted at every deploy (12-15: run
  07:04, deploy ~10:07, next run 15:08 = 8 h), a run due during the night catalogue harvest waited for it (21:58 →
  03:50), and the screens showed only the last run.

**The menu (Q = speed).** Each query change ships with EXPLAIN (ANALYZE, BUFFERS) before and after and a golden
same-rows test on the dev database; a new index is applied on prod first (`CREATE INDEX CONCURRENTLY` + ledger row).

| Id | What | Status |
|---|---|---|
| **Q0a** | The sweep and the priority check count from the start of their last run (read from `job_runs` after a restart): a deploy never moves the next run, Run now restarts the count, a run held by the night harvest waits and starts once it ends (the hold is kept, Maxim 2026-12-18) | shipped (#950), verified on prod 2026-12-18: the 22:22 deploy kept `next run 22:58` (last run 17:58) |
| **Q0b** | `nextRunAt` / `heldBy` / `heldSince` on `GET /api/admin/price-jobs` and `/price-sweep-settings` (additive); "Next sweep: … Toronto" on Admin · Sweep settings and Price checks (next store build) and on admin.priceback.ca (at once), one wording: `shared/sweepScheduleText` | PR #950 (Phase 0) |
| **Q0c** | The sweep and the priority check time each step (`stepsMs`; log line `[Sweep] took … s: find …`); the slow-job email names the slowest steps (`lib/jobBudget.stepTimer`, `STEP_WORDS`) | PR #950 (Phase 0) |
| **Q1** | The cause of the slow-sweep emails was one plan, not the query's size. In `findNotifiable`, `findSavingDrops` and `listPotential`, `JOIN products p ON p.id = x JOIN stores st ON st.id = p.store_id` was planned as a **Merge Join on `store_id`**. Every Costco product shares one store id, so each candidate row walked all ~16 K Costco products: 28.3 M product rows for 1,731 candidates in `findNotifiable`, 7.36 M in the savings drops. `listPotential` also merge-joined its lines through `receipt_items_receipt_idx`. Fix: each of those rows is read by one primary-key probe, `JOIN LATERAL (SELECT x.* … WHERE x.id = key OFFSET 0)`. One helper, `priceDropRepo.productAndStoreByPk`, serves all three queries; the line and receipt probes sit inline in `listPotential`. Prod, EXPLAIN (ANALYZE, BUFFERS), then each full result's row count and md5, old SQL against new: `findNotifiable` 9,589 ms / 1.57 M buffers → **500 ms** / 288 K; `findSavingDrops` 8,387 ms / 7.94 M → **831 ms** / 577 K; `listPotential` 3,220 ms / 973 K → **389 ms** / 173 K. Identical rows and md5 in all three. No index, no migration, no rule touched. The planned rewrites (`= ANY` arrays, grouped EXISTS) stay optional, only if the sweep is still over target | shipped (#953) |
| **Q2** | Shopper list search (`_searchCatalogue`, the largest DB consumer: 9.3 K calls, 1.5–2.0 s mean, ~4.4 h of DB time). Prod EXPLAIN of the real statement, 3.18 s: price-points branch ~930 ms (every point walked by product, the evidence-tier CASE on each), storefront `EXISTS` probes ~0.8 s, the image subquery ~1.05 s cold / 64 ms warm (cache misses, not CPU), regular-prices seq scan ~0.33 s. **Part 1 shipped**: `price_points` place indexes (0096, 256 + 208 kB), branch 930 ms → 27 ms, no query change. **Part 2 built (#960)**: the storefront rule looks up its channel id and the place's warehouse ids once per query (InitPlans) instead of joining them inside each per-product probe. Prod, warehouse 541: 258.6 K → 201.0 K buffers (−22 %), the probes 178 K → 120.6 K (−32 %), same plan shape, same products (md5, 5 variants, one snapshot). Tried and dropped: the price-list flags from one scan of `product_regular_prices` (the planner then hashed the province stock probes, 162 K buffers). Regular prices stay unindexed, because a covering index needs `price_since`, which changes on ~20 % of harvest updates (86 % HOT → ~66 %). **The image subquery, measured 2026-12-20 and left as is:** for 8,000 products the per-row form took 195 ms (39 K buffers, all but 168 cached). One `DISTINCT ON` pass hash-joined after the list also took 195 ms (34 K buffers): the planner walks `catalog_items` in product order by index, and the heap is not stored in that order, so each row is another page. A seq scan with a sort would read ~2.4 K pages, but forcing it is fragile, and a `CLUSTER` decays with the harvest's updates. ~0.02 ms a row, so it is closed | part 1 shipped (#952), part 2 shipped (#960), **closed** |
| **Q3** | Facets (`facetsFor`, ~4,000–6,000 products a build): a covering index `product_details (product_id) INCLUDE (facets) WHERE facets <> '{}'` (0095, 1.9 MB) plus autovacuum at 2 %, instead of the planned process cache (no memory, nothing to invalidate). Prod: 368 ms mean → **23 ms**, index-only, 0 heap fetches | shipped (#951) |
| **Q4** | Nearby stock (`inStockReadsAt`): by warehouse id with a bare `w.available`, so the planner reads the existing `warehouse_stock_reads_available_idx`. `available IS TRUE` does not prove a partial index's `WHERE available`. No new index: `read_at` in any index would end the harvest's HOT updates (70 % of 36 M). Prod, 20 warehouses × 3,000 products: 368 ms / 120 K buffers → **24 ms** / 6 K, same 6,560 rows | shipped (#951) |
| **Q5** | Harvest side. **(a) `typicalReadByWarehouse`** (each prices shard's start): joined to warehouses + stores first, the store filter's estimate (3 warehouses, ~27 K rows) sent the planner through `warehouse_stock_reads_pair_unique` warehouse by warehouse (404 K buffers for 1.09 M rows) plus a 27 MB sort on disk: **15.2 s** on prod 2026-12-20. Medians per warehouse id first, warehouses joined after: **0.94 s**, all cache hits, the same 119 rows and md5 in one `REPEATABLE READ` snapshot (`warehouses_store_code_idx` makes grouping by id = by code). **(b) the per-kg reference union** (`perKgReference`, 29.7 K calls, 88 ms / ~12 K buffers a call): the planner **already** pushes the product filter into both halves (a parameterized Append, one index probe per product), so no query change. The cost left is heap reads of the product's other kinds (per-kg rows are 3 % of current, 12 % of history). Only lever: partial indexes on the per-kg kinds with `INCLUDE (regular_price)` (history has 0 % HOT, nothing lost; current: only per-kg rows' updates turn non-HOT). Needs kind ids in the predicate, so a migration. Optional | (a) PR #958; (b) option, not built |
| **Q6** | adminAlerts runs the Potential query only when its inputs changed. **Re-assessed 2026-12-20, not built:** Potential's inputs include the stock and regular-price readings (rule 12's coverage), which the harvest writes all day, and a 48 h freshness clock (`POTENTIAL_OFFICIAL_FRESH_HOURS`), so a group can appear with no write at all. An "inputs changed" fingerprint would rarely skip, and to stay correct it needs a time bucket, which is really a slower potential-drop alert cadence: Maxim's call (e.g. the Potential probe every 15 min instead of 5). After Q1 it costs ~0.9 s a run on live traffic. The boot catch-ups one after another after the warm-up: still open (plan item 2.2). **Dropped:** caching `/health`'s three lock reads. Measured on prod, they cost 0.26 ms a call: 78,164 calls, 20 s in total since the last stats reset. A cache saves nothing measurable, and a stale read could open the deploy gate during a harvest | ask Maxim (alert cadence) |
| **Q7** | App (next store build): Home's connectivity check only while Home is in front, every 60 s; Home's focus loads once per foreground; the push token reported only when it changed. **Trap (checked 2026-12-19):** `notificationService._lastReported` remembers the `{token, permission}` pair per process, not per account, and nothing clears it on sign-out. The signed-in hydrate (`syncService` → `syncPushTokenToBackend()`, no check) is what puts the token on a newly signed-in account after a switch. Dedupe it only with the account in the key (`sub|token|permission`) and a sign-out/sign-in test, or a switched account gets no pushes | **In 4.2.4 (#993), submitted 2026-12-28:** the 60 s check only in front, and the token report keyed by account and forgotten on sign-out. **Not done:** Home loading once per foreground |
| **Q8** | Supabase prod Micro → Small (2 GB, ~+US$5/month net, a 1–3 min restart in the night window) only if the targets are still missed a week after Q1–Q6 (same lever as P10) | Maxim (money) |

**What the first shipped items taught (2026-12-18)**
- **Measure buffers, not only milliseconds.** On a 1 GB database the same plan ranges from 64 ms to 1 s depending on which pages the harvest evicted. Compare `Buffers:` before and after, and re-run once warm before blaming a node.
- **A partial index needs the exact predicate.** `x IS TRUE` doesn't let the planner use `WHERE x`. Write the bare boolean.
- **Check HOT before indexing a harvest-written table.** Any indexed column, `INCLUDE` included, that an update changes makes that update non-HOT. `warehouse_stock_reads` (70 % HOT) and `product_regular_prices` (86 %) get no index on `read_at` / `price_since`. `price_points` (3 % HOT) can take more indexes cheaply.
- **One bind parameter per id splits `pg_stat_statements`** into one entry per list length (`readsForProducts`: 334 entries). Sum the entries by query prefix before calling a query cheap.
- **Capturing a route's real SQL**: require `server.js` (it only listens when run directly), wrap `getDb().execute` to record `sqlToQuery`, call `app.locals.warmShopperWarehouseLists(1, { keys: [{ warehouse, membership }] })` against dev, then inline the params and EXPLAIN on prod (store, warehouse and province ids are the same on both today).
- **Watch for a Merge Join on a column many rows share (Q1).** `store_id` is the same for every Costco product, so a merge on it walks the whole store for each outer row. The plan shows it as `Index Scan using products_store_sku_uq` (or a `Materialize` above it) whose rows run into the millions while the query returns a handful. Read such a row by primary key through `JOIN LATERAL (… WHERE id = key OFFSET 0)`. On a primary key it keeps exactly the rows the inner join kept.
- **Dev can't reproduce sweep plans.** Dev has 46 watched lines and no candidates, so `findNotifiable` took 6 ms there. Render the real SQL on dev with prod's source ids (`lookupId` stubbed), then run it on prod inside a `pg_temp` function. The function returns only the heavy plan nodes and each version's row count and md5, never a row, so no shopper data leaves the database.

**Targets:** priceSweep < 3 s; priorityPriceCheck < 2 s; adminAlerts < 0.3 s when nothing changed; Warehouse prices
p95 < 1 s (max < 3 s), public p95 < 1.5 s; no pool waits outside deploys; no gap over 5 h between sweeps in the day
(~6 h across the night hold).

**Correction (2026-12-18):** the night-hold question said a night sweep could push drops at 2–3 AM. It cannot: prod has
`DROP_PUSH_MORNING_HOLD_ENABLED` on (an approved drop outside `DROP_PUSH_HOURS` waits for the owner's morning). The hold
stays because the sweep and the night harvest compete for the same database.

### 6b. Live after Q1 (#953, deployed 2026-12-18 23:28 UTC), measured 2026-12-19

**The three queries on live traffic** (`pg_stat_statements`, new SQL only, read 2026-12-19 03:20 UTC):

| Query | Calls | Mean | Buffers a call (before → after) |
|---|---|---|---|
| `listPotential` | 72 | 914 ms (307–3,452) | 973 K → **171 K** |
| `findNotifiable`, full | 4 | 529 ms | 1.57 M → **195 K** |
| `findSavingDrops`, full | 4 | 2,130 ms | 7.94 M → **319 K** |
| the same two, scoped to one buyer | 30 + 30 | 18 ms / 35 ms | (small) |

The buffer counts are what the prod test predicted. The times vary more because the savings harvest ran at the same time.

**The jobs:**
- **adminAlerts:** 46 runs averaged 1.92 s (p50 1.62 s, max 4.7 s). The 24 h before: 287 runs, 2.43 s (p50 2.23 s, max 8.5 s). About 0.9 s of each run is `listPotential`; Q6 (run it only when its inputs changed) is the rest of the way to the 0.3 s target.
- **Priority check:** 5.9 s, against ~7 s before (`find 2.1–2.3 s, verify 1.9–2.1 s, drain 1.3–1.4 s, buyers 0.3 s`). "Find" is now mostly `findSavingDrops` (next item).
- **Sweep:** 10.2 s at 12-19 03:53, five hours after the 22:53 run (15.0 s, before #953): the 5 h cadence held across two deploys. Its legs run in parallel: drops (find 4.4 s, verify 0.6 s), missed 5 s, and the Best Buy feed 10.2 s, which sets the wall time. Best Buy's API takes ~9–10 s to its first byte (`lib/bestBuyCatalog`). Tonight's feed fetched one SKU; its earlier runs had none (~0.2 s). Without the feed the sweep takes ~5 s, and #955 (Q9) cuts most of what is left of find and missed.

**Also fixed on the way (#954, Bugs #420):** a Deals search with no exact match never offered "the closest products". Postgres refused the query every time: a JS array was spread into `($5, $6, …)::int[]`.

**What the live data showed next** (ids continue the menu):

| Id | What | Measured | Status |
|---|---|---|---|
| **Q9** | `findSavingDrops`' "sold by the pack" check (rule 8's one definition, `soldByThePackIn`) runs once per (receipt line, saving) pair. It needs only the product: 9,566 runs, 407 K buffers, ~1.1 s of the query's 2.56 s. Compute it once per product with the same definition, and prove the rows identical on prod the way Q1 did. **Measured on prod 2026-12-19:** 11,823 candidate (saving, line) pairs are only **570 distinct products**, and the check once per product takes **70 ms** (34 are sold by the pack). The design: a `MATERIALIZED` CTE applies `soldByThePackIn({ product })` to each distinct candidate product, and each row reads its flag from it. **Trap:** the CTE must cover every product any mode reads. `ended: true` and the deeper-after-claim mode include lines the default mode drops (claimed ones), so build it from the savings filters alone, or from products with any non-deleted line, never from the default mode's line filter. The other three callers (`findNotifiable`, `listPotential`, `savingVerifyRepo`) are unchanged. Read their EXPLAINs for the check's loops before changing them. **Built: Priceback #955.** The CTE is scoped like the call (buyer, lines, province), and the per-row check stays as the `COALESCE` fallback. Proven on prod in one `REPEATABLE READ` snapshot: the same rows (md5) in four variants. The full query goes 0.84 → 0.18 s (EXPLAIN 646 K → 74 K buffers), missed drops 0.86 → 0.20 s, and the queue re-check's shape 1.50 → 0.21 s | prod EXPLAIN + probe 2026-12-19 | **#955**, merges after the night window |
| **Q10** | After a deploy, the shopper list warm-up builds ~100 lists back to back (1.4–2.2 s each, ~3 min). The limiter already serves a waiting shopper first (`PRIORITY.cold`, at most 2 builds at once), so the shopper's build does not queue behind the warm-up. It runs slower, though: it shares the database with the warm-up's other build and the boot catch-ups. For example, at 22:41 a cold list (warehouse 525) took 7.9 s, 6.9 s of it the search. Two shoppers' 304s took 7.4 and 8.0 s, because the list must be built to know it hasn't changed, and four other list requests took 0.5–5.1 s. A minute later a cache hit took 68 ms. Levers: plan item 2.2 (the boot catch-ups after the warm-up's first pass, one at a time), and no warm build while a shopper's build runs (`lib/warehousePriceListCache`). | Railway logs 22:38–22:41 | **no warm build while a shopper's build runs: PR #959** (`createLimiter` leaves its free slot unused while a cold build runs; a revalidation does not hold the warm-up; a running warm build is never stopped). The boot catch-ups after the warm-up: open |
| **Q11** | One client can fill the 10-connection pool. At 00:38 the web admin desk opened the Dashboard: 7 requests at once (`/api/admin/overview` three times, the queue, Potential, two insights), each 1.4–2.7 s, with 9 queries waiting. An app launch sends ~10 requests, including `PUT /api/me/profile` twice (Q7), but each took ≤0.5 s at 00:47 and 03:05. Read `[db-pool] waiting` as a hint, not a measure. It is one 1 s sample, logged at most every 10 s (`db/client._samplePool`): a launch whose requests all finish in 0.2 s can trip it. Judge by the requests' durations (Railway's HTTP log; its timestamp is when the request ended) or `/health` → `dbPool`'s seconds waiting. Deduplicate the admin desk's requests on load (Priceback-Admin, no build) | `[db-pool] waiting` + HTTP logs | **desk half shipped** (Priceback-Admin #40, deployed 2026-12-19 03:10 UTC): the Needs bell and the home tiles share one overview request (they sent two on every page). On the Dashboard, 3 overview requests become 2, or 1 when its family switch is off, since its default period (Today) is the bell's own path |
| **Q12** | The Best Buy feed runs inside the sweep and takes ~10 s a SKU (Best Buy's ~9–10 s first byte, the SKUs paced 1 s apart). From two watched Best Buy SKUs on, the sweep passes its 15 s budget on that leg alone, and the slow-sweep email fires (it names `bestBuyFeed`) while the database legs are fine. Options: judge the budget on the database legs only, or run the feed as its own job (it already has its own `job_runs` name and interval). An alert's rule, so Maxim decides | job_runs + `[Sweep] took` 12-19 03:53 | proposed (ask) |
| **Q13** | The price-drop queue's opening (`GET /api/admin/price-drop-queue`), found 2026-12-21: 0.6 s empty, 7.6 s median with ~67 drops, 22.5 s with ~100 (max 43.6 s, 9 abandoned), Railway request log. Each savings drop's confidence (`dropVerifier.assess`) was worked out twice per opening (the automatic approval's summary, then the page), and each drop's receipt (`receiptsRepo.getForAdmin`, ~10 round trips) was read one after another. Now: one pass per opening that the summary and the page share, and the receipts read 4 at a time (`RECEIPT_READS_AT_ONCE`, 4 of the API's 10 connections), each once. Dev, one opening's reads over 33 receipts: 2,536 ms → 341 ms (7.4×). Same verdicts, still live (never a stored score). Next lever if still slow: a batch receipt read (one round trip per kind for all the drops), which splits `getForAdmin` | Railway request log (`totalDuration` by hour, the 499s) | shipped (#967), confirm on the next busy morning |

**The list search today** (warehouse 541, warm): **0.56 s** to run plus 93 ms to plan. It was 3.18 s before #952. What's left: the storefront checks (~0.29 s over 8,241 products), the price CTE (~0.12 s), images (~0.1 s), and planning (the query's size). In the app's own timing (`[warehouse-prices] built`, 22:40) a warm build is 1.4–2.2 s (search 1.0–1.5 s, readings 0.33–0.66 s), and a cache hit is under 0.1 s.

**Q8, the Supabase upgrade, is not recommended yet.** The slow moments measured here hit cached buffers (few disk reads). They are CPU and contention, not memory, and Micro → Small adds memory (1 → 2 GB). Decide once a clean 24 h delta against the baseline below is in.

**Baseline for the 24 h delta** (`pg_stat_statements`, cumulative, 2026-12-19 03:04 UTC; read the same families again and divide each difference by its calls difference):

| Family | Calls | Total ms | Buffers |
|---|---|---|---|
| sweep family, new SQL (`p0.*` / `ri0.*`) | 139 | 74,419 | 14,185,646 |
| sweep family, old SQL (frozen) | 69,008 | 28,098,433 | 14,662,548,481 |
| list search (`WITH c AS ( SELECT rp.product_id …`) | 10,624 | 19,167,059 | 4,826,286,488 |
| facets (`SELECT product_id AS id, facets …`) | 15,973 | 5,685,349 | 47,785,751 |
| nearby stock (`SELECT w.product_id AS "productId", wh.code, w.read_at …`) | 12,523 | 4,266,581 | 1,278,795,242 |
| storefront ids filter (`SELECT p.id FROM priceback.products p WHERE p.id IN (…`) | 16,080 | 3,438,055 | 967,666,726 |
| `typicalReadByWarehouse` (`SELECT wh.code, percentile_disc …`) | 294 | 1,677,721 | 100,551,956 |
| harvest `min(regular_price)` (`SELECT p.sku, min(x.regular_price) …`) | 27,047 | 2,330,491 | 314,697,722 |
