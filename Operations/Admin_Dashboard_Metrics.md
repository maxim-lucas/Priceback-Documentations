# Admin dashboard — what each number means

Screens: Admin console → **Dashboard** (`src/screens/AdminDashboardScreen.js`) and the web desk's home
(admin.priceback.ca). Route: `GET /api/admin/overview?sinceHours=`: every row below is computed over the window the
toggle picks (**Today / 7 days / 30 days / All time** on the web, Toronto days; `sinceHours=all` is all time).
Reads: `adminConsoleRepo.overview()` → `businessCounters()` in the app repo.

Rows, in screen order:

| Row | Value | Subtitle | Source |
|---|---|---|---|
| New accounts | accounts created | total accounts | `users.created_at` |
| **Price drop notifications** | notifications sent | — | `price_drop_notifications.sent_at` |
| **Price drops amount** | CAD | — | per notified receipt line: `(paid unit price − lowest notified price) × quantity`, floored at 0 — same formula as the monthly re-engagement summary |
| **User subscribed** | distinct accounts with `INITIAL_PURCHASE` or `free_trial` | trials · renewals | `subscription_events` |
| **User bought credits** | distinct buyers | packs bought | `topup_refs.created_at` |
| **Total gain** | CAD | subscriptions · credits | see below |
| Receipts scanned | live receipts, by the day they were **scanned** | — | `receipts.created_at`; a receipt the server saves later from an old scan is dated by its scan (Bugs #445) |
| **Price tag scanned** | tag reads | — | `price_points` with source `price_tag_scan` |
| **Price checker scanned** | Price Checker lookups | how many found a price | `price_checker_scans` (migration 0016) |
| Sign-in refusals | needing action | total refused | `auth_outcomes` |
| Scheduled jobs that failed | — | — | `job_runs` |

## Total gain — how it is priced

- **Official catalog prices in CAD, not store payouts.** Each paid charge is priced at
  the `subscription_plans` (monthly/annual) or `credit_packs` price whose country
  currency is `CAD`. It is the price the shopper was shown — **before** Apple/Google
  fees and taxes. A product id with no CAD catalog row adds nothing (never a guess).
- **Paid charges** = `INITIAL_PURCHASE` + `RENEWAL`. `free_trial` costs nothing and is
  excluded. Credit packs come from `topup_refs` (not from `NON_RENEWING_PURCHASE`
  events, which would double-count).
- **Sandbox is excluded everywhere** — `subscription_events.is_sandbox`, and for packs
  the `credit_ledger.is_sandbox` row carrying the same `ref`.
- **One charge, one row.** The RevenueCat webhook and the client `/subscription/sync`
  can record the same purchase under different event ids, days apart: two rows of one
  account and one plan less than 25 days apart are one charge (`SAME_CHARGE_DAYS`, Bugs #405).
- A plan given with a partner code is never money.
- Play product ids carry a `:base-plan` suffix; it is stripped before matching.

## The income everywhere (2026-12-29, Priceback #1005 and #1006)

Asked by Maxim: *"a full money income integration on all main features and graphs"*. It is the Total gain above, defined
once (`adminConsoleRepo._moneyRowsSql`: one row per payment, source `monthly`, `annual` or `credits`) and only read elsewhere:

| Where | Field |
|---|---|
| Evolution | `metrics.incomeCad`, by source |
| Activity dashboard | `days[].incomeCad` |
| An account's report | `income` (total, plans, credits, each payment) |
| Accounts list | `paidCad`, `lastPaidAt`, `summary.paidCad`, `summary.payers`; `paid=ever` or `never`, `sort=paid` |
| User segments | `payers` and `paidCad` per row, `totals` |
| Conversion tabs | `paidCad` per group, funnel included |

**The totals are not over the same accounts**, on purpose. Where they are not all accounts, the desk says so:

| Figure | Accounts counted |
|---|---|
| Total gain, Evolution, Accounts list | all (the dashboard's left-out accounts aside) |
| Conversion tabs | open ones: not suspended, not waiting to be deleted, not left out |
| User segments | not waiting to be deleted (left-out ones counted) |

So a shopper who paid and then asked to be deleted is in the first figure only.

**"Paid" on the conversion tabs is an older, different rule**: a plan that has started and not ended, or a first credit
pack (`insightsRepo`). A shopper whose plan ended counts as "never paid" there although their money is in the income.
Open question for Maxim, 2026-12-29.

## Next 7 days (the web desk's home)

What is true now, whatever the page's period (`adminConsoleRepo._outlookPlans`). A plan given by a partner code and the Guarantee year bill nobody: they are
in none of the three. Each card opens its accounts (`GET /api/admin/users?activity=`, Priceback #1010), read by the same function as its number.

| Card | Counts | `activity` |
|---|---|---|
| Renewals expected | plans in force, not cancelled, whose period ends within 7 days, and their price | `renewalsNext7Days` |
| Trials ending | trials, not cancelled, that end within 7 days, and what they would pay | `trialsEndingNext7Days` |
| Will not renew | cancelled plans and trials still running, whenever they end | `cancelledInForce` |

## Price checker scans (new table)

`priceback.price_checker_scans (id, found, scanned_at)` — anonymous by design: the
`/api/barcode/resolve` route is public, and the dashboard needs a count, not a person.
No barcode, IP, or device is stored. The write is fire-and-forget and never fails or
slows the lookup. Classified as `KEEP_TABLES` in `lib/dataCleanup.js`. **Counting
starts on the day the migration is applied** — there is no history before it.

Applied by hand (prod's drizzle ledger is hand-maintained): run
`backend/db/migrations/0016_price_checker_scans.sql`, then insert the ledger row
`hash = b8814abbc105f074ff863197c2669d680b00ae1b513ab57541e2b84d0633d54e`,
`created_at = 1790800000000`. Until applied, the row reads 0 and lookups are unaffected.
