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
- **Steps 1–5 are coded** (Priceback PR `feat/catalogue-worker-lock`): `lib/harvestLock.js`, the API reading it (`_nightBusy`),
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

## Option A trial: the nights
`CATALOG_NIGHT_ENABLED` was turned on in prod on 2026-11-29 at 02:02 Toronto (Maxim). Read `catalog_runs` each morning: did every shard
finish, any `blocked`, and did the held jobs replay at 07:05?

| Night | Start → end | Weekly sources (the tick) | Shards | Held jobs | Notes |
|---|---|---|---|---|---|
| 1 (11-28 → 29) | 02:10 → 07:04 (294 min, ok) | BC Same-Day weekly success (72 min, a retry), costco.ca + BC web success | QC success (22 wh, 176 min); ON partial (27 wh, stopped before 1263); BC fill partial (7 wh, from 06:24) | Priority + price sweep held, both replayed 07:05; lock free after | Started at 02:10 (switch flipped then). The Same-Day Costco weekly (00:35) was killed by the 01:51 deploy (#801), abandoned at 07:35 by the tick. **Bug found: a shard a deploy killed was skipped forever** (shards are `enabled = false`, so the tick never abandoned their rows) → Priceback #802. |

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

## After it
- Savings harvest worker (`workers/savings.js`, the hourly probe 06–20 as a cron `5 11-1 * * *` UTC, the full run when the probe sees
  something new), same lock pattern under `samedaySession`.
- Price-sweep worker (`workers/sweep.js`), the daily sweep + the priority checks.
- More catalogue shards at once (per warehouse for ON / QC / BC), under the shared request budget (`Parallel_Catalogue_Harvest.md` §3.3).
