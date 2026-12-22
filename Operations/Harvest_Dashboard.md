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

**Low is a comparison, not a failure (2026-12-22).** Read the source's runs before calling a Low a broken harvest. On
2026-12-21 Same-Day read Low with every run good (107 of 107 warehouses): its weekly (63) and 2-week (44) launches
were compared with the same point of the 4-week cycle, which holds the 11-23 Black Friday week (162 and 142). The
4-week launch (128) read Complete.

A source's status is its worst judged cycle. A **thin** warehouse has under half the live Same-Day savings of its
storefront's median (from `savings.flags.stock`, the warehouses each saving was read at). A **catalogue** read is
fresh (read within 30 h for a night read, a week and a half for a weekly one, with ≥ 85 % of its usual items), partial,
stale, failed or running.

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

## Use it

- On a launch Monday, after the morning runs: every official source should be **Complete**. Partial or Low → open
  Harvest jobs and run that savings source again.
- A thin warehouse on a day the rest are complete → run the savings harvest for that warehouse (Harvest jobs, pick the
  warehouse).
- Look ahead: the calendar says when the next 4-week launch comes and how many products it should bring.

## Cost

Read-only: four grouped queries (120 days of savings starts, the live savings per warehouse ≈ 0.4 s, today's runs, the
catalogue's last runs), kept 5 minutes per day in the API process. No job, no write, no new table.

## Also on 2026-12-07: usage by audience

Activity dashboard → App usage now picks **who** is counted: Shoppers (default; admins, partners and family & friends
out), Admins only, Partners/family & friends, Everyone (`GET /api/admin/insights/usage?audience=`). Admins are never in
"Shoppers", even without a user row.
