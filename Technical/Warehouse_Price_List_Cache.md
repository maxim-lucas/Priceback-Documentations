# Warehouse price lists: the cache, its limits, and how to measure it

Since 2026-12-11 (Priceback #909). Code: `backend/lib/warehousePriceListCache.js` (pure, unit-tested in
`backend/tests/warehousePriceListCache.test.js`); the wiring is in `backend/server.js` (`_warehousePriceListFor`).

## Why it exists

Maxim, 2026-12-11: the Prices tab was slow, All prices at Gatineau showed ~300 rows while On sale showed 400+, and
Railway used ~30 % of the month in 3 days. The server had built 269 full warehouse lists in 3 hours, because the 80
"ready" lists (the warm-up's) lived in an 80-entry LRU shared with every other list. Each other list evicted a
ready one, and the next 30-minute tick rebuilt it. Bugs_Common_Fixes #408.

## The pools

| Pool | What | Bound | Evicted by |
|---|---|---|---|
| ready | the warm-up's lists: every (warehouse, membership) that is a shopper's home or was opened in the last 7 days | 80 keys | never by a visit; replaced only by the next ready cycle |
| visited | any other full list (nationwide, a province, the web site, a viewer with no warehouse) | 24 lists, LRU | the least recently used visited list |
| search | a list for words | 40,000 rows and 400 entries | the least recently used search |

The key carries the shopper's day (D1), the place, the storefront, the membership and the words. A list is never
served across its own day.

## Freshness

- **Fresh 30 minutes** (D2, Maxim 2026-12-11): served as is.
- **Stale up to 4 hours**: served at once, rebuilt behind (stale-while-revalidate), one rebuild per key.
- **Ready lists** are rebuilt by the warm-up only past 3 hours, one at a time, from 06:00 to 22:59 Toronto.

## Limits

- **At most 2 builds at a time** (the database pool has 10 connections, shared with the harvests). Waiting builds go
  in priority order: a shopper waiting (cold) first, then a stale list (revalidate), then the warm-up.
- **Single flight per key**: two shoppers asking for the same list share one build.
- **A degraded build is never kept.** A stock, attribute or storefront read that fails fails the build; the shopper
  gets the last good list (or "unavailable" on the phone, with Try again). It is logged with its key.

## What a build reads (narrowed 2026-12-11, same output)

- Regular prices: the place's current rows, its warehouse's kg rows, province-level rows, and the place's history
  ending on or after the lookback (`priceHistoryRepo.regulars({ today })`; JS twin `keptForToday`, pinned by
  `priceListNarrowing.test.js` with 1,500 random products and by `priceListNarrowingDb.test.js` on the database).
  ON #524: 122,243 -> 21,837 history rows.
- Official points in shopper mode only (`officialPoints({ kinds })`), lean product columns (`leanProduct`).

## How to measure

```bash
railway logs --since 1h --lines 2000 --filter "warehouse-prices built"   # one line per build: rows, ms, reason
railway metrics -s Priceback -e production --since 24h --memory --network
curl -s "https://<api>/health?token=<admin>" | jq .priceLists           # lists, rows, approx MB, builds/h, p50/p90
```

Targets set with the fix: fewer than 30 builds an hour, average memory below 0.6 GB, network in below 3 GB a day.

## The phone's side (Priceback #910, 2026-12-11)

- A failed answer keeps rows only for the same query; another query's rows are never shown as its answer.
- Every list request is bounded (15 s; the sheet's count 8 s) and carries the device's zone (`tz`).
- A page that fails says so once, with Try again; a page of rows already shown ends the list.
- Hidden behind On sale, All prices reads no page ahead; On sale asks no "N live" total behind All prices.
- Search: from 3 typed characters, from 2 with the keyboard's Search key (D3).

## Deploys empty the cache

The cache lives in the API's memory: every deploy starts it empty and the warm-up rebuilds the ready set (about 80
lists, 2 at a time). Railway deploys the API on every merge to `main`, app-only merges included (no `watchPatterns`
in `backend/railway.json`). Two levers, both owner decisions: deploy from the `production` branch at night
(`Operations/Deploy_Safety.md`), or `watchPatterns` limited to `backend/**`.
