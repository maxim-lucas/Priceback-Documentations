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
| variables | **references** to the API's (`${{Priceback.X}}`), never copies: `DATABASE_URL`, `USE_DB`, `NODE_ENV`, `ALERT_EMAIL`, `ALERT_FROM`, `RESEND_API_KEY`, `OBJECT_STORE`, `R2_*`; plus `DB_POOL_MAX=3` (the 15-connection session pooler is shared). A rotated secret on the API reaches the worker by itself. |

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

**🔴 Open for Maxim: the API's `backend/railway.json` is being retired by Railway.** Railway's docs disagree on the date (the IaC guide:
files "stop being read on December 1, 2026"; the config-as-code page: existing files work "until 2027-01-01"). The API's own service
settings today: no start command (falls back to `npm start`, fine), **no healthcheck**, and **multi-region = asia-southeast1 × 1**. The file
is what pins it to **us-east4** with `/health` and 10 retries. If the file stops being read, the next deploy may move the API to Southeast
Asia (every query crosses the Pacific to ca-central-1) without a healthcheck. Fix: copy the file's values into the API's service settings
(us-east4 × 1, asia null, healthcheck `/health` 30 s, ON_FAILURE × 10). It is a production config change and may redeploy the API, so it
waits for Maxim's go, and happens in the day (not 23:00–07:00).

**First night (2026-11-29 → 30):** while `CATALOG_NIGHT_IN_WORKER` is off, the API's `*/10` cron fires at 23:00:00 and the worker's
container needs seconds to start, so the API will most likely take the lock and the worker will log `held_elsewhere` and exit. That
proves the worker's boot, config and lock read, not the run. To have the worker run the night, flip `CATALOG_NIGHT_IN_WORKER` on before
23:00 (Maxim's call). Rollback either way: the flag off (the API's cron takes the night within 10 min) and pause the worker's cron.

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
