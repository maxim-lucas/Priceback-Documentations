# Savings harvest — when each source runs

*2026-11-09 · Maxim: "plan the harvest … based on the Same-Day and Costco website new drops", "if there is any
saving even 1 per day we should catch it always for all platforms and websites", "the service should always
continue the harvest if stopped", "Costco Business should be able to read few formats". Code:
`backend/jobs/harvestSavings.js`, `backend/services/savings/sources/`. Bug that started it: Bugs_Common_Fixes #368.*

## 1. The rule

A source runs **when the site has something new**, not on a clock. Every hour of the source's window the harvest
**probes** it (seconds) and runs the full source (minutes) only when the probe lists a saving the last full run
did not have. One run per publication, any day of the week; a quiet day costs probes, not runs.

## 2. Configuration (data, `priceback.savings_sources.config.watch`)

| key | meaning | default |
| --- | --- | --- |
| `fromHour`, `toHour` | Toronto hours (inclusive) the hourly probe runs | 6, 20 |
| `fallbackHour` | if no run finished today by this hour, run anyway (catches a saving only at warehouses the probe does not read) | `toHour` |
| `probeWarehouses` | Same-Day only: warehouse codes the probe reads (≤ 10). Empty = the first warehouse of the site's list | `[]` |
| `skipRestocks` | Same-Day only: a saving back in stock where it was listed before wakes no run (§3b). `false` = any new key wakes it | `true` |
| `enabled: false` | back to the fixed `start_hour` / `runs_per_day` / `days_per_week` schedule | — |

With `watch` set, `start_hour` / `runs_per_day` are ignored. A source with no probe for its type (blogs —
yepsavings) stays on fixed hours even if `watch` is set.

**Production, 2026-11-09:**

| source | schedule | probe |
| --- | --- | --- |
| `sameday_costco` | watched 06–20 | warehouses **1261** (ON) and **163** (BC) — the two ends of the country, so a drop that reaches the west later triggers its own run; ~35 s |
| `sameday_business_centre` | watched 06–20 | **1668** (Newmarket) and **1723** (Vancouver) — Business Centre storefront codes, not the Costco ones |
| `costco_coupons` | watched 06–20 | the page (0.1 s); the probe's fetch is handed to the run, never fetched twice |
| `costco_business_centre_web` | watched 06–20 | the page |
| `yepsavings` | fixed: daily 21:00 | third party: waits until every official source that can still run today has finished its run (§5c) |

Why two warehouses and not one per province: six took 100 s per probe; 15 probes a day would put nearly a full
run's worth of requests on Same-Day — the cost the change exists to avoid.

## 3. What "new" means

A probe and a run produce the same **keys**, one per saving (`services/savings/sources/index.js` `resultKeys`):

- Same-Day: `warehouse|sku|endsOn|saving`, at the probe warehouses, savings already ended left out;
- costco.ca: `skus|validFrom|validUntil|saving|channel`.

After a good run the keys are kept in kv_state `savings_watch:<code>`. A probe key not in that set = new → run.
Removals never trigger (the 00:05 list still holding last week's ended savings is *not* new). No keys on file
(first check after a deploy) → run at once.

## 3b. What wakes a Same-Day run (2026-12-12)

Same-Day lists only what is **in stock**, so a probe key is also new when a saving merely came back in stock. Since
2026-12-12 (Maxim: *"brainstorm and use the best strategy"*), each new key is sorted against the database
(`savingsRepo.classifyWatchKeys`) before it wakes the full run:

| the new key is | means | wakes the run |
| --- | --- | --- |
| no saving on file for its item, province, amount and end date | a new saving, a deeper amount, a new end date | **yes** |
| a saving on file, never listed at that warehouse (`saving_warehouses`) | the saving spread to a warehouse: it now counts there, for Deals and drops | **yes** |
| a saving listed at that warehouse before | back in stock | **no** |

Why the third is safe: every screen reads stock from `warehouse_stock_reads`, and the catalogue's stock pass writes
it three times a day (`Operations/Catalogue_Harvest_Orchestrator.md` §7). The saving and its warehouse are already
on file, so no drop is missed; the next woken run or the daily fallback refreshes the saving's own flags.

Measured on the 14 days before (2026-11-29 … 12-12, 63 full runs of `sameday_costco`): 25 runs (~36 min each, about
15 hours) had only the third kind at the probe warehouses and found no new saving (60 warehouse links elsewhere in
total, picked up later by the next run). 33 had a new saving, 5 only a new warehouse (2 to 20 links each); those
still run. Fewer runs also means fewer holds on the day catalogue run, which waits for the savings harvest.

Unsure = the old rule: if the sort fails, every new key wakes the run, and costco.ca (whose page is the whole source)
is not sorted. `check.signal` in kv_state (`newSaving`, `newPair`, `restock`) shows each probe's sort;
`check.newSavings` still counts every new key. Turn it off with `"skipRestocks": false` in the source's
`config.watch`, no deploy. Tests: `harvestSavingsWatch.test.js`, `savingsWatchSortDb.test.js` (dev DB).

## 4. The publish log — when each site actually publishes

`savings_watch:<code>.days[YYYY-MM-DD]`: `firstCheckAt`, `checks`, **`publishedAt`** (the first check of the
day that saw a new saving; a first-ever check is not counted), `runs`. 30 days kept. Shown on
`GET /api/admin/savings/sources` → `sources[].watch`.

**Tune the window from this log, not from memory.** After two or three weeks, if every `publishedAt` falls in
e.g. 10:00–13:00, narrow `fromHour`/`toHour` to that band (fewer probes) and keep `fallbackHour` after it.

Measured so far: Mon 2026-11-09 the Same-Day list was still last week's at 00:05 (8,732 of 27,362 ended) and
the new list was live at 13:13; Maxim saw it go up around 11:00. The costco.ca coupon book runs Oct 26 – Nov 22
(a new book every ~4 weeks); the Business Centre page changed on Nov 9 (two-week offers).

## 5. Restarts

- A run beats a heartbeat into `details.progress` (`{ done, total, heartbeatAt }`) at most once a minute.
- An open run with no beat for **15 min** (or past its timeout) was killed: it is closed `failed` with
  `details.interrupted = true` and the source **runs again at once**, at any hour, at most **3 times a day**.
- The next hourly tick does it, and so does a resume-only tick **17 min after boot** (past the 15-min window, so
  a run the old process is still finishing during the deploy overlap is not taken for dead).
- An interrupted run is never the day's run (rows closed the old way, error `abandoned …`, count as interrupted).
- The run starts over (it does not continue from the warehouse it reached): a 25-minute Same-Day read is I/O
  wait, cheap; resuming mid-way would need a staging table and a migration for no real saving.

## 5b. Runs started by hand

Admin · Harvest jobs starts any source now, for every warehouse (counts as the day's run, like a scheduled one) or for
one warehouse: a **scoped** run, never the day's run, the last run or the sanity baseline, and never resumed after an
interruption. `Technical/Admin_Harvest_Jobs.md`.

## 5c. A slot the tick missed (2026-12-22, #977)

A fixed-hour source runs at the first tick of its slot. When the tick is held (a restart, or the night catalogue run:
`_nightBusy()` skips every savings tick while it runs), the slot is caught up later the same day:

| source | caught up | why |
| --- | --- | --- |
| one slot a day: `costco_executive_offers` 02:00, `costco_ca_online` 04:00, `yepsavings` 21:00 | at any hour of its day, until midnight | it has no other slot that day |
| several slots a day: `costco_ca_online_watched` 10:00 and 22:00 | within 6 h, plus the slot's own hour | its next slot comes the same day |
| `config.catchUpHours` set | within that many hours (0 = no catch-up) | a setting always wins; blank or null is not a setting |

One rule, `catchUpMsOf` (`jobs/harvestSavings.js`), read by the tick and by the third-party gate. A third-party source
waits for an official slot source only while that source can still run today: its slot can still be caught up
(`slotCatchable`), or a later slot is ahead (`laterSlotToday`). Watched sources keep their own fallback run
(`fallbackHour`).

Why: on 2026-12-20 the night run held the tick until 09:05, past executive offers' 02:00 slot + 6 h + 1 h. It never
ran that day, and yepsavings waited all evening for it (`waiting_for_official`) and lost its day too. Bugs #429.

## 5d. Alerts and retries when a run does not end at 100% (2026-12-22, #978)

Maxim, 2026-12-21: *"if a run is completed with a status not at 100% to be notified and also rescheduled
automaticaly"*. One rule, `backend/lib/harvestRetry.js`, read by both harvests' ticks, the admin alerts, Harvest
jobs and the dashboard.

- **A problem** is a run that failed or was refused (`failed`, `blocked`), was partial (some warehouses failed), or
  wrote nothing (`sanity_skipped`).
  - A run cut on request (the stop switch, the night's end, a deploy) is not a problem: it saved what it read
    (`harvestStop.stoppedOnRequest`).
  - A run a restart killed is re-run by §5, never by this rule.
- **The push** (Admin alerts switch, `harvest_alert`, opens Harvest jobs):
  - When does it push? When a harvest goes wrong, when its retries give up, and once when it is back to normal. A
    harvest that stays wrong does not push again; the banner stays.
  - What does it say? The run's error in the source's own words.
  - Quiet hours: nothing pushes 23:00–08:00 Toronto. At 08:00 the net change of the night is pushed.
  - The first check after the deploy announces harvests already wrong (12-22 08:00: Executive offers empty).
- **The retries** (`HARVEST_RETRY_ENABLED`, **off**; the switch is on Harvest jobs):
  - **When:** 2 retries, 30 min and then 2 h after the run, inside the harvest's own hours.
  - **Which tick:** each retry runs at the first tick of the harvest at least that long after the run (savings at :05,
    catalogue at :35).
  - **Scope:** a partial run re-reads only its failed warehouses.
  - **Giving up:** the same error twice gives up early, with a "gave up" push.
  - **Attempts:** a watched source's own hourly re-run counts as an attempt.
  - **Night shards:** none; the night run owns them.
  - **Old rule:** with retries on, it replaces the catalogue's 2 h / 3 tries. With retries off, the old behaviour runs
    unchanged.
  - **Off:** each harvest says when a retry would have run (`action: would_retry`).
- **Replay** of production's runs 2026-12-08 → 12-22, checked every 5 min: 14 pushes in 14 days. With retries on, 20
  retries would have run: 13 Executive offers, 6 costco.ca online, 1 Business Centre.

## 5e. The completeness check after a good Same-Day run (2026-12-22, #980)

Maxim, 2026-12-22: *"A and B, and keep the status of C as a separate status"* (A is this check;
`Operations/Harvest_Dashboard.md` has all three). It is the savings tick's last step, after the retries:
`jobs/savingsCompleteness.maybeCheck`, rules in `lib/savingsCompleteness`.

- **Which sources:** each switched-on Same-Day source with a watch (`sameday_costco`, `sameday_business_centre`).
  - Probe warehouses: `config.completeness.probeWarehouses`, else the watch's own (1261 and 163; 1668 and 1723), at
    most 4.
  - `config.completeness.enabled: false` leaves a source out.
- **When:**
  - Inside the source's watch hours (06:00–20:00), at most 4 checks a day.
  - The day's first check: once a good run has ended today, else from 10:00.
  - Again after a good run that added savings, and after any good run while suspects wait for their second sighting.
  - Again 1 h after a check that could not read.
  - Never in the 20 minutes before the 08:45 stock read. A check stops 2 minutes before it, and after 15 minutes in
    any case. Why: the stock read skips its day when Same-Day is busy.
- **What it reads, per probe warehouse:** the source's savings list and every department of the warehouse's in-store
  shop, through the harvest's own client at its pace (400 ms). New-arrivals and popular rows are left out (they repeat
  the departments).
  - It compares what it reads with `savingsCompletenessRepo.storedSavingsAt`: the one-unit savings running that day
    (the warehouse's province day) and linked to that warehouse, **whatever source filed them**.
- **The second sighting:** a saving shown and not stored is a suspect (kept with the time it was first seen). It is
  confirmed missing when a good run of the source (over every warehouse, not scoped) started after that time, finished,
  and still did not store it.
- **The alert:** a confirmed gap is a harvest problem in the admin alerts (kind `savingsCheck`, status `gap`, same
  quiet hours as §5d). The push names the warehouse and two examples. It is back to normal once a check passes.
- **Kept:** `kv_state` `savings_complete:<source>`. It holds the latest check (each warehouse's counts and up to 50
  savings not stored, confirmed first), the suspects, and 30 days of results.
- **Switch:** `SAVINGS_CHECK_ENABLED` (Admin · Config, `crowd_verification`), **on** as asked. Off, no check runs and
  no alert is listed.

**Cost**, measured live on 2026-12-22 02:40 with the same reads:
- Per warehouse: about 130 requests and 3 minutes (1261: 137 requests; both Costco probes: 260).
- Per round: two sources × two probes ≈ 520 requests and about 12 minutes of the tick.
- Per day: at most 4 rounds, usually 1–2.
- DB: 2 small queries per warehouse per round, plus one `kv_state` write per source.

**First reading** (2026-12-22 02:40, before the check shipped): 1261 showed 349 savings and 163 showed 332, nothing
outside the savings list. 5 were not linked to the warehouse, all newer than the last run (12-21 18:05). That is the
case the second sighting exists for.

**First morning in production** (2026-12-22):
- **Costco, 06:43, after the 06:05 run:** Abbotsford 351 of 351 stored; Vaughan NW 346 of 354, 8 suspects.
  - Cause: three pairs left from 12-21 woke the run before Costco published the day's savings. The probe saw none of
    them (`newSaving 0`).
  - Costco published while the run read, about 06:05–06:15. Same-Day lists Vaughan NW first, so the warehouses read
    first got the list without them: 26 of the first 37 had none or one of the day's new savings, those read later
    6–16.
- **07:05:** the hourly probe compares with what the run read at the probe warehouses. It saw 9 new listings at Vaughan
  NW and woke a second run (07:05–07:40), which linked them everywhere.
- **07:47:** the second sighting read 705 of 705 stored. No push: a suspect is a gap only when a later run still misses
  it.
- **Why it healed, and the weak point:** Vaughan NW is read first, so a publication during a run shows at the next
  probe. If Same-Day listed the probe warehouses late, the early warehouses would stay short and no probe would see it.
  Proposed (Maxim's call): read the probe warehouses first in every Same-Day run, at no extra request.
- **Business Centre, 06:57: 376 of 379 stored.** The 3 show a saving on department pages but are not in the Business
  Centre's savings list, the only list its harvest reads:
  - Philadelphia Cream Cheese 2 × 500 g, $3 off to Dec 22, at 1668 and 1723.
  - Kraft Cheese Slices 1.25 kg, $2 off to Jan 3, at 1668.
  - Both are stored as Costco savings at the regular warehouses only. They stay suspects until the next Business Centre
    run, then become a gap.
  - Proposed (Maxim's call): when the check finds one, read that item at every Business Centre (about 3 requests each,
    11 Business Centres).
- **Cost in production:** Costco 247 requests in 6.4 minutes, Business Centre 260 requests in 7.0 minutes.

## 6. Page format drift (costco.ca)

The reader accepts every window and amount shape listed in `costcoWebSource.js` (`parseValid`, `readSaving`).
An unreadable tile keeps a text sample (`details.unreadableSamples`, ≤ 5). When ≥ 20 % of ≥ 5 tiles are
unreadable the run is marked `details.formatDrift` and the admin is emailed (Resend) with the samples — once per
day for a watched source, so a broken page does not email every hour. To fix: add the new shape to `parseValid` /
`readSaving` with a test on a saved copy of the page (`tests/fixtures/savings/`).

## 7. Checking it in production

```sql
-- the last runs, with what started them
select s.code, st.code status, r.started_at at time zone 'America/Toronto' started, r.details->>'trigger' trigger,
       r.items_found, r.savings_new, r.error
  from priceback.savings_source_runs r join priceback.savings_sources s on s.id = r.source_id
  join priceback.savings_run_statuses st on st.id = r.status_id
 order by r.started_at desc limit 30;
-- the publish log
select key, value->'days', value->'lastCheck' from priceback.kv_state where key like 'savings_watch:%';
```

`trigger`: `new_savings_listed`, `first_check`, `fallback`, `format_drift`, `resume_after_interruption`
(none = a fixed-hours source or a manual run).

## 8. costco.ca online savings: Costco's display-price service (2026-12-16)

Approved by Maxim on 2026-12-16 (*"2 with a fallback at 1"*). The "$450 OFF" a costco.ca product page shows under its
price is not in the page's HTML or JSON-LD: the page asks Costco's display-price service for it.

- **Request:** `GET https://gdx-api.costco.com/catalog/product/dispprice-api/v3/display-price?whsNumber=894&clientId=<cabc>&item=<item numbers, comma-joined, at most 20>&locale=en-CA&country=CA&state=ON`, header `Client-Identifier: <catalog_api_client_identifier>`.
  The item number, never the page's product id (404); 21+ items is a 400. The identifiers come from a product page's
  config ("PDP Price-Lite API V3"), read at the start of every run, with today's values as the fallback
  (`costcoDisplayPriceSource.FALLBACK_CONFIG`).
- **Answer:** `priceData[].displayPrice[].onlinePrice`, `discounts[].promotions[]` with `calculatedDiscountAmount`,
  `promotionStartDate` / `EndDate` (08:00Z, midnight on the **US** Pacific clock: `America/Los_Angeles`, never
  `America/Vancouver`, which keeps UTC−7 all year since Nov 2026) and the text "Valid for orders placed MM/DD/YY to
  MM/DD/YY" (preferred when present).
- **Two sources (migration 0094, type `costco_web`, `config.mode = "display_price"`, `onlineOnly: true`):**
  `costco_ca_online` reads every item the costco.ca catalogue harvest lists (~15,200, newest first) daily at 04:00
  Toronto (promotions start at 03:00 Toronto), `min_items` 5000; `costco_ca_online_watched` reads only the items on
  costco.ca online purchases of the last 45 days, at 10:00 and 22:00 Toronto, the fallback when the night read fails or
  a saving starts during the day. A display-price run is judged against the items it asked for (fewer than half read =
  nothing written), not against its last success.
- **Cost (measured 2026-12-16):** 15,238 catalogue items → 762 requests a night at one request per 600 ms, about 12
  minutes of one Railway worker (the delay, plus the service's answer time); egress is a few KB a request, not yet measured on Railway; the watched run is 1 request (7 items today). No paid service.
- **Failures:** a 403/429 ends the run as blocked; three failed batches with nothing read, or nothing read at all, is an
  error, never "0 savings"; an unreadable promotion is counted and sampled (`details.unreadableSamples`) and feeds the
  format-drift alarm (§6).
- The coupon book's "Online Only" tiles are read too since the same day (channel `online`), so both are online-only
  savings (see `Price_Drop_Sweep_Rules.md`, "Online savings").

