# Catalogue harvest orchestrator — more sessions, Ontario and Québec first, every warehouse every day

Written 2026-12-06 (Priceback `feat/catalog-orchestrator`). Background: `Roadmap/Parallel_Catalogue_Harvest.md` (the plan),
`Roadmap/Catalogue_Worker_Handover.md` (the worker service, nights 1–7, the stop-and-save rule).

## What was asked (Maxim, 2026-12-06, ~00:30 Toronto)

> *"add more workers to get more products in our catalogue in the harvest quickly without having any deadlock or similar
> problems, use a sequencer or an orchestretor to do so and continue the harvest all night and even in the morning and
> commit by patch so we wont lose anything. everything should be documented also"*
>
> *"the main focus should always be the most used provinces in the app (Ontario & Quebec) then the remaining items"*
>
> *"and plane a price and stock to be updated daily if possible"*
>
> *"everyworker should carry the name of what it does"*

## Where it stood before (prod, read 2026-12-06 00:31 Toronto)

- One night run in `priceback-catalog-worker` (`workers/catalog.js`), `CATALOG_NIGHT_WORKERS = 3`: **one Same-Day session per
  province shard**, shards ordered longest first. Ontario reads its ~30 warehouses **one after another** (last whole read
  324 min, run 167 on 12-05), so the night's length was Ontario's length whatever the worker count.
- ~44 requests a minute per session (run 180: 4,046 requests in 91 min). About 320 requests per warehouse.
- Tonight's runs 180 (ON), 181 (QC), 182 (AB) started 23:00 and were **stopped at 00:31** by the redeploy of the worker
  that the merge of Priceback #868 (00:30) caused; #869 merged at 00:34. The stop-and-save rule worked (each `partial`,
  `stopped`, every reading saved); the night goes on at the worker's 01:00 start, stalest warehouses first.

## The design

### 1. One budget of sessions, shared by every shard (`jobs/nightCatalog.orchestrate`)
`CATALOG_NIGHT_WORKERS` is now the number of **Same-Day sessions at once for the whole run** (default 6, max 10), no longer
"one session per shard". Shards start in the queue's order; each takes the sessions `lanesFor` gives it and hands them back
when it ends. A shard waits only for a free session. No new shard after the window's last start; a started shard is never
stopped by the clock (Maxim, 2026-12-03).

### 2. Ontario and Québec first (`CATALOG_PRIORITY_PROVINCES`, default `["ON","QC"]`)
`orderShards(rows, { priority })`: the priority provinces lead, in their order, whatever their length; then the Business
Centre's prices & stock; then the other price shards, longest first; then the discover passes; then the details passes.

`lanesFor` (one rule):

| Shard | Sessions it takes |
|---|---|
| a priority province | up to `CATALOG_PRIORITY_LANES` (3), leaving one for each priority province still waiting |
| the Business Centre's prices & stock (every warehouse) | up to `CATALOG_PRIORITY_LANES` (3), leaving one for each priority province still waiting |
| another province's prices & stock | up to 2, leaving one for each shard still waiting behind it |
| a details / discover pass | 1 |
| a source with `config.lanes` | its own cap (1 … 6) |

With 6 sessions: Ontario 3 + Québec 3 at 23:00. When Québec ends (~1 h), its sessions go to the Business Centre (3 lanes,
~20 min), then to Alberta, British Columbia and the rest. When Ontario ends (~1 h 50), the rest follow.

**The Business Centre right after Ontario and Québec (Maxim, 2026-12-06: "optimize the BC also", Priceback #873).**
`shardRank` puts it there: 8 of its 11 warehouses are in Ontario and Québec. On 12-05 → 06 it ran last: 03:52 → 04:51, one
session, 2,743 requests. Its requests do not change; it reads earlier and on 3 lanes. Its morning refresh does not change
either: the 5-hour refresh is the provinces' only (`dueInMorning`), and the Business Centre is read once a night. Its
delivery price is kept: on prod it matched the in-store price in only 14 of 2,989 province pairs (13% higher on average),
so the delivery read is real data, not a duplicate.

### 3. Lanes: one province read by several sessions at once (`samedayCatalogSource`, the price pass)
A price shard with `lanes > 1` puts its province's warehouses in one queue, **stalest first**, and each lane (its own guest
session, opened 3 s apart: Same-Day answers a burst of new sessions with no cookie) takes the next warehouse. Every
warehouse is read once. A lane whose session never opens is logged and left out; the others read its share. A wall
(blocked / layout changed) on one lane halts the others at their next batch of 50. A stop (`CATALOG_HARVEST_STOP`, SIGTERM)
reaches every lane at its next batch, after saving (the stop-and-save rule). One lane is byte-for-byte the old read.

The province row (the most common price, `planRegularPrices`) is still planned at the end from the WHOLE province, in one
process: lanes share one list of readings. A run cut mid-way writes no province row; each warehouse it read is saved by its
checkpoint, as before.

### 4. One request budget (`lib/requestPacer`, `CATALOG_SAMEDAY_REQUESTS_PER_MINUTE`, default 240)
Every session of the worker process takes a slot before each request (`SamedayClient({ pacer })`), slots `60000 / budget`
ms apart. More sessions never means more requests per minute than the budget (plan §3.3). 240/min ≈ 5.5 sessions at their
own natural pace (44/min each), so 6 sessions are just at the cap. **Raise it only after nights with no block.** A block is
never paced around: the run stops and alerts (rule unchanged).

### 5. No deadlock: reads in parallel, writes one at a time (`lib/catalogWriteLane`)
Why lanes needed it: every checkpoint of a province's regular prices runs `writeRegularPrices`, whose last DELETE removes the
warehouse rows equal to their province row **for every warehouse of that province** (the products of the chunk). Two lanes
of Ontario writing at once would lock the same rows in another order: the deadlock of night 2 (2026-11-30), between lanes.

The lane, two levels:
1. **In the process**: a FIFO queue. One regular-price write at a time, in arrival order; a waiting lane holds no database
   connection (8 lanes never take 8 pool connections to queue on a lock). A failing write never blocks the next.
2. **Across processes**: each chunk is now **one transaction** whose first statement is
   `pg_advisory_xact_lock(0x7062, 0x7772)` ("pb" "wr"), released by the commit. The savings harvest and the costco.ca import
   call the writer inside their own transaction: the lock is taken there too, before their first price row, so the
   catalogue waits for their commit instead of meeting them on the same rows. The deadlock retry (#808) stays as the
   backstop (a victim reruns the whole chunk now, not one statement).

Stock rows (`warehouse_stock_reads`) are not in the lane: each lane writes only its own warehouses' rows, and every writer of
that table inserts in (warehouse, product) order.

Pinned by `tests/regularPriceDeadlock.test.js` (the writer's shape) and `tests/catalogWriteLane.test.js`.

### 6. Every worker carries the name of what it does (`workerName`)
"Ontario prices & stock", "Québec prices & stock", "Business Centre prices & stock (every warehouse)", "Same-Day product
info", "costco.ca product details", "costco.ca new products"; a lane is "Ontario prices & stock · lane 2 of 3".
- every log line of the run ends with `[<name>]`; the orchestrator logs `<name>: starts (code, n sessions, …)` and its result;
- the run row: `details.worker` from the moment it starts (`startRun`), and `details.lanes` at the end: each lane's name,
  the warehouses it read, its requests, a session that never opened.

### 7. The day run: every warehouse every day, and read again during the day (`runDay`, `CATALOG_DAY_ENABLED`, on)
From **06:00 to `CATALOG_DAY_UNTIL_HOUR` (14:00) Toronto**. The worker starts **every 5 minutes** (Railway cron
`*/5 * * * *`; a start while the previous one still runs is skipped by Railway). Each start runs the night (outside its
window it does nothing) and then the day run, which reads what is due **now** and exits. Nothing waits inside the
process between two reads, so the container is billed only while it reads. (The code comment's old `0 3-11 * * *` is
history: the cron was changed to every 5 minutes before 2026-12-06.)

What it reads (`dueInMorning`, one rule, also what the admin desk's "next run" shows through `harvestSchedule`):
- **every province the night did not read whole** (cut by a deploy, a wall, the window): so every warehouse's prices and
  stock are read **every day**;
- **every province and the Business Centre again** when their last read started `CATALOG_DAY_REFRESH_HOURS` (5) ago or
  more (`CATALOG_DAY_REFRESH_ALL`, on since 2026-12-12, Maxim: *"the stock updated daily and if we can few times a day to
  be the most accurate"*). Off: Ontario and Québec only, the rule from 2026-12-06 to 2026-12-12;
- never the details or discover passes (night only).

With the defaults, every warehouse's prices and stock are read **three times a day**: the night (~23:00 → ~02:00), the
morning (06:00 → ~09:30) and midday (~11:00 → ~14:30, five hours after the morning read started). A read that would come
due after 14:00 waits for the night. A shard that started reads to its end.

How it stays out of the way:
- it **holds nothing in the API**: the savings harvest, the sweeps and the stock read run as usual (only the night lock
  `catalogue_harvest` holds them);
- its own lock **`catalogue_day`** ("pb" "dd"): one day run at a time, and it never starts while the night's lock is held;
- `CATALOG_DAY_WORKERS` sessions (6 since 2026-12-12, as many as the night), same request budget;
- **it yields to the savings harvest**: at every batch each lane passes `savingsGate`, which waits (re-reading once a minute,
  for all lanes) while `savingsRepo.anyRunning()` sees a running savings run with a heartbeat under 15 min. A stop opens the
  gate; an unreadable answer opens it (the write lane still keeps writes apart).

## Settings (app_config, category crowd_verification; the boot seeds the new rows)

| Key | Default | What |
|---|---|---|
| `CATALOG_NIGHT_WORKERS` | **6** (was 2; **prod row is 3**) | sessions at once, all shards and lanes (1 … 10) |
| `CATALOG_PRIORITY_PROVINCES` | `["ON","QC"]` | read first, most sessions, refreshed in the morning |
| `CATALOG_PRIORITY_LANES` | 3 | lanes a priority province may use (1 … 6) |
| `CATALOG_SAMEDAY_REQUESTS_PER_MINUTE` | 240 | the worker's whole Same-Day budget (30 … 1200) |
| `CATALOG_DAY_ENABLED` | **true** | the day run (Maxim asked for it, 2026-12-06) |
| `CATALOG_DAY_REFRESH_ALL` | **true** | the day run reads every province and the Business Centre again, not only the priority ones (2026-12-12; admin switch) |
| `CATALOG_DAY_UNTIL_HOUR` | **14** (was 11) | no new day shard from this Toronto hour (7 … 17) |
| `CATALOG_DAY_WORKERS` | **6** (was 3) | day sessions (1 … 10) |
| `CATALOG_DAY_REFRESH_HOURS` | 5 | a shard the day run refreshes is read again when its last read started this long ago (1 … 24) |

**Prod rows (2026-12-12):** `CATALOG_DAY_UNTIL_HOUR` and `CATALOG_DAY_WORKERS` had rows (11 and 3), which outrank the new
defaults, so they were set to 14 and 6 after the merge. `CATALOG_DAY_REFRESH_ALL`: the boot seeded its row (true) with the deploy (17:34 Toronto).

**The prod row `CATALOG_NIGHT_WORKERS` is 3** (set 2026-12-04). The boot never overwrites an existing row, so the new budget
takes effect only when it is changed on the admin desk (Admin · Config) to 6. With 3, the orchestrator still runs: Ontario 2
lanes + Québec 1, then the rest one at a time.

## Expected time and cost (infrastructure rule 5)

Measured inputs: ~44 requests/min per session; ~320 requests per warehouse; ON ≈ 14.4k requests a whole read (12-01), QC ≈
7.9k (180 min), all Costco provinces + Business Centre ≈ 40k a night.

| | Before (3 sessions, one per shard) | After (6 sessions, 240/min) |
|---|---|---|
| Ontario read | ~5 h 20 (one session) | ~1 h 50 (3 lanes, 132/min) |
| Québec read | ~3 h | ~1 h (3 lanes) |
| Whole country | ~5 h 30 (Ontario's length) | ~2 h 50 (budget-bound: 40k ÷ 240/min) |
| Morning: ON + QC refresh | none | ~22k requests, ~2 h 50 on 3 sessions (06:00 → ~09:00) |
| Same-Day requests / day | ~40k | **~62k** (+55%: the Ontario/Québec morning refresh) |
| Worker runtime / day | ~5–6 h | ~3 h night + ~3 h morning ≈ the same |
| Worker memory | 392 MB avg (night 2) | + a few MB per session (I/O only); measure with `railway metrics` |
| Database | 1 lock connection + up to 3 shard sessions | 1 lock + writes one at a time (the lane) + reads; `DB_POOL_MAX=8` is enough |

The bill: same runtime, so the Railway delta is the memory of 3 more sessions: expected well under $0.10/month. Re-read
`railway usage` after a week. Requests: the extra ~22k/day are the morning refresh; turning `CATALOG_DAY_ENABLED` off removes
them.

### Stock three times a day (2026-12-12, `CATALOG_DAY_REFRESH_ALL`)

Measured inputs (prod, 2026-12-11/12): a whole pass is ~42k Same-Day requests (ON 14.7k, QC 8.1k, …); the night read
ON + QC at ~214 requests/min together; the day run on 3 sessions managed ~67/min (3 sessions, and it waits while a
savings harvest runs); the worker averages 392 MB.

| | Before (morning: ON + QC, 3 sessions, until 11:00) | After (every province, 6 sessions, until 14:00) |
|---|---|---|
| Reads of a warehouse a day | ON / QC 2, the others 1 | **3 for every warehouse** (night, morning, midday) |
| Same-Day requests / day | ~64k (42k night + 22k ON/QC) | **~126k** (3 × 42k; +~62k) at the same 240/min budget |
| Worker runtime / day | ~3 h night + ~5–6 h morning | ~3 h night + ~3.5 h morning + ~3.5 h midday (the savings gate adds its runs' length) |
| Railway | — | +~3 h/day of a ~0.4 GB container: about +$1/month (0.4 GB × 90 h ≈ 36 GB-h memory + its CPU); re-read `railway usage` after a week |
| Database writes | — | +~1 M stock updates a day (`read_at`), made HOT by `fillfactor 80` (migration 0089); prices: an unchanged price writes nothing for 20 h (#913, P5), so the extra passes write the changes only |

Watch for a Same-Day wall (403/429): the run stops and emails. Lower `CATALOG_SAMEDAY_REQUESTS_PER_MINUTE`, or turn
`CATALOG_DAY_REFRESH_ALL` off (back to Ontario and Québec) on the admin desk.

**Known gap (before 2026-12-12, unchanged):** a shard whose last read failed or hit a wall is due again at the next worker
start (`doneTonight` is false for a failed run), night and day, so a lasting wall is retried every 5 minutes until the
window ends. The weekly tick has a retry rule (`isRetryDue`: 2 h apart, 3 tries); the night shards do not.

## Watching it

```sql
-- Tonight's and this morning's runs, by worker name
SELECT r.id, r.details->>'worker' AS worker, st.code AS status,
       to_char(r.started_at AT TIME ZONE 'America/Toronto','MM-DD HH24:MI') AS started,
       round(extract(epoch FROM (coalesce(r.finished_at, now()) - r.started_at)) / 60) AS min,
       r.details->'requests' AS requests, jsonb_array_length(coalesce(r.details->'lanes','[]')) AS lanes
  FROM priceback.catalog_runs r JOIN priceback.catalog_run_statuses st ON st.id = r.status_id
 WHERE r.started_at > now() - interval '14 hours' ORDER BY r.started_at DESC;

-- Each lane of one run
SELECT l->>'name', l->'warehouses', l->>'requests', l->>'error'
  FROM priceback.catalog_runs r, jsonb_array_elements(r.details->'lanes') l WHERE r.id = :run_id;

-- Daily freshness: warehouses whose stock was not read in the last 24 h (target: none)
SELECT w.code, pv.code AS prov, max(s.read_at) AS last_read
  FROM priceback.warehouses w JOIN priceback.provinces pv ON pv.id = w.province_id
  LEFT JOIN priceback.warehouse_stock_reads s ON s.warehouse_id = w.id
 GROUP BY w.code, pv.code HAVING max(s.read_at) IS NULL OR max(s.read_at) < now() - interval '24 hours'
 ORDER BY prov, w.code;
```

The worker's log (Railway, `priceback-catalog-worker`): `[catalog:night] 13 shard(s) on 6 session(s), 240 requests/min for
all; order: Ontario prices & stock → Québec prices & stock → …`, then one `starts` and one result line per worker.

## Stopping, rolling back

- **Stop now, save everything:** `CATALOG_HARVEST_STOP = true` (every lane stops at its next batch, after saving). No night or
  morning run starts while it is on.
- **No day run:** `CATALOG_DAY_ENABLED = false`.
- **Day re-reads for Ontario and Québec only** (the rule before 2026-12-12): `CATALOG_DAY_REFRESH_ALL = false`.
- **Back to the old shape:** `CATALOG_NIGHT_WORKERS = 3`, `CATALOG_PRIORITY_LANES = 1`, `CATALOG_PRIORITY_PROVINCES` left as is
  (one session per shard again, Ontario and Québec still first).
- **Same-Day answers 403/429:** the run stops and emails ("Same-Day refused a request"). Lower
  `CATALOG_SAMEDAY_REQUESTS_PER_MINUTE` (e.g. 150) before the next night; never retry into a wall.

## Railway and production settings (done 2026-12-06 ~20:30 Toronto, approved by Maxim)

Maxim, 2026-12-06: *"i approve all your waiting points if you think 6 is best do it"*.

1. **`CATALOG_NIGHT_WORKERS` 3 → 6 on production** (app_config, written once via `railway run` and the backend's own DB
   client, only if it still held 3). Why 6: the request pacer caps every session together at 240/min, and 6 sessions at
   ~44/min each (~264/min) reach that cap. More sessions add no requests; fewer leave the budget unused. 6 Same-Day sessions
   at once (3 night fills + 3 weekly reads) ran without a refusal on 12-06.
2. **Worker cron: already `*/5 * * * *`, left as is.** The proposed `0 3-11` → `0 3-15` was meant to restart the morning
   after a deploy. The cron had already been changed to every 5 minutes, which covers that. A start outside both windows
   logs `outside_window` and exits; a start while the previous run still runs is skipped by Railway.
3. **Watch paths of `priceback-catalog-worker`, set through Railway's API** (was `/backend/**`). The list is what the
   worker loads: a static walk of every `require` from `workers/catalog.js` (102 files), plus the files it reads (the
   Supabase CA in `certs/`, the email logo in `assets/`):
   `/backend/workers/**`, `/backend/jobs/**`, `/backend/lib/**`, `/backend/repos/**`, `/backend/services/catalog/**`,
   `/backend/services/savings/**`, `/backend/shared/**`, `/backend/config/**`, `/backend/db/**`, `/backend/data/**`,
   `/backend/storage/**`, `/backend/certs/**`, `/backend/assets/**`, `/backend/scripts/runLock.js`,
   `/backend/partnerCode.js`, `/backend/partnerEarnings.js`, `/backend/referral.js`, `/backend/warehousePricing.js`,
   `/backend/package.json`, `/backend/package-lock.json`, `/backend/railway.json`.
   A change to `server.js`, routes, middleware, other services or tests no longer redeploys the worker. **A new folder the
   worker starts to load must be added here**, or the worker keeps running the old code until the next watched change.
   The API service (`Priceback`) keeps no watch paths: it deploys on every change.
4. **Never merge a backend PR between 23:00 and 07:00 Toronto** (the standing rule): each merge costs up to an hour of
   reading.
5. **Since 2026-12-20 the worker deploys from `worker-production`, not `main`** (Priceback #961,
   `Operations/Deploy_Safety.md`). A merge never replaces it. Its code ships with `npm run deploy:worker` while no harvest
   runs. The watch paths in point 3 now only filter pushes to that branch.

## A dead run is seen within 15 minutes (Priceback #875, 2026-12-06)

A catalogue run beats `details.progress.heartbeatAt` every minute (`harvestCatalog.startHeartbeat`, `repo.touchRun`).
`openRunVerdict` treats a run with no beat for 15 minutes (`HEARTBEAT_STALE_MS`, shared with the savings harvest) as a dead
process's run and closes it as abandoned. `isRetryDue` reads it again at the next tick (`PROCESS_DIED`), without the
2-hour wait meant for a site that failed. Why: on 12-06 the weekly departments read died with the API at 00:35. Its row
stayed `running` until 07:35, and the 09:00 stale alert ("since 2026-11-26") went out before the 11:35 retry.

## Tests

- `tests/catalogOrchestrator.test.js`: names, the priority order, `lanesFor`, the session budget is never exceeded and every
  session comes back, a wall / a throw, the morning window and `dueInMorning`, `runDay` (never with the night lock, priority
  first, the gate, the lock released), `savingsGate`, and the multi-lane price pass (every warehouse once, lanes at the same
  time, a wall halts every lane, a session that never opens, a stop, the gate at every batch).
- `tests/catalogWriteLane.test.js`: FIFO one at a time, a failure never blocks, the lock key, the pacer's spacing and clamps,
  a Same-Day session takes a slot per request.
- `tests/catalogOrchestrator.test.js`, *stock several times a day*: every province and the Business Centre at 06:00, a start
  before the next read is due reads nothing, a whole day of 5-minute starts reads each shard twice (06:00, 11:00), nothing
  from 14:00, a wall.
- `tests/catalogWorker.test.js`: 08:00 morning alone, 06:10 night then morning, switched off, `CATALOG_DAY_REFRESH_ALL`
  passed through.
- `tests/harvestSchedule.test.js`: the desk's "next run" follows `CATALOG_DAY_REFRESH_ALL`.
- `tests/regularPriceDeadlock.test.js`: the writer's shape (lock first, every statement through `exec`).
