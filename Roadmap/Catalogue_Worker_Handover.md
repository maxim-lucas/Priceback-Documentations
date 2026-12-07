# Catalogue harvest on its own worker — handover for the next session

Written 2026-11-28 (Maxim: *"document the move the catalogue to a worker in the roadmap so a next session can do it"*). Background, measurements
and the cost estimate: `Roadmap/Parallel_Catalogue_Harvest.md` §5 (window, holds, workers, §5.5 cost). Read that first.

## Where things stand
- **Option A is shipped, OFF** (Priceback #785 → `main` #786): `jobs/nightCatalog.run` inside the API process, started by a `*/10` cron in
  `server.js`, switch `CATALOG_NIGHT_ENABLED` (admin flag), `CATALOG_NIGHT_WORKERS` (2, max 3). While it runs the API holds what competes
  with in-process flags (`_nightCatalogRunning`, `_sameDayBusy`, the sweep schedulers' `hold`).
- **Turn Option A on first, for at least one week**, and read `catalog_runs` every morning (did every province finish? any `blocked`?) and
  `railway usage` (the bill delta). The worker move is worth it only after A proves the shards.

## Progress (2026-11-29)
- **Steps 1–5 are coded and merged** (Priceback #800). **Step 6 is done** (the Railway service, below, 2026-11-29): `lib/harvestLock.js`, the API reading it (`_nightBusy`),
  `workers/catalog.js`, `CATALOG_NIGHT_IN_WORKER` (off), tests. Nothing changes in prod while `CATALOG_NIGHT_ENABLED` is off.
- **Option A has not started its week:** prod `CATALOG_NIGHT_ENABLED` was still `false` on 2026-11-29. Steps 6–8 wait for that week.
- **The pooler question is answered (measured 2026-11-29, dev, `aws-1-ca-central-1.pooler.supabase.com:5432`):** a session advisory
  lock taken on one client is seen `granted` in `pg_locks` from the pool, a second `pg_try_advisory_lock` is refused, the lock is still
  held 5 s later and is free after release. So no `harvest_locks` table is needed. `isHeld` reads `pg_locks` and never takes the lock
  (a reader can never make the real run's acquire fail). The holder pings its own connection every 4 min so an idle pooler session is
  not cut. `tests/harvestLockDb.test.js` keeps proving it on a test key.
- **What was decided along the way:**
  - The lock **fails closed** for the harvest: a lock that cannot even be tried skips the night (`lock_unavailable`). It never risks
    two runs. (The suite's `runLock` fails open; that is a different trade.)
  - The API reads the lock **every 30 s, only while it can matter**: `CATALOG_NIGHT_ENABLED` on and inside the night window, or the
    last reading said held. That is ~960 `pg_locks` reads a night and none by day. An unreadable answer keeps the last one, so a
    blip never lifts a hold.
  - **The worker ignores `CATALOG_NIGHT_IN_WORKER`.** It runs whenever `CATALOG_NIGHT_ENABLED` is on, so its first night can be
    watched while the API still runs too; the lock lets only one of them through. The switch only stops the API's own cron.
  - The worker obeys `lib/schedulerGate` like every scheduled job: non-production exits 0 (`scheduler_off:not_production`).
  - The alert email moved to `lib/alertMailer.js` (one definition); `server.js`'s `sendBudgetAlert` is now a wrapper that keeps the
    Resend counter for `/health`.
  - **Railway schedule:** `0 3,4 * * *` (both DST offsets). The off-hour start exits on the window, and a second start inside the
    window finds the lock held. Coverage now measures `workers/**`.

## Step 6 done: the worker service exists (2026-11-29, Maxim: *"if we have some buffer in the 5$ cap i would prefer we implement the 2nd worker now"*)

**The budget, measured 2026-11-29 ~13:40 Toronto (`railway usage --json`):** the billing period is **Nov 8 → Dec 8** (20:42 UTC),
not the calendar month. Used $2.52 (memory $2.15, egress $0.32, CPU $0.05), Railway's estimate $3.64, hard limit $10, no soft limit.
Room under $5: **~$1.36**.

**What the harvest costs in memory (`railway metrics --memory`, API service):** day before the trial (11-28 12:00 → 11-29 06:00 UTC)
avg 190 MB / max 432 MB; during night 1 inside the API (07:10 → 12:05 UTC) avg **417 MB** / max 587 MB; the API then stayed high
(last 6 h at 13:40 Toronto: avg 291 MB, max 1018 MB, 874 MB at the time of reading). So the harvest adds ~230 MB while it runs, and
the API process does not give all of it back afterwards. Moved to the worker, that memory is billed only while the worker runs.
Estimate: worker ~0.3 GB × ~8 h a night ≈ **$1.00 / month** (≈ $0.03 a night), about **$0.30 for the 9 nights left in this period**
→ this period ≈ $3.95. Re-read `railway usage` after a week (step 7).

**The service** (project Priceback-App, environment production):

| Setting | Value |
|---|---|
| name / id | `priceback-catalog-worker` / `79015cdd-1f6b-4b90-8fe9-6a76e467eee3` (instance `17ddcf96-…`) |
| source | `maxim-lucas/Priceback`, `main`, root `/backend`, watch paths `/backend/**` |
| start | `node workers/catalog.js` (no `npm start`: `backend/shared` is committed, the prestart sync is not needed) |
| cron | `0 3,4 * * *` UTC, restart policy `NEVER`, no healthcheck, no public domain, us-east4 × 1 |
| variables | **references** to the API's (`${{Priceback.X}}`), never copies: `DATABASE_URL`, `USE_DB`, `NODE_ENV`, `ALERT_EMAIL`, `ALERT_FROM`, `RESEND_API_KEY`, `OBJECT_STORE`, `R2_*`; plus `DB_POOL_MAX=5` (3 at creation, 5 the same day: the session pooler's 15 is shared with the API's 5). A rotated secret on the API reaches the worker by itself. |

**Proof:** first deploy `dbeea953` SUCCESS (13:46 Toronto); one run triggered by hand at ~13:50 Toronto logged
`[catalog:worker] outside_window` and the container stopped (exit 0). The DB, the lock and the night run itself are proven only by
the first night.

**How it was set up (traps):**
- **Create the service empty, configure it, connect the repo last.** A service connected first deploys with Railpack's default
  (`npm start` = `node server.js`) and would have run a second API on production with every cron on (`RAILWAY_ENVIRONMENT_NAME` is
  `production`).
- **`railway environment edit --service-config <svc> <path> <value>` (CLI 5.26.0) answered "No changes to apply" for every key**,
  with the name or the id, staged or not, from Bash or PowerShell. Railway's GraphQL API did it (`https://backboard.railway.com/graphql/v2`,
  the CLI's own token from `~/.railway/config.json`): `serviceInstanceUpdate(serviceId, environmentId, input: { rootDirectory,
  startCommand, cronSchedule, restartPolicyType, watchPatterns, multiRegionConfig })`, `variableCollectionUpsert({ …, skipDeploys: true })`,
  then `railway service source connect`. A manual run: `deploymentInstanceExecutionCreate(input: { serviceInstanceId })`.
- **New services cannot use config-as-code** (`railway.json`), so the worker never reads `backend/railway.json` (which would start
  `server.js` with a healthcheck). Its settings live on the service.

**Done (Maxim's go, 2026-11-29 ~14:15 Toronto): the API no longer depends on `backend/railway.json`.** Railway is retiring config-as-code
and its docs disagree on the date (the IaC guide: files "stop being read on December 1, 2026"; the config-as-code page: "until
2027-01-01"). The API's own service settings had no healthcheck and **multi-region = asia-southeast1 × 1**; only the file pinned it to
us-east4. Copied into the service settings by `serviceInstanceUpdate`: start `node server.js`, healthcheck `/health` 30 s, ON_FAILURE × 10,
us-east4 × 1, asia null. No redeploy was triggered (same deployment `2be8e7f5`). The file stays in the repo until Railway stops reading it;
when it is removed, nothing changes.

**`CATALOG_NIGHT_IN_WORKER` is on, for good (Maxim, 2026-11-29: *"make the catalogue night in worker set on always from now on"*).** Prod row
set at 19:21 UTC; the code default is `true` since Priceback #804 (`7aa53819`), so a missing row keeps it on. The worker runs the night
from 2026-11-29 → 30; the API's `*/10` cron is the rollback only (flag off: the API takes the night within 10 min; pause the worker's cron).

**Database connections: 60 is Postgres, 15 is the pooler (measured 2026-11-29).** `max_connections` = 60 on dev and prod
(`SUPABASE_MAX_CONNECTIONS` set to 60 in the prod row and the default; `/health` compares it to `pg_stat_activity`, which counts every
backend, Supabase's own included: 18 on prod at 14:00). The app connects through the **session pooler** (5432), whose **pool_size is 15**:
on dev, 12 extra clients got in and the 13th got `EMAXCONNSESSION … max clients are limited to pool_size: 15`. So the app's real ceiling is
still 15, shared by the API's pool (5, ×2 during a deploy's overlap) and the worker's (`DB_POOL_MAX=5`: the lock's connection, up to 3 shard
sessions, the tick). The worker runs only at night, when nothing deploys, so the overlap never meets it. 

**Prod pooler raised to 48 (Maxim, 2026-11-29 ~14:30 Toronto; dev stays 15).** Re-measured: on prod, 30 extra clients opened with none
refused (39 client backends at the peak, held 0.3 s; not pushed to 48 so shoppers were never crowded out); on dev, still 12 then
`pool_size: 15`. Adjusted as Railway variables (not code, so dev and CI keep 5 and 3): **API `DB_POOL_MAX=10`, worker `DB_POOL_MAX=8`**.
Worst case 2 × 10 (a deploy's overlap) + 8 = **28 of 48**. Comments and the config description: Priceback #805 (`e4293760`).
`CATALOG_NIGHT_WORKERS` stays 2: it is Same-Day's tolerance, not the database's. It goes to 3 after a clean night (0 blocks, §5.3 of
`Parallel_Catalogue_Harvest.md`).

**"Max client connections 200" (Supabase settings, fixed by the Nano compute) is not a limit on shoppers.** Phones never connect to
the database; they call the API over HTTPS. Only the API (10) and the worker (8) are database clients. A request borrows one of the API's
connections for a few milliseconds, so 10 connections serve hundreds of requests a second. The 200 caps the processes connected to the
pooler at once (we use at most 18); in session mode the binding number is the pool size (48). If the shopper load ever needs more, the
levers are a bigger API pool (up to ~20 under 48), then a bigger compute (more `max_connections`), never one connection per shopper.

**Surveillance:** two checks scheduled from the Claude session (session-only: they fire only while that session stays open): 23:17 Toronto
on 2026-11-29 (the worker started, holds the lock, the API did not run) and 07:23 every morning until 2026-12-06 (the night's
`catalog_runs`, the worker's logs and memory, the API's memory, `railway usage`, a row in the table below).

## Option A trial: the nights
`CATALOG_NIGHT_ENABLED` was turned on in prod on 2026-11-29 at 02:02 Toronto (Maxim). Read `catalog_runs` each morning: did every shard
finish, any `blocked`, and did the held jobs replay at 07:05?

| Night | Start → end | Weekly sources (the tick) | Shards | Held jobs | Notes |
|---|---|---|---|---|---|
| 1 (11-28 → 29) | 02:10 → 07:04 (294 min, ok) | BC Same-Day weekly success (72 min, a retry), costco.ca + BC web success | QC success (22 wh, 176 min); ON partial (27 wh, stopped before 1263); BC fill partial (7 wh, from 06:24) | Priority + price sweep held, both replayed 07:05; lock free after | Started at 02:10 (switch flipped then). The Same-Day Costco weekly (00:35) was killed by the 01:51 deploy (#801), abandoned at 07:35 by the tick. **Bug found: a shard a deploy killed was skipped forever** (shards are `enabled = false`, so the tick never abandoned their rows) → Priceback #802. |
| 2 (11-29 → 30), **first worker night** | 23:05 → 06:12 (worker cron 04:00 UTC; 03:00 UTC was outside the window); lock free after, nothing left running | none due | 8 of 11 success: BC fill (59 min), NB (24), BC (110), SK (25), MB (23), NL (9), PE (0.1), QC (178). **ON failed after 316 min** (deadlock at its last write, 04:20:52). **AB, NS failed at once** (`no_session`: Same-Day issued no guest cookie). None blocked. | Priority + price sweep held, replayed 06:13 when the lock freed; savings 07:05, tick 07:35, no errors | The API did not run the night (no `catalog:night` line). Worker memory avg 392 MB / max 651 MB; API avg 222 MB / max 448 MB. Backup still at 23:10 (inside the window; #806 moves it). Usage $2.69, estimate $3.81. **Bug found: deadlock between two shards** — see below. |

**Night 2's deadlock (2026-11-30).** The second cleanup in `productCatalogRepo` (the DELETE at the end of the regular-price write
that removes warehouse rows equal to their province row, `USING priceback.product_regular_prices pr`) has **no province filter**:
QC's write locks warehouse rows of every province for the chunk's SKUs, ON included. ON's province write (the `WITH gone AS (DELETE …)`
just before it) took the same rows in another order, Postgres found a deadlock (process 2900917 ↔ 2895028, `product_regular_prices`)
and killed ON's transaction, 5 h 16 into its read. It never showed on night 1 because ON and QC never wrote at the same minute.
**Fixed in Priceback #808 (merged 2026-11-30 09:48 Toronto, deployed to the API and the worker):** that DELETE touches only the
(product, province) pairs its chunk wrote, and every statement of `writeRegularPrices` (each its own transaction) runs again when
Postgres picks it as a deadlock's victim (3 tries, 250–750 ms apart; `[catalog] deadlock on a regular-price write` in the log).
Two shards (different provinces) no longer lock the same rows. Night 3 (11-30 → 12-01) is the first night with it; the decision to
go to 3 workers waits for one clean night on it. Before the fix, `CATALOG_NIGHT_WORKERS=1` was the stopgap, and the
workers stay at 2, not 3.

**A sequencer ("worker maestro") for the jobs? (Maxim's idea, 2026-11-30).** The question: one process that orders every workflow
so none collide. What we have is already a small sequencer, kept inside Postgres so it needs no extra service: the advisory locks
(`lib/harvestLock`: `catalogue_harvest`, `db_backup`) say who runs, and the API's `sweepScheduler` hold parks what competes and
replays it after. A separate maestro service would add a process that can itself be down or deployed mid-night (and its cost),
and it would not stop a deadlock inside the database any better than a lock does. The order to grow it in:
1. **Writers never share rows** (done, #808): a write touches only what it wrote.
2. **A deadlock victim runs again** (done, #808): Postgres's own advice, cheap, covers the writers that still meet in one province.
3. **If a collision shows again:** a `catalogue_write` lane, a transaction-scoped advisory lock taken only around the write of a
   shard (and of the savings harvest's price write). Reads stay parallel (the slow part, hours of Same-Day); writes (seconds)
   queue one at a time. It is the maestro's benefit with no new service.
4. **At T1 (scaling plan §5):** one schedule table for every job with its Toronto time, its lock and what it holds, read by the ops
   worker. That is the maestro, built when the jobs leave the API process.

**What a full night should do:** 23:00 start; ON (~330 min) and QC (~180 min) first, the other 9 shards after QC on the second
session. Oldest good run first, so ON (partial on night 1) leads night 2.

**Do not deploy between 23:00 and 07:00.** A deploy kills the night run. #802 makes the next start (≤ 10 min later) abandon and re-read
the killed shard; its warehouses already saved stay saved, but the shard reads from the start again. Merge night-time PRs after 07:00 (and after the 08:05 savings run).

## Goal
The API process serves shoppers only. The catalogue night run moves to a separate Railway service that starts at 23:00 Toronto, runs, and
exits, so it is billed only while it runs (estimate ~$1/month, §5.5). Then the savings harvest, then the sweep, one at a time.

## Steps (one PR, then the Railway setup)
1. **A cross-process lock.** In-process flags cannot see another service. Add `lib/harvestLock.js` on a Postgres advisory lock (the pattern
   of `backend/scripts/runLock.js`): `acquire("catalogue_harvest")` / `release`, plus `isHeld("catalogue_harvest")` (a
   `pg_try_advisory_lock` + immediate unlock, or a `harvest_locks` row with a heartbeat if session locks do not survive the pooler; **test this
   against the 5432 session pooler first**). `nightCatalog.run` takes it at start and drops it at the end.
2. **The API reads the lock, not its flag.** `_nightHold` and `_sameDayBusy` in `server.js` ask `harvestLock.isHeld` (cached ~30 s), so a
   run in the worker holds the sweeps and the hourly ticks exactly as a run in the API does today.
3. **The entry point.** `backend/workers/catalog.js`: load config (`configService.load`), check `CATALOG_NIGHT_ENABLED` and
   `nightWindow().canStart`, run `nightCatalog.run`, close the pool, `process.exit(0)`. It never starts the HTTP server or `server.js`'s crons.
   A thrown error exits 1 (Railway shows the run failed; the next night retries).
4. **One switch decides where it runs.** `CATALOG_NIGHT_IN_WORKER` (ops flag, default false): when true, the API's `*/10` night cron does
   nothing, so the two never both run. Flip it only after the worker's first good night.
5. **Tests:** the lock (acquire/held/release; a second acquire fails), the API hold reading the lock, the worker entry exiting 0 outside the
   window and when off, `ciParity` / `ciTriggerPolicy` untouched.
6. **Railway (Maxim's account, confirm before creating anything billed):** in the same project and environment, a new service from the
   same repo, root `backend`, start command `node workers/catalog.js`, **Cron Schedule `0 4 * * *` (04:00 UTC = 23:00 Toronto in winter;
   03:00 UTC in summer: one schedule cannot follow DST, so use `0 3 * * *` and let `nightWindow` refuse the hour before 23:00 by exiting,
   or schedule both `0 3,4 * * *`; the lock prevents a double run)**, the same variables as the API (`DATABASE_URL`, config keys) and no
   public domain. Memory limit low (512 MB).
7. **Measure** one week: `railway usage --json` before / after, the worker's minutes per night, the API's memory before / after. Keep it only
   if the projected bill stays under $5 with a margin; alarm at $4.50 (`sendBudgetAlert`).
8. **Rollback:** set `CATALOG_NIGHT_IN_WORKER=false` (the API runs the night again) and pause the worker's cron in Railway. Nothing else
   changes: same code, same tables.

## The backup no longer runs inside the night (2026-11-30)
Surveillance check #1 found the nightly backup (04:10 UTC = 23:10 Toronto) running beside the night's first shards. Maxim: back it up 5
minutes before the night, and have the night wait for a flag (*"if the backup is done he starts if not he retries 5 mins later until the
flag clear"*). Priceback #806: 22:55 Toronto, flag `db_backup`, `nightCatalog.waitForBackup`. What is left: `Roadmap/Scaling_Plan_By_User_Count.md` §11.

## After it
- Savings harvest worker (`workers/savings.js`, the hourly probe 06–20 as a cron `5 11-1 * * *` UTC, the full run when the probe sees
  something new), same lock pattern under `samedaySession`.
- Price-sweep worker (`workers/sweep.js`), the daily sweep + the priority checks.
- More catalogue shards at once (per warehouse for ON / QC / BC), under the shared request budget (`Parallel_Catalogue_Harvest.md` §3.3).

## Nights 3 → 6 (read 2026-12-03, 23:05 Toronto)

- 11-30 → 12-01: 10 of 11 shards success (ON 321 min, AB 147, BC 111…), SK failed `no_session` in 3 s; QC partial.
- 12-01 → 02 and 12-02 → 03: ON and QC abandoned again and again: night-time deploys killed the worker (runs 133–143).
  12-03: QC success, ON and AB partial.
- **`no_session` (AB, NS, SK on 11-30 and 12-01):** Same-Day answered with no guest cookie right after the shard before
  finished, three tries in 3 s. Priceback #845: five tries over ~3.5 min (`SamedayClient.sessionWaitsMs`).
- **Workers stay at 2**: no clean night yet since the deadlock fix (#808), because deploys cut them. The rule stands:
  merge a backend PR after 07:00 Toronto. Owed: a killed shard re-reads from its first warehouse; resuming from the
  warehouses already read is the checkpoint of `Parallel_Catalogue_Harvest.md` §3.1, not built.

## Night 7 (12-03 → 04) and the fix: every warehouse, every night (2026-12-04)

**Asked (Maxim, 2026-12-04):** *"Toronto warehouse has almost no stock updates at all, i want at least for every store
all the main grocery items … every single item in every warehouse with all prices, this should be updated as much as
possible even daily."*

**What prod showed (read 2026-12-04 11:24 Toronto):**
- The night started 23:01 (ON + AB, 2 workers) and read 12 warehouses each, then stopped at **00:34**: the
  `priceback-catalog-worker` service was **redeployed** by the merge of #845 to `main` (deployment `30ca50a8`, 00:34:05).
  A Railway cron service whose container is replaced does not start again until its next scheduled time (`0 3,4 * * *`):
  the rest of the night read nothing. ON's and AB's run rows stayed `running`.
- 12-02 → 03 lost four ON runs the same way.
- Every restart read ON from its lowest warehouse code (`locationOrder`), so ON's newest warehouses were never read:
  **1591 Oshawa N, 1619 London S, 1655 Toronto NW, 1667 Newmarket, 1669 Brantford** had 0 stock readings. Downsview
  (535) was 31 h old; Scarborough 537 and Thorncliffe Park 1316 about a day.
- The catalogue itself covers the grocery departments. Downsview (535) had **2,876 items in stock**: Pantry 246, Deli &
  Dairy 225, Snacks & Candy 210, Meat & Seafood 164, Household 120, Frozen 117, Bakery 112, Beverages 110, Produce 86,
  Pets 19. That matches the in-store shop (2,654 items measured on 11-21 at 540). The gap was reading, not listing.
- Two gaps that remain: products with no department (11,960 on file, 352 of them in stock at 535), and "Cleaning &
  Laundry" holding 4 products (Same-Day files most cleaning products under Household). The departments source
  (`sameday_costco_departments`) last ran 11-26 and is disabled.

**The fix (Priceback `fix/catalog-night-every-warehouse`):**
1. **Stalest warehouse first.** A fill shard reads its province's warehouses by the age of their last reading
   (`samedayCatalogSource.stalestFirst`, ages from `warehouseStockRepo.typicalReadByWarehouse`: the MEDIAN `read_at` of
   the warehouse's rows, so the 13:45 UTC watched read of ~100 items never makes a warehouse look fresh). Never read
   first. A killed shard goes on where it stopped the next time it starts. Query: 0.7 s on prod (618k rows), once per shard.
2. **A night can restart.** A shard already read tonight (success, or partial with no "stopped" warehouse, since 23:00
   Toronto: `nightCatalog.doneTonight`) is skipped, so the worker can start every hour of the window and a deploy costs
   at most an hour.
3. **Longest shard first** (Maxim: *"what if we have 2 workers for these 2 main provinces and when they finish every
   worker start another province"*). `orderShards` sorts by the last **good** run's length (a run a deploy killed after 5
   minutes says nothing of ON's 5 h 20): ON and QC take the two workers at 23:00, whoever finishes takes the next
   longest. Splitting ON (asked as an idea) is not needed: ON's last whole read was 5 h 20 inside a 7.5 h start window,
   and a started shard reads to its end. It stays the fallback if ON measures past the window.

**Settings to change with it (Maxim's go-ahead, production):**
- Worker cron `0 3,4 * * *` → **`0 3-11 * * *`** (UTC; every hour 23:00 → 06:00 Toronto in winter, 23:00 → 07:00 in
  summer). A start finding the lock held, or nothing left, exits in seconds. A start after 06:30 Toronto exits on the window.
- `CATALOG_NIGHT_WORKERS` 2 → **3** (ON, QC and the rest in parallel from 23:00; ~5 h 20 for the whole country if no
  deploy cuts it).
- Optional: the worker service's watch paths, so a merge that touches no worker code does not redeploy it at night.

**Cost:** no new request: the same reads, in another order. Measured: ≈ 320 Same-Day requests a warehouse (ON 12-01:
14,446 for its warehouses, in store and delivery), so a whole night is ≈ 40k requests, as the fills always were. Hourly
starts that find nothing to do exit in seconds (runtime only). Railway: the worker runs ≈ 5–6 h a night as before.

## Stop-and-save rule, run-now in the worker (2026-12-04, Priceback #848)

**Rule (Maxim, 2026-12-04):** *"if there is any impact and they become slower cut the job but the worker should save
anything he has before he stops always (this is a rule)."*

- **One stop rule, `lib/harvestStop`.** A read stops when `CATALOG_HARVEST_STOP` is on (app_config, read from the
  database at most every 30 s) or when the process gets SIGTERM (a deploy). It stops at its **next batch of 50
  products**, after writing every price and stock reading it holds, and the run ends `partial` with a `stopped` failure.
  The next run reads the stalest warehouses first, so it goes on where this one stopped.
- **Only a read that saves as it goes gets the stop** (a prices run's checkpoints). A weekly full run holds its prices
  until its end and is never stopped this way.
- **While `CATALOG_HARVEST_STOP` is on, no night run and no run-now starts.** Turn it off to resume.
- **SIGTERM needs time to save:** the worker service has `RAILWAY_DEPLOYMENT_DRAINING_SECONDS=60`.
- **Run-now runs in the worker, never in the API:** `CATALOG_WORKER_RUN_NOW = { source, warehouses? }` in app_config.
  The worker runs it at its next start outside the night window, clearing it first (`{}` = no order: `app_config.value`
  is NOT NULL, and a `null` default would have failed the API's boot seeding; the dev-DB tests caught it).
  A Railway **cron** service does not run on a redeploy: start it with **Run now** in the Railway dashboard (Cron Runs),
  or it runs at the next scheduled start.
- **Departments source switched on** (`sameday_costco_departments`, weekly, Sunday 00:00 Toronto, inside the night window).

**Pending on 2026-12-04 afternoon:** a run-now order for Ontario's five never-read warehouses (1655, 1591, 1619, 1667,
1669) waits for a worker start. The API token of the Railway CLI may not trigger a cron run, and changing the schedule
from here was refused by the session's permissions; Maxim's "Run now" in the dashboard, or the 22:00 start, runs it.

## The orchestrator (2026-12-06): more sessions, Ontario and Québec first, a morning run

**Asked (Maxim, 2026-12-06 ~00:30):** more workers without a deadlock, through a sequencer or orchestrator; the harvest all
night and in the morning; Ontario and Québec first, then the rest; prices and stock daily; every worker named after what
it does. Built in Priceback `feat/catalog-orchestrator`; the runbook is `Operations/Catalogue_Harvest_Orchestrator.md`.

- Step 3 of the "worker maestro" plan above is built: **reads parallel, writes one at a time** (`lib/catalogWriteLane`: an
  in-process FIFO and a transaction-scoped advisory lock in every regular-price write, savings and import included).
- `CATALOG_NIGHT_WORKERS` is now a **session budget** for the whole run (6 by default, max 10); Ontario and Québec are
  split into up to 3 lanes each (several sessions reading one province's warehouses, stalest first), so the long pole
  drops from ~5 h 20 to ~1 h 50. One request budget for every session (`lib/requestPacer`, 240/min).
- **Morning run** 06:00 → 11:00 Toronto: what the night did not finish, then Ontario and Québec again. Holds nothing in
  the API, waits while the savings harvest runs.
- **Tonight (12-05 → 06):** runs 180–182 (ON, QC, AB) were stopped at 00:31 by the worker redeploy of Priceback #868's
  merge (and #869 at 00:34); every reading was saved, the 01:00 start goes on. Two Railway changes are proposed in the
  runbook: the cron through the morning (`0 3-15 * * *`) and narrower watch paths.

## The night of 2026-12-05 → 06: results (the last night on the old code)

Read on prod on 2026-12-06 at 08:38 Toronto. The orchestrator (Priceback #872) was not live yet: this night ran the
previous code (three workers, one session each).

| Run | Shard | Status | Toronto | Minutes | Requests |
|---|---|---|---|---|---|
| 180–182 | Ontario, Québec, Alberta prices & stock | partial (stopped by the 00:31 redeploy, every reading saved) | 23:00 → 00:31 | 91 each | 4,046 · 4,031 · 4,015 |
| 186 | costco.ca catalogue (weekly) | success | 00:45 → 00:50 | 5 | 404 |
| 187 | costcobusinesscentre.ca catalogue (weekly) | success | 00:50 → 00:51 | 1 | 94 |
| 188 | Ontario prices & stock | success | 00:51 → 06:19 | 328 | 14,525 |
| 189 | Alberta prices & stock | success | 00:51 → 03:21 | 151 | 6,903 |
| 190 | Québec prices & stock | success | 00:51 → 03:52 | 181 | 7,992 |
| 191 | British Columbia prices & stock | success | 03:21 → 05:15 | 113 | 5,088 |
| 192 | Business Centre prices & stock | success | 03:52 → 04:51 | 59 | 2,743 |
| 193–198 | Manitoba, Saskatchewan, New Brunswick, Nova Scotia, Newfoundland, PEI | success | 04:51 → 05:56 | 8–25 | 1,093 · 1,093 · 1,093 · 730 · 368 · 5 |
| 199 | costco.ca new products (discover, first night) | success | 05:48 → 07:25 | 96 | 9,003 |
| 200 | costcobusinesscentre.ca new products (discover, first night) | success | 05:56 → 07:27 | 92 | 9,002 |
| 201 | costco.ca product details | success | 06:19 → 06:51 | 32 | 3,000 |
| 183–185 | Same-Day catalogue, departments, Business Centre catalogue (weekly, Sunday) | **failed**: abandoned at 07:35, "still 'running' past the timeout (process restarted?)" | 00:35 / 00:40 → 07:35 | 414–420 | none recorded |

- **Every province was read.** 118 of the 119 warehouse rows got stock readings between 23:00 and 07:30 (980,038
  readings). The one left is a row with code 156 and the name "E", last read 2026-11-18: a stray row, to check.
- **Ontario is still the long pole:** 5 h 28 on one session (00:51 → 06:19), as measured before. The orchestrator's three
  lanes are what should bring it to about 1 h 50.
- **Same-Day fill requests this night:** about 53,700 (41,633 after the restart + 12,092 before the cut).
- **The weekly Same-Day reads failed at night and ran again the same day.** The API's 00:35 tick started runs 183–185.
  The 00:34 merge (#869) redeployed the API, and those runs never wrote a row again. They were abandoned at 07:35, the
  first tick after the night's hold. The tick's retry (`isRetryDue`, 2 h after a failed run) then read them again with
  no hand needed: 204 Same-Day catalogue 11:35 → 14:24 (9,233 requests, 102 new products), 205 departments 14:24 → 14:38
  (875), 206 Business Centre catalogue 14:38 → 15:30 (2,291, 13 new products). All three succeeded.
- **The 08:05 savings run** (savings_source_runs 386) ended at 08:42: success, 19 new savings, 3,997 prices.
- Priceback #872 (the orchestrator) and Priceback-Documentations #370 (its runbook) were merged after it, on 2026-12-06 in
  the morning. The first night on the orchestrator is 2026-12-06 → 07.

## The stale alert of 2026-12-06, and the settings Maxim approved (evening)

- **The alert** (09:00, "Catalogue harvest: 1 source(s) stale"): `sameday_costco_departments`, last good run
  2026-11-26T02:30Z. It was switched on again 12-04. Its first Sunday run (184) died with the API at 00:35, waited out the
  timeout until 07:35, and was read again at 11:35 (205, success): after the stale check. **Fix:** Priceback #875. A
  catalogue run beats a heartbeat every minute, a run with no beat for 15 minutes is a dead process's, and it is read again
  at the next tick (`Operations/Catalogue_Harvest_Orchestrator.md`, "A dead run is seen within 15 minutes").
- **Settings done** (Maxim: *"i approve all your waiting points if you think 6 is best do it"*):
  - `CATALOG_NIGHT_WORKERS` 3 → 6 on production (20:27 Toronto).
  - The worker's watch paths narrowed to what it loads (21 patterns).
  - The worker cron was already `*/5 * * * *`, so the proposed `0 3-15` was not needed.
  Details in the runbook's "Railway and production settings".
- **The Business Centre** (Maxim: *"BC always means Business centers"*) now follows Ontario and Québec on up to 3 lanes
  (Priceback #873).
