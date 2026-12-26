# App usage tracking: screens, searches, warehouses

**Since 2026-12-03 (Maxim):** *"a counter for each screen starting with the new version so we can measure what is
the most used screens and also if possible the most searchable items in the prices and deals pages, any user select
a warehouse and search a product we should track these informations for later analysis"*.

## The table

`priceback.app_usage_events` (migration 0077, applied on prod 2026-12-03 with its ledger row). One row per event,
owned by the account (`ON DELETE CASCADE`, in `lib/dataCleanup` `CASCADE_TABLES`). Admin analysis only: no shopper
screen reads it.

| kind | Written by | From which builds | Row |
|---|---|---|---|
| `screen` | the app, batched: `src/services/usageService.js` → `POST /api/me/usage` | 4.0.5+ | `screen` = the route name (`Home`, `Deals`, `WarehousePrices`, `Scan` …) |
| `search` | the server, inside `GET /api/me/warehouse-prices` (`q`) and `GET /api/deals` (`search`) | **every build**, from the backend deploy | `query` (lower-cased, ≤ 80 chars), `screen`, `store_code`, `warehouse_code` or `place` (`province:ON`, `national`), `results` |
| `warehouse` | the same two routes | every build | the warehouse (or place) shown, once per change per account and screen (30 min) |

Every row also carries `app_platform` / `app_build` when the build sends them.

One definition: `backend/lib/usageEvents.js` (`createUsageTracker`), writes in `backend/repos/usageEventsRepo.js`.

### Rules

- **A word typed letter by letter is one search.** "chi" → "chick" → "chicken" within 90 s of the last keystroke (20 s before #963, 2026-12-26) on the same screen is
  one row, in its last form (`SEARCH_MERGE_MS`). Backspacing is the same search too.
- **Later pages are not searches** (offset > 0). The first page of each place is.
- **The same screen twice in a row counts once** on the phone (a re-render, a param change); coming back to the app
  counts the screen again. Batches of up to 100 views, sent every minute, at 20 views, or when the app goes to the
  background; a busy server keeps them for the next send.
- **Never in the way:** fire-and-forget, a failure is a console line. `POST /api/me/usage` answers 202 at once.

### Cost

Measured against today's traffic: a few hundred rows a day (about 50 active shoppers, ~20 screens each, a handful of
searches). One INSERT per event, no reads on a shopper path; batched screen views mean one request a minute at most
per open app. Negligible against the Supabase plan.

## Queries

```sql
-- Most used screens, last 7 days (Toronto days), admins and family excluded by hand as needed
SELECT screen, count(*) views, count(DISTINCT user_sub) shoppers
  FROM priceback.app_usage_events
 WHERE kind = 'screen' AND occurred_at > now() - interval '7 days'
 GROUP BY 1 ORDER BY 2 DESC;

-- Most searched words on Warehouse prices and Deals, with how often nothing was found
SELECT screen, query, count(*) searches, count(DISTINCT user_sub) shoppers,
       count(*) FILTER (WHERE results = 0) found_nothing
  FROM priceback.app_usage_events
 WHERE kind = 'search' AND occurred_at > now() - interval '30 days'
 GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 100;

-- Which warehouses are looked at
SELECT screen, coalesce(warehouse_code, place) place, count(*) picks, count(DISTINCT user_sub) shoppers
  FROM priceback.app_usage_events
 WHERE kind = 'warehouse' AND occurred_at > now() - interval '30 days'
 GROUP BY 1, 2 ORDER BY 3 DESC;
```

## On the admin desk

Dashboard → "How the app is used" (admin.priceback.ca, 2026-12-03): most used screens, most searched words, searches
that found nothing (the catalogue's gaps: worth a weekly look), warehouses looked at, per Toronto day; 7 days, 30 days
or all time. Route: `GET /api/admin/insights/usage`.
