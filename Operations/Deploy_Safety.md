# Deploy safety: what a backend deploy can cut, and the gate before one

**2026-12-07.** Maxim asked: *"if you can merge then do it if there is no harvest or any user data loss, this is a fear i
have, we should have a validator before deployments or disable the railway auto deploy and it should be done by night
only. if a user is creating an account or scanning a receipt is there any risk the flow is lost?"*

## What a deploy does today (measured on the 2026-12-07 15:37 Toronto deploy, `00db50e`)

1. A merge to `main` starts a Railway build. The new container boots, and Railway polls `/health` until it answers 2xx.
   Only then does traffic move to it.
2. The old container gets `SIGTERM`. Ours starts draining (`createGracefulShutdown`, `lib/processSafety.js`).
3. **Railway kills it after `RAILWAY_DEPLOYMENT_DRAINING_SECONDS`, whose default is 0** (Railway docs: *"The SIGTERM to
   SIGKILL buffer time … its default value is 0"*). That variable is **not set** on the API service, so the drain we
   wrote never gets time to run. Any request still running on the old container at the switch is cut.

Production on that deploy: every scheduled job before and after it read `ok` (`job_runs`). No savings harvest was
running. The last receipt was written an hour earlier. Nothing was lost.

## What can be cut, and what protects it

| Flow | If its request is cut mid-way | Protection |
|---|---|---|
| Scanning a receipt | The phone keeps the receipt (client id) and marks it `syncPending`. | It is retried on the next push, and the server merges by the client id, so a retry never duplicates it (`syncService`, `retryPendingReceiptSyncs`). |
| Creating an account / signing in | The shopper sees an error and taps again. | `usersRepo.upsertFromOAuth`: an insert that does nothing when the account already exists (`onConflictDoNothing` on `sub`). A retry never duplicates the account and never loses data. |
| An AI receipt read (Gemini) | That one read fails, and the shopper's reading stays the phone's. | The read can be redone. A cut read is the one real annoyance: it can take 10–30 s, and with a 0 s drain it is cut. |
| Catalogue harvest (worker) | The batch being read is lost. Earlier batches are committed. | Its stop signal saves the batch on `SIGTERM`, if Railway leaves time (set the worker's drain to 60 s). The killed run is re-run (`Infrastructure_Cost_Rules.md` rule 3). |
| In-process jobs (savings, sweeps, pushes) | The run stops. | Each is idempotent per run and re-runs on its next tick. |

## The changes (Priceback PR "deploy safety …")

- **`/health` → `deploy`** (additive): `{ safe, inFlightRequests, runningJobs, harvestRunning, backupRunning }`.
  `safe` means no request is in flight (other than the health check), no scheduled job is running in this process, and
  neither the catalogue harvest nor the backup holds its lock (on any service).
- **Drain for as long as Railway allows:** `SHUTDOWN_DRAIN_MS` is `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` less 5 s, or 10 s
  when it is not set.
- **`npm run deploy:check`** (`scripts/deployCheck.js`), the validator. Fatal, in order:
  1. clean tree at `origin/main`;
  2. the night window, 01:00–05:00 Toronto (`--now` for a hotfix, said in the output);
  3. every migration added since the live commit is confirmed applied (`--migrations-applied`);
  4. production healthy and quiet: two `deploy.safe` readings in a row, waited for up to 10 minutes.

  With `--deploy` it then pushes `origin/main` to the **`production`** branch.

## Maxim's settings to finish it (Railway dashboard, not code)

1. **API service → Settings → Source → Branch: `production`** (today: `main`). After that a merge to `main` deploys
   nothing. Only `deploy:check --deploy` does, at night, when production is quiet. The web sites (Cloudflare) still
   deploy from `main`, which is safe: they are static.
2. **Variables: `RAILWAY_DEPLOYMENT_DRAINING_SECONDS=60`** on the API service and the catalogue worker. Changing a
   variable redeploys the service, so set it at night.
3. Then the standing rule in `CLAUDE.md` ("Railway deploys the backend to production from `main`") becomes "merged to
   `main`, deployed at night by `npm run deploy:check -- --deploy`".

**Update 2026-12-18: app-only merges NO LONGER redeploy.** Railway's deployment list marks them `SKIPPED`: Priceback
#946 (`app.json` + a test) at 14:58 and #944 (`src/` + tests) at 15:08 left production on `bec2ffdf`; #949 (touches
`backend/`) deployed at 15:13 (`11e83a71`). The 2026-12-16 20:55 app-only merges were `SKIPPED` too, so a watch-path
filter is set on the service in the Railway dashboard (`backend/railway.json` still has none). Read
`railway deployment list` to confirm before relying on it. So: an app-only PR merges any time; a PR touching
`backend/` still needs `deploy.safe` (and the night window unless Maxim says otherwise). The paragraph below is the
2026-12-11 state, kept for history.

**(2026-12-11) Until setting 1 is made, every merge to `main` redeploys the API, app-only merges included** (measured 2026-12-11:
Priceback #910 changed only `src/` and `__tests__/` and still restarted production; `backend/railway.json` has no
`watchPatterns`). A restart also empties the API's in-memory caches: the warehouse price lists (about 80) are rebuilt
by the warm-up (`Technical/Warehouse_Price_List_Cache.md`). A narrower stopgap, if setting 1 waits: `watchPatterns`
limited to `backend/**` (the shared rules are mirrored into `backend/shared`), checked once on a docs-only merge.

**Measured 2026-12-18: the night window is often fully taken by the catalogue harvest.** From `catalog_runs`, the
harvest covered 01:00-05:00 Toronto from end to end on Dec 13, 14 and 16 (no gap). On Dec 15, 17 and 18 it ended
at 03:46-03:49, leaving about 70 minutes. The next batch starts about 06:00. So "night window + `deploy.safe`" leaves
about one hour on half the nights and none on the others, and two merges in a row need two quiet deploys. Setting 1
removes the problem for app-only merges (`src/`, `app.json`, tests). Until it is made, they queue for a night like
Dec 15, 17 or 18. Priceback #944 and #946 (both app-only) waited this way from 12-16.

## 2026-12-20: the API and the catalogue worker deploy apart (Priceback #961)

**Asked (Maxim, 2026-12-20):** *"find a way to split the deployment so we can deploy whenever we want without cutting the
harvest … also the configuration of railway"*. That day four backend PRs waited from 08:30 to past 19:00 for the
harvest to end.

**Why the harvest blocked every merge.** It already ran in its own service, `priceback-catalog-worker`. But that
service deployed from `main`, and its watch paths (`lib/**`, `repos/**`, `db/**` …) matched almost every backend merge,
so a merge replaced it mid-run. The API's gate therefore waited for the harvest locks.

**The split:**
- **Railway:** the worker's deployment trigger (`9da0dcfd-…`) changes branch from `main` to **`worker-production`**,
  through Railway's API: `deploymentTriggerUpdate(id, input: { branch })`. The branch was created at the commit the
  worker ran (`4f289859`). The API service (`Priceback`, trigger `2e604644-…`) stays on `main`. A merge to `main` now
  redeploys the API only. The worker's watch paths stay, but only filter pushes to its own branch.
- **`/health` → `deploy`** (`lib/deployState.deployVerdict`):
  - `safe` is about the API only: no request in flight, no scheduled job here, no backup (it runs in the API).
  - New `workerSafe`: no harvest lock is held, night (`catalogue_harvest`) or day (`catalogue_day`).
  - A lock the database cannot read is never safe.
- **`npm run deploy:check`** waits for `safe` only. It says when `main` has code the worker loads but does not run yet.
- **`npm run deploy:worker`** (`scripts/deployWorker.js`) is the only thing that moves `worker-production`:
  1. It lists the worker files that changed: the require graph from `workers/catalog.js`, lazy requires included,
     156 files, plus `package*.json`, `certs/` and `data/`.
  2. It waits for two `workerSafe` readings.
  3. With `--deploy`, it pushes `origin/main` to `worker-production`.

  The worker is a cron every 5 minutes, so its next start runs the new code. The harvest is idle every day from about
  14:00 to 23:00 Toronto.

**Rules after the split:**
- A backend merge needs `deploy.safe` only, at any hour.
- Worker code ships with `deploy:worker`, in a harvest-idle window, the same day or the next.
- Migrations stay additive and go first, so a worker running older code keeps working.

**Rollback:** set the worker's trigger back to `main` (same API call), then revert #961.

