# Harvest dashboard: Costco's deal cycles, found vs expected

**admin.priceback.ca → Harvest dashboard** (`/harvest-dashboard`), API `GET /api/admin/harvest-insights?date=YYYY-MM-DD`.
Asked by Maxim on 2026-12-07: *"i need to have an average to the new savings number so when i see that Costco BC SD has
only 18 new savings that may mean that still partial harvest … predict the number of potential savings based on a date
and flag the harvest … with a status that updates"*.

## What a run's "new savings" means, and why the dashboard counts something else

A run's `savings_new` is what **that run** added after the earlier runs of the day. On a launch day the first run finds
almost everything (2026-12-07: Business Centre's 06:37 run 225 rows) and the next one says 18, or 0. That is not a
partial harvest. The dashboard counts **distinct products whose saving starts that day**, whichever run found them.

## Costco's cycles, learned from our own savings (`backend/lib/savingsCycles.js`)

A saving's cycle is its length, start and end day counted: **flash** 1–4 days, **weekly** 5–9, **2 weeks** 10–17,
**4 weeks** 18–31.

A **launch** of a cycle is a start day that stands out: at least 5 products, 3 × the cycle's median day, and a quarter
of its biggest launch. It falls on the cycle's dominant weekday (Monday at Costco) and on its cadence (the median gap,
snapped to 7, 14 or 28 days). Midweek spikes (Nov 18–20) and a small off-cadence Monday are not launches.

Measured on production, 2026-12-07:

| Source | Weekly (Mondays) | 2 weeks | 4 weeks |
| --- | --- | --- | --- |
| Same-Day Costco | 44–162 products | Oct 26, Nov 9, Nov 23, Dec 7: 127–175 | Oct 26, Nov 23: 76, 116 → **next Dec 21** |
| Same-Day Business Centre | learning (2 launches, 35 days apart) | 43–113 | learning |
| costco.ca coupon book | learning | 8–16 | none |
| costcobusinesscentre.ca | none | 6–8 | none |

A launch is compared with **the same point of the 4-week cycle** (the source's longest): a weekly launch on a 4-week
Monday carries 162, on a 2-week-only Monday 81. Otherwise a quiet Monday reads as partial.

## The statuses

| Status | Meaning |
| --- | --- |
| Complete | ≥ 85 % of what this kind of launch usually brings |
| Partial | 50–85 %: a run may have missed part |
| Low | under 50 % |
| Missing | a good run ended since the launch day and found none |
| Waiting | launch day, no good run since it began |
| Learning | cadence not known yet (one launch, or two an odd number of days apart): never judged, never decides |
| Predicted | a future date: what the cycles say should come |
| Fewer published | the launch day came in short, and the completeness check found every saving Same-Day shows stored: Costco published fewer (grey, never a problem) |
| Savings missing | the completeness check found a saving Same-Day shows still not stored after a later harvest run (red, a phone alert) |

**Low is a comparison, not a failure (2026-12-22).** Read the source's runs before calling a Low a broken harvest. On
2026-12-21 Same-Day read Low with every run good (107 of 107 warehouses): its weekly (63) and 2-week (44) launches
were compared with the same point of the 4-week cycle, which holds the 11-23 Black Friday week (162 and 142). The
4-week launch (128) read Complete.

**Re-checked 2026-12-22, against the live site: nothing is missed.** At Vaughan (1261), the stored savings match
Same-Day's list by end date. A scan of every department (4,296 items) found no saving badge outside Warehouse Savings.
All 107 Same-Day warehouses read 281–373 live savings each. Costco made the holiday coupon book 4 weeks long: on
costco.ca's coupon book, 33 of the 44 items starting 12-21 run to 01-17. So the 2-week cycle shrank (44) and the 4-week
grew (128). A launch keeps its verdict for its period, so this Low stays until the next 2-week launch (2027-01-04).

A source's **cycle status** is its worst judged cycle (C, below). Its **launch status**, the one a line shows since
2026-12-22, is the whole launch day read with the completeness check (A + B, below). A **thin** warehouse has under half the live Same-Day savings of its
storefront's median (from `savings.flags.stock`, the warehouses each saving was read at). A **catalogue** read is
fresh (read within 30 h for a night read, a week and a half for a weekly one, with ≥ 85 % of its usual items), partial,
stale, failed or running.

## The launch day, the completeness check, each cycle apart (2026-12-22, #980 + Priceback-Admin #50, live)

Maxim, 2026-12-22: *"A and B, and keep the status of C as a separate status"*. Three options were offered after the
12-21 Low: A, check against the live site; B, judge the whole launch day; C, keep each cycle's own verdict.

- **B, the whole launch day** (`lib/savingsCycles.launchDay`, `harvestInsightsRepo.dailyTotals`).
  - What it counts: every distinct product that started on the launch day, **whatever its length**.
  - What it is compared with: the same launch day before. First the same point of the longest cycle; else the days
    when the same lengths launch. The last 3 of them.
  - The first harvest day is left out: it held every saving already running.
  - Why: Costco moves savings between lengths (the holiday book went from 2 weeks to 4), and the total still says
    whether a launch came in whole.
  - 2026-12-21 reads: Costco 274 against 428 on 11-23 (partial, 64 %); Business Centre 48 against ~58 (partial).
- **A, the completeness check** (`jobs/savingsCompleteness`, `lib/savingsCompleteness`,
  `repos/savingsCompletenessRepo`). After a good Same-Day run, it reads every saving Same-Day shows at the watched
  source's probe warehouses: Warehouse Savings and every department.
  - The probe warehouses: 1261 Vaughan NW and 163 Abbotsford for Costco; 1668 East Gwillimbury and 1723 New
    Westminster for the Business Centre.
  - What counts as stored: a one-unit saving running that day and linked to that warehouse, **whatever source filed
    it**. The savings row's key is not the source, so a Same-Day sighting can link a row the Business Centre or
    costco.ca filed.
  - A saving shown but not stored is a *suspect*. It is *missing* only when a later good harvest run has not stored it
    either (the second sighting), so a saving Costco added after the last run is never an alarm.
  - A confirmed missing saving is a phone alert through the harvest alerts (§5d of `Savings_Harvest_Schedule.md`).
  - Schedule and cost: `Technical/Savings_Harvest_Schedule.md` §5e. Switch: `SAVINGS_CHECK_ENABLED`, on.
- **Together** (`lib/savingsCompleteness.launchStatus`):
  - **Savings missing**: the latest check confirmed a missing saving.
  - **Fewer published**: the launch day came in short, and a passing check covers it (no run added savings after it).
  - Otherwise, the launch day's own verdict.
  - A source's own health (failed, stale, wrote nothing) still comes first.
- **C, each cycle apart.** The cycle status (`savings[].status`, the worst cycle) is unchanged.
  - On the desk it is a small **Cycles: Low** pill beside the line's status, in the line, the details and the
    Launches tab.
  - The app's admin screen (`DashboardInsights.js`) still reads it.
- **On the desk:**
  - The line shows the launch day's numbers ("Dec 21 launch: 274 of ~428 (64 %)").
  - The details add the launch day and its reference days, then the check per warehouse: savings shown, stored, not
    stored, departments read, and each saving not stored, confirmed first.
  - Launches & coverage adds a "Launch day, every length" column and a Completeness check panel.
- **API:** `/api/admin/harvest-insights` adds `launch`, `launchStatus`, `completeness` per source and
  `overall.launches`. Every other field is unchanged.

## All harvests: every harvest on one line (2026-12-21, #975 + Priceback-Admin #47)

Maxim, 2026-12-21: *"a clear and modern tab to have the full harvests by type on 1 line, with more details on collapse
… main name, interval, status, last run, estimated savings, last run saving count, cycle"* and *"these errors should be
visible on the dashboard always"*.

- **The tab:** `/harvest-dashboard?tab=all` (the default; the old content is **Launches & coverage**). The last tab
  opened is remembered on the browser.
- **The groups:** Savings, Catalogue, Night run (the province shards) and Stock read.
- **The columns:** name, interval, status, last run, estimated savings, last run's savings, cycle, next run.
- **Opening a line** shows its details and its last runs. A link `#hv-<code>` opens that line and scrolls to it.
- **Status = health first** (`harvestDashboard.savingsHealth` / `stockReadHealth`). Off, running, failed (the
  latest finished run failed or was refused; a run a restart killed never counts), stale (no good run within its window:
  36 h for a daily source, 48 h for the stock read), wrote nothing, partial, ok. Then the launch status above.
- **The interval** comes from the schedule itself (`harvestSchedule.intervalOf` / `stockReadInterval`), said by
  `shared/harvestStatusText.intervalLine`.
- **The problems banner** sits on top of every harvest page (Harvest dashboard, Harvest jobs). Every failed, stale or
  never-good harvest is named there, linked to its line. The **Need attention** count is the banner's.
- **What follows a run that did not end at 100%** (2026-12-22, #978 + Priceback-Admin #48): a line under the status.
  - *Would retry today 10:05 · retries are off*
  - *Retry 1 of 2, today 10:35*
  - *Running again*
  - *No retry · the same error came back on the retry*

  The banner shows the same line, and the details say it in full. The server decides (`lib/harvestRetry`); the desk
  only words it.
- **Run buttons** (2026-12-22, #979 + Priceback-Admin #49; Maxim: *"i need to have the buttons on the harvest
  dashboard so i can restart a job if needed"*).
  - Each line's **Run** starts that harvest alone, after a confirmation, and reads "Running" while it runs.
  - **Run all** on the Savings and Catalogue headers starts the whole harvest.
  - A night shard says **Night**: it runs in the night run.
  - A button shows only where the server lists the source as `runnable`.

## Use it

- On a launch Monday, after the morning runs: every official source should be **Complete** or **Fewer published**.
  - **Savings missing:** open the line; it names each saving and its warehouse. Press **Run**, then check the line again.
  - **Partial or Low with no check yet** (one runs after the day's first good run, from 10:00): read that source's runs
    first. A Low with every run good is Costco's launch, not a missed read (above). Otherwise press its **Run**.
- A thin warehouse on a day the rest are complete → run the savings harvest for that warehouse (Harvest jobs, pick the
  warehouse).
- Look ahead: the calendar says when the next 4-week launch comes and how many products it should bring.

## Cost

The dashboard is read-only: five grouped queries (120 days of savings starts by cycle and in total, the live savings
per warehouse ≈ 0.4 s, today's runs, the catalogue's last runs) and the kept checks (`kv_state`), cached 5 minutes per
day in the API process. No write, no new table. The completeness check's own cost (Same-Day reads):
`Technical/Savings_Harvest_Schedule.md` §5e.

## Also on 2026-12-07: usage by audience

Activity dashboard → App usage now picks **who** is counted: Shoppers (default; admins, partners and family & friends
out), Admins only, Partners/family & friends, Everyone (`GET /api/admin/insights/usage?audience=`). Admins are never in
"Shoppers", even without a user row.
