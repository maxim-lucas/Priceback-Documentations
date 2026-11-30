# Scaling plan: 600 → 1,000 → 10,000 → 1,000,000 shoppers, with no downtime

**Asked by Maxim, 2026-11-29:** *"write the plan for the optimal configuration … how to adjust the architecture and how to scale the
app for every user counts, we have more than 600 users now, if we have 1000 users then 10000, …etc each layer with the requirements so
we can have our plan for the roadmap and never have a downtime with the real production users."*

Status: **plan.** Nothing here has been switched on. Every step that costs money or touches production is Maxim's go
(ground rule 6, infrastructure rule 5). The numbers in §1 were measured on production on 2026-11-29 (read-only). Vendor plan limits
and prices in §5 are list prices as of late 2026: re-check the vendor page before you buy.

Related: `Operations/Infrastructure_Cost_Rules.md` (the cost rules, how to measure the bill), `Technical/Backend_Performance.md` (pool,
latency, the levers), `Roadmap/Catalogue_Worker_Handover.md` + `Roadmap/Parallel_Catalogue_Harvest.md` (the worker split),
`Technical/Backend_Backward_Compatibility.md` (old builds), `Operations/Production_Emergency_Recovery.md` (backups, rollback).

---

## 0. How to use this page

1. **Tiers are by registered accounts**, because that is the number Maxim watches. The page converts that number to load with the
   ratios measured in §1b. When a ratio changes (more daily use, more scans per shopper), redo the table in §3, not the plan.
2. **Move by tripwire, not by headcount.** Each tier lists the signals that say "go" (§4 and §7). A tier's work starts when the
   **previous** tier is reached, because three of the steps need an app release, and an app release takes weeks to reach most phones
   (no OTA on the current EAS plan; `runtimeVersion` is `appVersion`).
3. **One step at a time, measured before and after**, with its rollback written down first. That is how every step stays without
   downtime (§6).

---

## 1. Where we are (production, measured 2026-11-29)

### 1a. The architecture today

```mermaid
flowchart LR
  P[Phones: iOS + Android<br/>many builds back to v2.8.3] -->|HTTPS| R[Railway API, us-east4<br/>node server.js, 1 replica<br/>28 node-cron jobs inside]
  R -->|session pooler 5432, pool 10| S[(Supabase Postgres 17<br/>ca-central-1, Pro org, Micro compute<br/>pooler pool_size 48)]
  W[Railway catalogue worker<br/>cron 23:00 Toronto, exits] -->|pool 8| S
  R --> V[Google Vision OCR]
  R --> G[Gemini: free key; paid key 402]
  R --> X[Expo push]
  R --> E[Resend email]
  R --> O[Cloudflare R2: photos, backups]
  P --> RC[RevenueCat / stores]
  RC -->|webhook| R
  R --> C[Costco sites: harvests]
```

| Layer | What runs | Measured |
|---|---|---|
| API | Railway service `Priceback`, 1 replica, us-east4, healthcheck `/health`, restart ON_FAILURE ×10 | CPU avg < 0.01 vCPU, max 0.04 (limit 8); memory avg 241 MB, max 1,017 MB (limit 8 GB); HTTP p50 117 ms, p95 244 ms, 0 % 5xx (`railway metrics`, last 12 h) |
| Jobs | 28 `cron.schedule` calls in `server.js`; the catalogue night run on its own worker since 2026-11-29 | the harvests are I/O wait, not CPU |
| Database | Supabase `Priceback-app`, Postgres 17.6, Micro (1 GB RAM, `shared_buffers` 256 MB, `max_connections` 60) | 329 MB; 16 backends, 8 of them ours; cache hit 99.9997 % (11-23) |
| Pools | API `DB_POOL_MAX=10`, worker `8`; session pooler `pool_size` 48 | worst case 2 × 10 (deploy overlap) + 8 = 28 of 48 |
| Photos + backups | R2, photos pruned (tags 30 d, receipts 7 d after delete), nightly JSON backup 04:10 UTC, 14 kept | |
| Supabase plan | **Pro** (org `vrpoqvuksexuputrkrow`, read from the API today) | `Production_Emergency_Recovery.md` still says Free (checked 2026-09-26). Pro includes daily backups kept 7 days |
| API host in the app | every build defaults to `https://priceback-production.up.railway.app` (`common.js`) | no custom domain: the host cannot change without an app release |

### 1b. Load per shopper (the ratios every projection below uses)

| Measure (last 30 days) | Value | Per registered account |
|---|---|---|
| Registered accounts (not deleting) | 625 | — |
| Signed up in the last 30 / 7 days | 318 / 44 | growth ≈ 6–10 a day |
| Seen in the app: 30 d / 7 d / 1 d (`users.app_seen_at`) | 449 / 177 / 40 | MAU 72 %, WAU 28 %, DAU 6 % |
| Receipts scanned | 350, peak day 26 | 0.56 / month |
| Vision OCR units, November (`kv_state.ocr_budget`) | **883 of the 1,000 soft line** | ≈ 1.4 / month |
| Gemini reads | ~9 / day (11-12), on the free key | ≈ 0.015 / day |
| Notifications written (`notification_history`) | 3,034 | ≈ 4.9 / month |
| Push-reachable accounts | 472 | 76 % |
| HTTP requests | ~1,000 in a 6 h evening window | ≈ 60–100 a day per daily shopper |
| Shopper activity by Toronto hour | dead 23:00 → 07:00, peak 10:00–19:00 | `Parallel_Catalogue_Harvest.md` §5.1 |

**What grows with shoppers and what does not.** Most of the 329 MB is the catalogue (`product_regular_prices` 124 MB,
`product_regular_price_history` 61 MB, `saving_warehouses` 22 MB, `savings` 19 MB). It grows with **products × warehouses × time**, not
with shoppers. The shopper tables are small: users, receipts, items, sessions, notifications and settings together are about 10 MB for
625 accounts (≈ 15–25 kB an account with indexes). `price_points` (34 MB, every receipt line is a price) is the one large table that
grows with shoppers.

**Watch the price history.** The first catalogue night wrote **148,412** rows to `product_regular_price_history` (2026-11-29), after
131 K / 91 K / 46 K on 11-22 → 11-24 and ~150 a day in between. That is the first fill at warehouse level. If it stays above ~5,000 a
night after the first week, a night is rewriting prices that did not change, and that alone would add ~600 MB a month: check it in the
morning checks of week 1 (`select date_trunc('day', held_to), count(*) … group by 1`).

---

## 2. The plan in one picture

| Tier | Accounts | What changes | Monthly infra (est.) |
|---|---|---|---|
| **T0** | now → 1,000 | Tripwires fixed: OCR budget, uptime monitor, custom API domain shipped in the next build, Railway limit | ~$40–50 |
| **T1** | 1,000 → 5,000 | **All jobs leave the API** (workers); budgets and limits move into Postgres; **API 2 replicas** (no single point of failure); Supabase Small | ~$70–110 |
| **T2** | 5,000 → 10,000 | Supabase Medium + PITR; paid Gemini; Resend and Sentry paid tiers; sweep becomes incremental; broadcast pushes in waves | ~$250–350 |
| **T3** | 10,000 → 50,000 | API behind Cloudflare; transaction pooler for the API; 3–4 replicas; Supabase Large/XL; read replica for admin and reports; Redis for counters | ~$500–900 |
| **T4** | 50,000 → 100,000 | On-device OCR first, Vision as fallback; table partitioning and retention; autoscaling API; on-call alerting | ~$1,200–2,000 |
| **T5** | 100,000 → 1,000,000 | Split services (API / receipts / sweeps / push), queue-based jobs, 2XL+ DB with replicas, DR rehearsed; a small ops team | ~$4,000–10,000 |

Revenue check: at today's ratio (10 active subscriptions in 625 accounts, 1.6 %), every tier's infra bill is a small fraction of its
subscription revenue. The most expensive single line from T3 on is OCR, not servers (§5).

---

## 3. Projected load per tier

Assumptions, conservative on purpose: MAU 72 % (measured), **DAU 15 %** (measured 6 %; planned higher as the app matures), 100 requests
per daily shopper, 10 % of a day's requests in the busiest hour, 0.6 receipts and 1.4 Vision units per account per month (measured).
A **push burst** is a push to every reachable shopper with 20 % opening within 5 minutes, ~15 requests per opening (bootstrap and the
screens behind it). Bursts, not the average, are what take an API down.

| Accounts | DAU | Peak hour req/s | Push burst req/s (unstaggered) | Receipts / day | Vision units / month | Gemini reads / day | DB connections needed (API) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 625 (today) | 40 (meas.) | ~0.1 | ~5 | 12 | 883 | 9 | 1–2 |
| 1,000 | 150 | 0.4 | 8 | 20 | 1,400 | 15 | 2 |
| 5,000 | 750 | 2 | 40 | 100 | 7,000 | 75 | 4 |
| 10,000 | 1,500 | 4 | 80 | 200 | 14,000 | 150 | 6 |
| 50,000 | 7,500 | 21 | 400 | 1,000 | 70,000 | 750 | 20 |
| 100,000 | 15,000 | 42 | 800 | 2,000 | 140,000 | 1,500 | 40 |
| 1,000,000 | 150,000 | 420 | 8,000 | 20,000 | 1,400,000 | 15,000 | 300+ (needs the transaction pooler) |

**What one API process can carry.** The CPU is idle; a request mostly waits on round trips to the database (~16 ms each, 2–15 per
route). A request holds a connection for ~30–60 ms, so a pool of 10 serves ~150–300 req/s, and a Node process is comfortable to roughly
that rate on our routes. So **one process covers the average up to ~100,000 accounts**; what it does not cover is a push burst from
~20,000 accounts up, and a crash at any size. That is why the first architecture step (T1) is about **availability** (two replicas),
not capacity, and why pushes go out in waves from T2.

---

## 4. What breaks first: the tripwires, ranked

These are the ways production can go down or degrade **before** the servers run out of capacity. Each has its fix in the tier where it
fires, and the earliest ones are T0 work.

| # | Tripwire | Fires at about | What shoppers see | Fix (tier) |
|---|---|---|---|---|
| 1 | **Vision soft line** `OCR_MONTHLY_LIMIT` 1,000 (November: 883) | **now / December** (~700 accounts) | non-subscribers get 10 receipt scans a day and **no price-tag scans** for the rest of the month | raise the soft line to the month's projection; Vision past the free 1,000 is ~US$1.50 per 1,000 (T0) |
| 2 | **Vision hard ceiling** `OCR_HARD_MONTHLY_LIMIT` 5,000 | ~3,500 accounts | **every scan refused** until the month ends | raise it one tier ahead, alarm at 80 % (T0, then each tier) |
| 3 | **Railway hard usage limit** $10 | when the bill passes it (workers + replicas) | Railway stops the services: a full outage | keep the hard limit ≥ 2× the projected bill, set a soft limit alarm (T0, T1) |
| 4 | **One API replica** | any size | a crash, an OOM or a failed boot is an outage until Railway restarts it | jobs out of the API, then 2 replicas (T1) |
| 5 | **API host hardcoded** to `*.up.railway.app` in every build | the day we need a CDN, a WAF, or another host | no way to move without an app release; old builds stay on the old host forever | ship `api.priceback.ca` in the next build, keep the Railway host served forever for old builds (T0) |
| 6 | **Supabase compute change restarts the database** | each upgrade | the API errors for ~1–3 minutes | upgrade inside a planned window, worker paused, banner off, one tier early (§6.3) |
| 7 | **Gemini free key quota** (Flash ~20 / day, Flash-Lite ~500 / day per project; paid key 402 since October) | ~5,000 accounts | the parser's reading only; more receipts land on the desk | fund the paid key (cents per hundred reads on Flash-Lite) (T1–T2) |
| 8 | **Resend free tier** 100 / day, 3,000 / month | the first busy reminder day past ~5,000 accounts | reminder and account emails silently not sent | Resend Pro (T2) |
| 9 | **Sentry free tier** 5,000 events / month | ~5,000–10,000 accounts | nothing visible, but we go blind on crashes | Sentry Team (T2) |
| 10 | **Pool waits** (`/health` → `dbPool.lastHour.secondsWithWaiters`) | a push burst at ~20,000 accounts | slow app, timeouts | pushes in waves (T2), bigger pool and replicas (T1–T3), transaction pooler (T3) |
| 11 | **Sweep query cost** (`findNotifiable` 0.8–18.6 s today, grows with watched lines) | ~10,000 accounts | late price-drop pushes; the desk slow while it runs | incremental sweep (T2) |
| 12 | **Working set > RAM** (Micro 1 GB; 329 MB today; the price history can grow fast, §1b) | data-driven, not users | every query slower once the cache hit drops under ~99 % | Small → Medium compute; retention / partitioning (T1–T4) |
| 13 | **In-process state** (rate-limit maps, the budget counters held in memory and saved to `kv_state` debounced, `sweepNotifyLedger`, `_alertLastSent`) | the day a second replica starts | limits ×N, a budget counted twice or lost, duplicate pushes | move to Postgres before replica 2 (T1) |

---

## 5. Each tier, layer by layer

Costs are monthly, USD, list prices: Railway Hobby $5 incl. $5 usage / Pro $20 incl. $20 usage, then ~$10 per GB-month of memory and
~$20 per vCPU-month; Supabase Pro $25 incl. $10 of compute (Micro $10, Small $15, Medium $60, Large $110, XL $210, 2XL $410, 4XL $960;
PITR add-on from ~$100; read replicas billed as another compute); Vision $1.50 per 1,000 units after 1,000 free; Resend Pro $20 (50 K
emails); Sentry Team ~$26; Expo push free (600 notifications/s per project); R2 10 GB free then $0.015/GB-month, no egress fee;
RevenueCat free to $2.5 K monthly tracked revenue, then 1 %.

### T0 · now → 1,000 accounts (do these in December)

| Layer | Requirement | Why | How, without downtime |
|---|---|---|---|
| OCR | Raise `OCR_MONTHLY_LIMIT` to the month's projection (2,000 for December), keep `OCR_HARD_MONTHLY_LIMIT` 5,000; alarm at 80 % of the hard ceiling | tripwire 1 fires this month at the current growth; price-tag scans would pause for free users | an `app_config` row from Admin · Quotas, read live, no deploy. **Maxim's call** (~$1.50 a month) |
| Railway | Set a **soft** usage alert at $5 and keep the **hard** limit ≥ 2× the estimate (today $10 vs ~$4) | tripwire 3 | `railway` dashboard → Usage. No deploy |
| API host | Add the custom domain **`api.priceback.ca`** to the API service; the **next app build** calls it; `priceback-production.up.railway.app` stays served for every old build | tripwire 5. From then on the host can move behind Cloudflare or another provider for new builds without a release | Railway serves both domains at once; DNS CNAME at the registrar; TLS issued by Railway. Old builds untouched (backward-compat rule) |
| Monitoring | An external uptime monitor on `/health` (Better Stack or UptimeRobot free, 1–3 min, email + SMS) | Railway's healthcheck restarts the process but tells nobody; a Railway or DNS outage is invisible from inside | `Publishing-Compliance/PUBLISH_CHECKLIST.md` lists it as an open item: confirm it exists, add it if not |
| Database | Stay on Micro. Read the night's history growth (§1b) during the worker's first week | the catalogue, not shoppers, is what fills the database | read-only queries |
| Backups | Correct `Production_Emergency_Recovery.md`: the org is **Pro**, so Supabase's own daily backups (7 days) exist beside the R2 dump | the doc says there is no native backup | docs only |
| Jobs | Finish the worker week (catalogue), then `CATALOG_NIGHT_WORKERS` 3 after a clean night (already scheduled) | | flag rows |

Cost: Railway ~$4–5, Supabase $25 + ~$10 (dev project), Vision ~$1–2 → **~$40–50**.

### T1 · 1,000 → 5,000 accounts: no single point of failure

The goal of T1 is **availability**. The API can carry the load with one process; it cannot survive its own crash. Order matters: a
second replica before the jobs leave would run every cron twice (double sweeps, double pushes, double charges).

| Layer | Requirement | How, without downtime |
|---|---|---|
| Jobs | **Every cron leaves the API.** Catalogue done; then savings (`workers/savings.js`), the sweeps (`workers/sweep.js`), and one `workers/ops.js` for the light ones (alerts, push receipts, reminders, maintenance, backup). Each worker takes its Postgres advisory lock (`lib/harvestLock` pattern), so two copies can never run together | one job at a time, behind a flag per job (`*_IN_WORKER`, the `CATALOG_NIGHT_IN_WORKER` pattern): the worker runs while the API still does, the lock lets one through, then the API's cron is switched off. Rollback = the flag |
| Shared state | Budget counters (Vision, Gemini, email) become **atomic Postgres updates** (`UPDATE … SET used = used + 1 … RETURNING used`), not an in-memory number saved later. Rate limiters (OCR, LLM, credit, check-price, admin token, webhook) read a Postgres counter table, or are divided by the replica count. Dedupe ledgers (`sweepNotifyLedger`, `_alertLastSent`) become unique keys in a table | additive tables (expand → migrate → contract); the in-memory path stays as the fallback until the DB path is proven on one replica |
| API | **2 replicas** in us-east4, `numReplicas: 2` on the service settings (config-as-code retires, see the worker handover). Graceful shutdown already drains on SIGTERM. Sessions are in Postgres (`user_sessions`), so any replica serves any phone | change the replica count in the service settings; Railway adds the second, then rolls each deploy replica by replica |
| Pools | `DB_POOL_MAX` API 10 per replica; total = replicas × 10 × 2 (deploy overlap) + workers ≤ pooler `pool_size` (48): 2 × 10 × 2 + 8 = 48. Tight, so **raise the pooler pool size with the compute** (Small: `max_connections` 90) | env var + Supabase pooler setting, no deploy of code |
| Database | **Small** compute (2 GB) when any of: cache hit < 99.5 %, DB CPU > 50 % at peak, the working set (catalogue + history) > ~600 MB, or `max_connections` headroom < 20 | §6.3, inside the planned window |
| Plan | Railway Pro ($20, includes $20 usage): higher per-replica limits, longer log retention, support | billing change, no deploy |
| AI | Fund the paid Gemini key (Flash-Lite first); the free key stays as its fallback (the provider chain already does that) | a key in Railway variables |
| Releases | Every backend deploy outside 23:00–07:00 Toronto (night runs) and checked against the oldest live build (`Backend_Backward_Compatibility.md`) | already the rule |

Cost: Railway Pro ~$20–30, Supabase ~$30 + dev, Vision ~$2–9, Gemini ~$1–3 → **~$70–110**.

### T2 · 5,000 → 10,000 accounts: the workload gets smarter

| Layer | Requirement | Why / how |
|---|---|---|
| Push | **Broadcast pushes go out in waves** (e.g. 10 % of the audience a minute, in province order) for every push sent to many shoppers at once (home promo push, catalogue announcements). Per-shopper drop pushes stay as they are | a push burst is the largest load the API ever gets (§3). One function in the push sender, a config row for the wave size |
| Sweep | **Incremental sweep**: evaluate only the lines whose product got a new official price or saving since the last run (the harvest already knows what it wrote), plus a full sweep once a day | `findNotifiable` reads ~150,000 buffers a call and grows with watched lines. The drop rule itself does not change (one rule, one function; parity test against the full sweep's output) |
| Database | **Medium** (4 GB, 120 connections) and **PITR** (minutes of data at risk instead of up to 24 h) | the first tier where losing a day of receipts and claims would hurt many shoppers. PITR needs Small or larger |
| Indexes | A monthly look at `pg_stat_statements` and the Supabase index advisor; a slow query found there gets an additive index migration | `log_min_duration_statement = 1s` is already on |
| Email | Resend Pro (50 K / month) and raise `RESEND_DAILY_LIMIT` / `RESEND_MONTHLY_LIMIT` rows to match | tripwire 8 |
| Errors | Sentry Team; `SENTRY_EVENTS_LIMIT` row to match | tripwire 9 |
| Desk | The admin desk's heavy screens (queue, potential drops) read from a short cache refreshed by the worker, never compute on open | the admin opening a screen should never cost shoppers a connection |
| Ops | A written on-call: who gets the uptime SMS, the first three things to check, the rollback (`Production_Emergency_Recovery.md` A–C) | Maxim alone today; the runbook makes it something a second person can do |

Cost: Railway ~$30–50, Supabase $25 + Medium $60 − $10 credit + PITR ~$100 + dev ≈ $185, Vision ~$20, Resend $20, Sentry $26, Gemini
~$5 → **~$250–350**. PITR is the largest new line; it is insurance for paying shoppers' data, and Maxim can defer it to T3.

### T3 · 10,000 → 50,000 accounts: the edge and the database's front door

| Layer | Requirement | Why / how |
|---|---|---|
| Edge | **Cloudflare in front of `api.priceback.ca`** (proxy, WAF rules, rate limits at the edge, bot protection); cache the public reads that are the same for everyone (pricing catalogue, app status, warehouse list) for 30–300 s | only builds from T0 on call `api.priceback.ca`; old builds keep hitting Railway directly, which is why T0 ships the domain early |
| Pooler | The **API moves to the transaction pooler** (port 6543), so many replicas share few database connections. Workers stay on the session pooler, because their advisory locks need a session | audit first: no session state on API paths (session `SET`, advisory locks, `LISTEN`, temporary tables, named prepared statements). One replica switches first, the other stays on 5432, compare errors for a day |
| API | 3–4 replicas; autoscale on CPU / request rate if the plan offers it, otherwise a fixed count sized for the push burst | |
| Database | **Large → XL** (8–16 GB, dedicated cores) by the tripwires in §7; a **read replica** for the admin desk, reports and the harvest's large reads | admin and reports never compete with shoppers again. Writes stay on the primary. Keep the replica in `ca-central-1` (data residency, Law 25: a copy outside Canada needs the PIA updated first) |
| Counters | Redis (Railway or Upstash) for the hot rate limits and short caches, if the Postgres counters from T1 show up in `pg_stat_statements` | add only if measured |
| Data | Retention rules written and run: `job_runs` (180 days, already), `notification_history`, `auth_outcomes`, `api` logs, old `price_points` from deleted receipts. Partition plan drafted for `price_points` and `product_regular_price_history` | keeps the working set in RAM |
| Release | Staged rollouts on both stores (Play % rollout, App Store phased release) for every build, with a halt rule | a bad build reaches 1 % first, not everyone |

Cost: Railway ~$60–120, Supabase ~$300–450 (XL + replica + PITR), Vision ~$100, Cloudflare $0–20, Redis ~$10, email/errors ~$50 →
**~$500–900**.

### T4 · 50,000 → 100,000 accounts: the expensive lines get engineered down

| Layer | Requirement | Why / how |
|---|---|---|
| OCR | **On-device text recognition first** (ML Kit on Android, Apple Vision on iOS), Vision on the server only when the phone's reading is not proven | Vision would be ~$100–200 a month and growing linearly; the phone's parser already reads first, so this changes the OCR source, not the rules. Ship it OFF and prove it on the corpus (receipt ground rules; one rule set for every reader) |
| Database | Partition `price_points` and the price history by month; archive cold partitions to R2 | tables of tens of millions of rows |
| API | Autoscaling on request rate; per-route timeouts; the receipt upload path (`/api/ocr`, `/api/receipts`) on its own service so a scanning spike never slows the home screen | |
| Push | Expo push stays (600/s per project, a 100 K broadcast in waves takes minutes); measure the ticket error rate; direct FCM/APNs only if Expo's limits are reached | |
| Observability | Log drain to Better Stack (Railway keeps logs per deployment only), dashboards for the §7 signals, paging (PagerDuty / Better Stack on-call) | |
| DR | A restore rehearsal every quarter: PITR to a scratch project, time it, write it down | a backup never restored is a hope |

Cost: Railway ~$150–300, Supabase ~$700–1,000 (2XL + replica + PITR), OCR ~$50 (after on-device), the rest ~$150 →
**~$1,200–2,000**.

### T5 · 100,000 → 1,000,000 accounts: services and people

| Layer | Requirement |
|---|---|
| Architecture | `server.js` (18,000 lines today) split by domain into separately deployed services: shopper API, receipts and readers, price engine (harvests and sweeps on a durable queue, e.g. Postgres-backed `pg-boss` or a managed queue), notifications. Same rules, one definition each: the split moves code, never copies a rule |
| Database | 4XL or larger primary, two or more read replicas, partitioned shopper tables, connection limits per service. If one primary stops being enough, shard the shopper data by province (the price data already is by province) |
| Regions | A warm standby in another region (DB replica + API) with a written failover, inside Canada for shopper data |
| Edge | Cloudflare caching for every public read, regional rate limits, DDoS protection |
| Mobile | OTA updates (an EAS plan that has them) so a client fix does not wait weeks; a forced-update floor kept current (`Admin · App version`) |
| People | At least one more person who can deploy, roll back and restore; on-call rotation; a status page for shoppers |

Cost: **~$4,000–10,000** a month, dominated by the database and the services; still well under the subscription revenue this many
shoppers bring at today's ratio.

---

## 6. How each kind of change is made without downtime

### 6.1 A backend deploy
- Railway starts the new deployment, waits for `/health`, switches traffic, then stops the old one (SIGTERM → the shutdown drains the
  in-flight requests and flushes the debounced writes). With 2 replicas from T1, a failing boot never takes traffic.
- **Never between 23:00 and 07:00 Toronto** (night runs) and not at 08:05 (savings). Migrations applied on production first
  (expand → migrate → contract). Old builds checked route by route.
- Rollback: Railway → Deployments → previous → Redeploy (`Production_Emergency_Recovery.md` A).

### 6.2 A pool or connection change
- Env var on Railway (`DB_POOL_MAX`) or the pooler `pool_size` in Supabase. Rule: replicas × pool × 2 + workers + 5 spare ≤ pool
  size ≤ `max_connections` − ~12 (Supabase's own backends). Re-measure with `pg_stat_activity` after.

### 6.3 A Supabase compute upgrade (the one change that restarts the database)
1. Do it **one tier early**, on a day with no release and no harvest change, at **07:15–08:00 Toronto** (after the night run ends at
   07:00, before the 08:05 savings run and before the shopper peak). Activity then is ~16 events an hour.
2. Before: a manual backup (`node --env-file=.env scripts/backup-db.js`), the worker's night finished, the uptime monitor watching.
3. Upgrade from the dashboard. Expect the database to be unreachable for **~1–3 minutes**. The phone shows its existing offline /
   retry states; the offline scan queues keep receipts and tags and send them after.
4. After: `/health` green, `max_connections` and `shared_buffers` read back, the pooler `pool_size` raised to match, the error rate in
   `railway metrics --http` back to 0 %.
5. Downgrade is the same procedure. Disk grows on its own and does not restart.

### 6.4 A second replica (T1), a new worker, a moved job
- Only after the job's flag proves the worker runs it (both may run, the lock lets one through). Then the API's copy is switched
  off. A replica is added only once `server.js` schedules no job and no in-memory state decides money or pushes (§4 #13).

### 6.5 A new API host or the edge (T0, T3)
- Add the domain beside the old one; both serve the same service. New builds use the new one. The old host is **never** removed
  while a build that calls it is live (backward-compat rule 5: remove only with store evidence).

### 6.6 A quota or plan limit
- Raised **before** it is reached, from the tripwire (§7), as an `app_config` row or a billing change. A limit is never discovered by
  shoppers.

### 6.7 A provider outage
| Provider down | What still works | What to do |
|---|---|---|
| Vision | everything but reading a new photo (the phone's parser needs Vision's text) | check how a scan fails during a Vision outage (retry, offline queue or error) before T1; on-device OCR (T4) removes this dependency |
| Gemini | the parser's reading; the desk | nothing; the provider chain falls back |
| Expo push | the in-app notification history | pushes retry from the receipts job |
| Resend | everything but email | alerts also go to Railway's log (`[subscriber-access]`, budget lines) |
| Railway | nothing (the API is there) | the status page; from T3 the Cloudflare edge can serve a maintenance answer to new builds |
| Supabase | nothing that needs the database | the status page; PITR / backups if data is lost (§C of the recovery doc) |

---

## 7. The tripwire dashboard: what to read, when, and the action

Read monthly (first Monday) and at each tier boundary. Most of these are already in `/health?token=…` → `quotas`, `dbPool`, `checks`.
Automating the alarm for each is a T1 task: `adminAlerts` already runs every 5 minutes and emails, so each row below becomes one rule
there (one definition, `buildQuotas` thresholds).

| Signal | Where | Act when | Action |
|---|---|---|---|
| Vision units this month | `/health` quotas `vision_ocr`, `kv_state.ocr_budget` | > 80 % of the soft line by the 20th, or > 70 % of the hard ceiling | raise the row (Maxim) |
| Railway projected bill | `railway usage` | > 50 % of the hard limit | raise the limit; review the largest line |
| API memory | `railway metrics --memory` | max > 70 % of the limit | find the leak or raise the limit |
| HTTP p95 on shopper routes | `railway metrics --http`, the HTTP log | > 1 s for a day | profile the route (`scripts/profile-routes.js`) |
| Pool waits | `/health` `dbPool.lastHour.secondsWithWaiters` | > 0 on 3 days in a week | pool, then replicas, then the transaction pooler |
| Our database connections | `pg_stat_activity` client backends | > 70 % of the pooler `pool_size` | raise the pool size / compute |
| Database CPU and RAM | Supabase → Reports → Database | CPU > 50 % at peak for a week, or cache hit < 99.5 % | next compute (§6.3) |
| Database size | `/health` quotas `db_size` (`SUPABASE_DB_LIMIT_MB` is still 500: set it to the Pro disk) | > 70 % of the disk | retention; the disk grows by itself |
| Price-history rows a night | §1b query | > 5,000 a night after week 1 | look for unchanged prices being rewritten |
| Gemini answers / 429s | `/health` `checks.llm.keyStatus.*.quotas` | 429s on a normal day | paid key, Flash-Lite first |
| Email sent today / month | `/health` quotas `email_*` | > 70 % of the row | Resend Pro |
| Sentry events | Sentry → Stats | > 80 % of the month | Sentry Team, then fix the top errors |
| Push ticket errors | the push-receipts job | > 2 % | dead tokens, Expo status |
| Uptime | the external monitor | any alert | the recovery doc, A first |

---

## 8. Decisions owed to Maxim

| # | Decision | When | Cost |
|---|---|---|---|
| 1 | Raise `OCR_MONTHLY_LIMIT` for December (proposed 2,000; November used 883 of 1,000) | **Not yet (Maxim, 2026-11-30: "dont raise OCR yet").** Revisit when a month's Vision count passes 800 (`kv_state.ocr_budget`). Past 1,000, non-subscribers get 10 receipt scans a day and no price-tag scans until the month ends | ~$1.50 / month |
| 2 | Add `api.priceback.ca` to the API service and ship it in the next build | **Started 2026-11-30** (Maxim: *"add api.priceback.ca but we should plan it correctly to avoid problems with any of the previous versions on the next build"*). The plan is §10 | $0 |
| 3 | External uptime monitor (if not already set up) | open | $0 |
| 4 | Railway soft alert $5, hard limit kept ≥ 2× the estimate | **Done 2026-11-30:** soft **$5** (email), hard **$15** (was $10). This period's estimate is $3.67 + the worker's nights ≈ $4.70, so $15 is ~3×, with room for the next worker. `railway usage limit status`. `app_config.RAILWAY_USAGE_LIMIT` stays 5 (the included amount `/health` compares against) | $0 until used |
| 5 | Order of the remaining workers (savings, sweep, ops) and the replica-2 go | T1 | ~$1–2 a worker, a replica ≈ the API's memory again |
| 6 | Supabase Small at the first T1 tripwire | T1 | +$15 − credit |
| 7 | PITR | T2 or T3 | ~$100 |
| 8 | Fund the paid Gemini key | T1–T2 | a few dollars |
| 9 | On-device OCR project | T4 (start the design at T3) | engineering time, saves OCR cost |

## 9. Re-measure this page

Re-run §1b with these queries (production, read-only) and update §3 when a ratio moves by more than a third:

```sql
select
 (select count(*) from priceback.users where deletion_requested_at is null) accounts,
 (select count(*) from priceback.users where app_seen_at > now()-interval '1 day')  dau,
 (select count(*) from priceback.users where app_seen_at > now()-interval '30 days') mau,
 (select count(*) from priceback.receipts where created_at > now()-interval '30 days') receipts_30d,
 (select count(*) from priceback.notification_history where sent_at > now()-interval '30 days') notifs_30d,
 pg_size_pretty(pg_database_size(current_database())) db_size;
select value from priceback.kv_state where key = 'ocr_budget';   -- Vision / Gemini / email used this month
```

```bash
railway metrics -s Priceback -e production --since 12h      # CPU, memory, HTTP
railway usage                                               # the bill and the estimate
```

---

## 10. `api.priceback.ca`: the rollout, planned so no build loses the backend

**Why the order matters.** Every installed build (back to v2.8.3) has `https://priceback-production.up.railway.app` fixed in its
binary. Nothing here may change what those builds reach. A new build that calls our own name adds one more thing that can break (the
DNS record, the certificate, the domain's renewal), so it carries the Railway host as a fallback.

| Step | What | State |
|---|---|---|
| 1 | Custom domain on the Railway API service (`railway domain api.priceback.ca -s Priceback -e production --port 8080`), domain id `d0d73f3d-b200-4462-b7e5-83a2718ad522`. The Railway host stays attached (it is the service's own domain) | **done 2026-11-30 05:21 UTC**, no redeploy |
| 2 | **DNS in Cloudflare** (zone `priceback.ca`, Maxim): `CNAME api → iofhhx5z.up.railway.app` with **Proxy status: DNS only (grey cloud)**, and `TXT _railway-verify.api → railway-verify=4b905e88d3339b3a91706472895fa45066d801904d319cf36a3e6e41d62a3534` | **done 2026-11-30** (added through the Cloudflare dashboard) |
| 3 | Verify: `railway domain status d0d73f3d-b200-4462-b7e5-83a2718ad522 -s Priceback -e production` shows Verified yes and a certificate issued; `curl https://api.priceback.ca/health` answers the same body as the Railway host; the uptime monitor watches both names | **done 2026-11-30**: verified, certificate valid, `/health` identical on both names (same commit, same process) |
| 4 | **App, the fallback** (Priceback #807): `src/services/apiHost.js` inside the global fetch wrapper. A network failure on the primary moves the session to the fallback. GET / HEAD are replayed once, other methods never; HTTP answers and aborts never switch. `priceApiFallbackUrl` is the Railway production host; local and dev profiles get none (a dev build must never fall back onto production). Shipped inert: primary == fallback | **merged 2026-11-30** (#807) |
| 5 | **App, the flip** (its own one-line PR, only after step 3): `common.js` `priceApiUrl: "https://api.priceback.ca"`, `scripts/otaPreflight.js` `EXPECTED_API`, the README lines that name the host | after step 3 |
| 6 | Ship it in the next store build with a staged rollout. Watch `/health` on both names, the Railway HTTP log by host, Sentry for network errors | next release |
| 7 | **The Railway host is never removed** while a build that calls it is installed (backward-compat rule 5). Removing it needs store data showing no such build is left, which realistically takes years | permanent |

**Why DNS only (grey cloud), not proxied.** The API trusts one proxy hop (`app.set("trust proxy", 1)`, `server.js:53`): Railway's
edge. Cloudflare's proxy would add a second hop, so `req.ip` would become a Cloudflare address, and every per-IP limit (admin-token
attempts, `/health` token attempts, the webhook and import brakes) would be shared by all the shoppers behind one Cloudflare node.
Turning the proxy on is the T3 step, and it first needs `CF-Connecting-IP` read behind a check of Cloudflare's address ranges (§11 #5).

**What does not fall back.** Requests that do not go through `fetch`: an `<Image>` `uri` built from the API host, or a native upload
(`FileSystem.uploadAsync`). They keep the primary. List them before step 5, then either route them through `fetch` or accept that an
image may be missing while `api.priceback.ca` is down.

---

## 11. Optimization backlog (found 2026-11-29 → 30, not done unless it says so)

Each item gives what was found, how it was measured, and what to do. None is urgent.

| # | Item | Found / measured | What to do |
|---|---|---|---|
| 1 | **The nightly backup moved out of the night** (Maxim, 2026-11-30, Priceback #806): 22:55 Toronto on the Toronto clock, from `nightCatalog.backupCron()` (window start − 5 min). It holds the `db_backup` flag and the night waits for it (re-check every 5 min, one email after 30 min) | it ran at 04:10 UTC = 23:10 Toronto, beside the first shards; it takes 42–92 s (`job_runs`, 8 nights) | done in #806. Read `job_runs.dbBackup` durations monthly: the database grows, and past ~4 min the night starts later; raise `BACKUP_LEAD_MINUTES` then |
| 2 | **The other daily jobs run on the UTC clock** (node-cron, no timezone). Retention 03:15–03:50 UTC and the account purge 04:00 UTC are 22:15–23:00 Toronto in winter but **23:15–00:00 in summer** (inside the window). `tagCreditSettlement` / `receiptStatusUpkeep` at 08:10 / 08:20 UTC are 03:10 / 03:20 Toronto (inside it all year) | each under 1 s (`job_runs`, 8 nights): no contention today | when the jobs move to the ops worker (T1), give every daily job a Toronto time in one schedule table, outside 23:00–07:00 unless it is light |
| 3 | **A missed backup is not caught up.** node-cron does not run a schedule it missed, so an API restart at 22:55 skips that night's backup | design reading | an ops check: no `dbBackup` success in 26 h → run one at the next safe time and alert |
| 4 | **`admin.priceback.ca` answers Cloudflare 530** | `curl https://admin.priceback.ca/`, 2026-11-30: a proxied record, and no custom domain on the Railway service (`railway domain list` shows only the Railway host). `server.js` redirects `admin.*` to `/admin-console/`, so it was meant to point here | **Railway side done 2026-11-30 14:47 UTC** (domain id `43196a7c-9d57-4058-97eb-b05e38924fff`, service Priceback, port 8080). **Done 2026-11-30:** the old record pointed at `www.admin.priceback.ca` (a name that does not exist) through the proxy; now `CNAME → pz3uijff.up.railway.app`, **DNS only**, and add `TXT _railway-verify.admin → railway-verify=7fc60e21a2000811d5e99a18f78242527f3a2476af53a6906f0960f6d2dee124`. Verified, certificate valid; `/` answers 302 → `/admin-console/` (200) |
| 5 | **The Cloudflare proxy needs the real client IP** before it is turned on for any API name | `trust proxy` = 1 | read `CF-Connecting-IP` only when the peer is in Cloudflare's published ranges; tests for every IP-keyed limit |
| 6 | **The domain is now a dependency.** If `priceback.ca` lapses, new builds lean on the fallback and the website goes down | — | confirm auto-renew and a long registration, an expiry alert, the uptime monitor on `api.` and on the Railway host |
| 7 | `app_config.SUPABASE_DB_LIMIT_MB` is still **500** (the Free tier) | the org is Pro (8 GB disk included); `/health` reads the 329 MB database as 66 % full | set the row to the Pro disk size |
| 8 | Vision soft line kept at 1,000 (Maxim, 2026-11-30) | November: 883 of 1,000 with 625 accounts | §8 #1: revisit at 800 in a month |
| 9 | The paid Gemini key answers 402 (no credit) | since October (`/health` keyStatus) | §5 T1 |
| 10 | Price-history rows per night | 148,412 on the first catalogue night | §1b: if > 5,000 a night after week 1, find the unchanged prices being rewritten |
| 11 | `__tests__/purchaseService.test.js` failed once in the full mobile run and passes alone | 2026-11-30: 521 of 522 suites; 159 / 159 alone, twice | a timing flake under load: find the unawaited timer before it hides a real failure |
| 12 | Requests outside `fetch` keep the primary host | §10 | list them before the flip |
