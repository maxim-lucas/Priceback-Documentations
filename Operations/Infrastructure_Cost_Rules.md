# Infrastructure cost — rules and where the money goes

*Standing rule (Maxim, 2026-11-09): "I want to reduce my service consumption at Railway because I am paying
extras with no added value. Expenses for infrastructure should always be optimized to reduce costs."*

## 1. The rules (apply to every change, without being asked)

1. **A scheduled job runs when its input changes, not on a blind clock.** If the source publishes on a known
   cadence or can be probed cheaply, probe it and run only when there is something new
   (`Technical/Savings_Harvest_Schedule.md` is the pattern). Never "twice a day in case".
2. **Measure before and after.** A change that adds a job, a poll, a background loop, a bigger payload or a
   new always-on process states its cost in the PR (requests/day, minutes of work, memory, egress) and how
   it was measured. A cost claim without a number is not a claim.
3. **Non-production runs nothing on its own.** The dev Railway service runs no scheduled job
   (`lib/schedulerGate`, Bugs #365), and an idle non-production service should not hold memory around the
   clock (see § 3).
4. **No re-reading what has not changed.** Pass a fetch along instead of fetching twice; read a set once,
   not once per item (Bugs #365, the egress incident).
5. **Retries are bounded and justified.** A retry exists for a failure that can heal (a restart: ≤ 3 a day);
   never a retry loop on something no retry can fix.
6. **Cost work never trades away correctness.** Cheaper is wrong if it misses data shoppers rely on — the
   savings harvest still runs every day a saving appears, at the hour it appears.

## 2. Railway, measured 2026-11-09 (`railway usage`, `railway metrics`)

Billing period Oct 8 – Nov 8, 2026: **$4.68**, one service (`Priceback`, both environments).

| item | cost | share | what drives it |
| --- | --- | --- | --- |
| memory | $3.16 | 68 % | two always-on Node processes: production avg **227 MB** (max 897 MB during a Same-Day run), development avg **128 MB** |
| egress | $1.35 | 29 % | 26.4 GB, almost all Oct 21 – Nov 2 (2–4 GB/day: the catalogue harvest's first fills and backfills). Since Nov 3: ~0.2 GB/day ≈ $0.30/month |
| CPU | $0.16 | 3 % | negligible — the harvests are I/O wait |

Current period (from Nov 8): estimated **$1.75**.

So the harvest's schedule was never the bill — it was wasted reads and late data. The bill is memory, and a
third of the memory is a development service that serves almost no traffic and runs no job.

### 2a. Supabase, checked 2026-11-09 — the larger bill

Both databases live in **one Pro organization** (`Prosoft Inc.`, `vrpoqvuksexuputrkrow`): `Priceback-app`
(prod, 122 MB) and `Priceback-dev` (dev, 115 MB), both on Micro compute (`max_connections` 60). Pro is $25/month
and includes $10 of compute credit, which covers **one** Micro project. The second project is billed on top:
**~$10/month for the dev database**, around the clock, which is twice the whole Railway bill. A project on a paid plan
cannot be paused (Supabase docs, *Project Pausing*), so the only ways to stop paying for it are to transfer
it to a Free organization or delete it.

### 2b. Region mismatch (performance, not cost)

> **Checked 2026-11-12 — verify before acting on this section.** The config still names Singapore, but requests
> do not behave that way: the database round trip measures ~16 ms (`/health`) and a one-query route answers in
> 19 ms, which is not possible across the Pacific. See `Operations/Database_Performance_Audit_2026-11-12.md` § 7.

The Railway service runs in **Singapore** (`asia-southeast1-eqsg3a`, both environments, `railway environment
config`), while both databases and every shopper are in Canada (`ca-central-1`). Every API request and every
harvest query crosses the Pacific twice. Moving production to Railway's US-East region (`us-east4-eqdc4a`) puts it
next to the database. Egress is billed the same in every region, so this barely changes the bill, but the jobs
run faster (less time at peak memory) and the app responds faster.

## 3. Levers

| lever | saving | status / risk |
| --- | --- | --- |
| **Supabase: transfer `Priceback-dev` to a Free organization** (dashboard → project settings → General → *Transfer project*; create a Free org first) | **~$10/month** | Maxim's dashboard action (no API tool for it). Free plan: 500 MB DB (dev is 115 MB), Nano compute, auto-pause after 7 days without activity (resume in one click from the dashboard, 90-day window). The local backend suite and dev Railway keep the same connection string |
| **Railway Development service stopped** (`railway down -e Development`) and its source branch moved from `main` to `main-test-features`, the branch the branch model assigns to dev | ~$1.1/month (≈ 25 % of the Railway bill) | Maxim approved 2026-11-09 (*"disable it completely for now and I can do it manually"*). Dev comes back on the next push to `main-test-features`, or by redeploying from the dashboard. Before this, every hotfix to `main` also rebuilt and restarted dev |
| ~~Railway App Sleeping on Development~~ | — | Not enough on its own: Railway sleeps a service only after 10 min **without outbound traffic**, and the backend re-reads its config from the database every 5 min (`configService.startAutoRefresh`, `server.js`), so it would never go to sleep. Use it only together with a dev-only switch that turns that refresh off |
| Railway production → US-East region | ~0 (performance) | production move; one redeploy, brief restart. Maxim decides |
| Production stays always-on | — | it runs every cron; sleeping it would stop the harvest, the sweeps and the alerts |

### AI readers (Gemini): $0 today, and how to keep it there

Measured 2026-11-12. Production reads about 9 receipts a day (274 in 30 days, peak day 26). The paid Gemini key has
answered 402 (no credit) since October, so every AI read is on the free key: **$0**. The free tier is not the
1,400 a day the server was configured with (`LLM_GLOBAL_DAILY_LIMIT`): third-party reports put it near 20 requests a
day on Flash and 500 on Flash-Lite, per **project**. The server now records the quota Google itself states in each
429 (`/health` → `checks.llm.keyStatus.*.quotas`), so the real number is read, not assumed.

The levers, in order, are in `Technical/Receipt_Readers_One_Rule_Set.md` §7: ask an AI reader only when the parser's
reading is not proven; ask Flash-Lite first on the free key; add a third free reader behind the same rules. None of
them costs money. Every receipt read goes through one provider chain (`lib/receiptReaderProviders`) and one budget
function (`reserveAiRead`), so a per-reader budget is a change in one place.

### Daily stock read (2026-11-21, Priceback #619)

`services/savings/watchedStock`, 13:45 UTC, off unless `WAREHOUSE_STOCK_READ_ENABLED`: ≈ 47 warehouses × (2 + ⌈pairs/50⌉)
≈ **150 Same-Day requests a day**, one guest session, 2–4 minutes, ≈ 2,300 upserted rows. Stock has no publication to
watch, so once a day is the floor (rule 1). Measured from Maxim's PC: 4 items at warehouse 540 in 3 requests once the
session was open. A full read of every warehouse's shop (≈ 25,700 requests a day) was measured and refused (§7a of
`Roadmap/Stock_Availability_Roadmap.md`).

### Savings completeness check (2026-12-22, Priceback #980)

`jobs/savingsCompleteness`, the savings tick's last step, behind `SAVINGS_CHECK_ENABLED` (on). After a good
Same-Day run it reads every saving Same-Day shows at each watched source's probe warehouses and compares it with
what is stored (`Technical/Savings_Harvest_Schedule.md` §5e).
- **Per warehouse:** about 130 Same-Day requests and 3 minutes at the harvest's pace. Measured live on 2026-12-22:
  137 requests for 1261, 260 for both Costco probes.
- **Per round:** 2 sources × 2 probes ≈ **520 requests**, about 12 minutes added to that tick.
- **Per day:** at most 4 rounds, usually 1–2, so about 500–1,000 requests a day.
- **DB:** 2 small queries per warehouse per round, plus a `kv_state` write.
- **When it runs (rule 1):** after a good run, and again only after a run that added savings or while a suspect waits
  for its second sighting. Never on a blind clock.

### Ready warehouse price lists (2026-12-08, Priceback #891)

The Prices tab's full list for a warehouse (about 6,000 rows) took 5.9 s to build (median of 46 cold builds over 48 h
on prod; 13.1 s for the slowest 10 %, measured with `railway logs --filter "warehouse-prices built"`). Each cold build
was a shopper waiting: the first open of a Toronto day, past the 4 h stale window, or a list evicted from a cache that
held only 24 lists for 56 keys in use.

What changed:
- **The lists kept ready:** every (warehouse, membership) that is a shopper's home, or that was opened on the Prices
  tab in the last 7 days (`app_usage_events`). That is 56 keys (44 warehouses), capped at 80.
- **When they are rebuilt:** after a deploy, then every 30 minutes from 06:00 to 22:59 Toronto. Only a list older
  than 3 h (or built on another Toronto day) is rebuilt, one at a time. A younger list costs nothing (rule 1: refresh
  by age, never a blind rebuild).
- **The cache:** `WH_FULL_MAX_ENTRIES` went from 24 to 80.

| Cost | Estimate |
| --- | --- |
| Database | About 56 lists × 5 rebuilds a day × 6 s, or about 30 minutes of one connection a day. None at night. |
| Memory | About 3.5 MB per list, about 200 MB more. Prod used 0.5 GB of 8 GB (`railway metrics`). About $2 a month. |
| Requests to outside sources | None. The lists read our own database. |

### Warehouse price lists: the thrash fix (2026-12-11, Priceback #909)

The 2026-12-08 change above kept 80 lists ready in a cache of 80 entries shared with every other list. Each other
list evicted a ready one and the next tick rebuilt it: 269 full builds in 3 hours, the API reading 15-26 GB a day
(was ~0.5 GB) and averaging ~1.0 GB of memory (peak 5.4 GB on Dec 10, 7 deploys). Measured with `railway metrics`
and `railway logs --filter "warehouse-prices built"` (60 builds in the hour before the fix).

What changed: the ready lists are pinned in their own pool (visits never evict them), visited lists keep an LRU of
24, searches a 40,000-row budget; a list is fresh 30 minutes (was 5); at most 2 builds at a time; each build reads
about a fifth of the history rows. Details and the measuring commands: `Technical/Warehouse_Price_List_Cache.md`.

Targets: fewer than 30 builds an hour, average memory below 0.6 GB, network in below 3 GB a day.

Measured on production the same day, read-only. The app half (#910) redeployed the API at 16:30 Toronto. Its
warm-up rebuilt the 80 ready lists one at a time, from 16:31 to 16:39. The steady window starts after that.

| Measure | Before | After (#909 + #910 live) |
|---|---|---|
| Full-list builds | 60 in the hour before #909; 269 in 3 h that morning | **7 in 53 min** (16:40–17:33): 4 ready lists refreshed past 30 min, 3 lists outside the ready set. The 17:00 and 17:30 warm-ups rebuilt nothing ("80 checked"). |
| Search builds | not counted apart | 23 in the same window, p50 0.25 s, 952 rows in all |
| Full-list build time | 3–25 s | p50 6.5 s. Two builds of warehouse 521 took 18.5 s and 23.5 s with no job running (`job_runs`): open, see below. |
| API memory | 1.20 GB average 15:00–16:00; 1.28 GB on Dec 10, same hour | **0.32 GB** average, 0.34 GB max (16:16–16:30: after #909's warm-up, cache full) |
| Network in (mostly Postgres) | 0.40 GB 15:00–16:00; 1.39 GB on Dec 10, 16:40–17:35 | 0.01 GB in 16:16–16:30 |
| One deploy's warm-up | — | **~0.6 GB read** (0.63 GB, 16:06–16:30) and ~8 min of builds, after every merge to `main` |

Builds come from `railway logs --json --filter "warehouse-prices"`. Each build line carries its reason
(`[cold|revalidate|warm membership day]`). Memory and network come from
`railway metrics --raw --json`, which samples once a minute.

Railway stopped reporting both services after the 16:30 deploy. The summary read 0 MB, and the raw series went
flat with CPU at exactly 0.000 while builds were in the log. The full steady hour's memory and network are owed:
re-read them from a later day's `railway metrics --since 24h --raw --json` and add them here.

Open: the two slow builds of warehouse 521 (search phase 15–18 s, against 2.2 s for the same list at 16:36)
coincide with no job. The phone's list timeout (15 s, #910) is shorter than both. A shopper on the next build who
opens such a list cold sees "Couldn't update · Try again". Try again is then answered from the cache, because the
server finishes the build. A follow-up raises the list timeout above the worst cold build measured.

## 4. How to re-measure

```bash
railway usage --period previous            # the last bill
railway usage projects --project Priceback-App --period previous --json   # memory / egress / cpu split
railway metrics -s Priceback -e production --since 7d --memory --cpu --network
railway metrics -s Priceback -e Development --since 7d --memory --cpu --network
railway metrics -s Priceback -e production --since 30d --network --raw --json   # egress per 4 h, find the spike
```

Two traps, both met on 2026-12-11:
- **An `--until` in the future returns zeros.** The summary prints "0 MB" for the whole window, not an error.
- **A flat series is no data, not an idle service.** After a deploy, Railway's metrics can stop reporting for an
  hour or more (`metrics --all` shows "—"). The raw series then repeats the last value, with CPU at exactly 0.000.
  Check the logs before you believe it.

How the infrastructure grows with the number of shoppers (tiers, tripwires, costs, zero-downtime procedures):
`Roadmap/Scaling_Plan_By_User_Count.md`.
