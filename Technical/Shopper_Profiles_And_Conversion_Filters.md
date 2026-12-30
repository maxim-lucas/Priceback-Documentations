# Shopper profiles and the conversion filters

**Asked (Maxim, 2026-12-01):** *"work the admin web version to include a lot more information about users and the
behavior leading to conversion (paid users), you can analyze the name to know the nationality (or origin) and the
gender, and save it in the database always, every new user get his name evaluated and saved after he creates the
account not during the signup … filters to manage the data on the dashboard: remove all receipts having savings only,
remove users with 1 time receipt on 1 item only … a median on real standard users, for basic grocery receipts …
filters also on the final subscriptions (gender, age range or family situation [can be guessed from their receipts of
costco], origin, mobile device age and type)."*

Decisions (Maxim, 2026-12-01): name reader = **offline lists first, Gemini when unsure**; age range = **estimated from
the first name**; "savings-only" = a receipt where **every item was bought on an instant saving**; consent: internal
analysis for marketing only, no declaration (Maxim's call; the Law 25 s. 8.1 profiling question was raised and
answered).

## What is known about a shopper, and where each value is defined

| Value | Source | Stored? | One definition |
|---|---|---|---|
| Gender (female / male) | the name | `shopper_profiles` (migration 0074) | `lib/shopperProfile.offlineEstimate`, `readAiAnswer`, `merge` |
| Origin (15 cultural regions) | the name | `shopper_profiles` | `lib/shopperProfile.ORIGINS` |
| Age range (18-24 … 65+) | the first name's popular decade | `shopper_profiles` | `ageRangeFor`; confidence 0.45 at most (0.3 for a name given to children today) |
| Household (baby / children / no children seen / not enough receipts) | receipt lines | no, read live | `FAMILY_SIGNALS`, `householdLabel`; SQL twin `shopperProfileRepo.signalSql` |
| Pet | receipt lines | no, read live | `FAMILY_SIGNALS.pet` |
| Phone type, maker, release year, age, tier | `devices` (brand, model) | no, read live | `deviceProfile`, `deviceAgeLabel` |

The name lists are `lib/shopperNameLists.js` (data only): first names with gender and peak decade, first names and
surnames that mark an origin, surname endings (`-opoulos`, `-ski`, `-sson`, `-zadeh` …) and particles (`El`, `van`, `di`).
A name in two origin lists tells none. Family-name-first names (`Nguyen Van Minh`, `Wang Wei`) are read as such.
A Hispanic or British surname alone is unsure (Filipino and Caribbean Canadians carry them): Gemini is asked.

## The background job

`jobs/shopperProfiles.js`, cron `7,22,37,52 * * * *` (production only, `lib/schedulerGate`): a count first
(`pendingCount`), the job and its `job_runs` row only when an account waits. Never on the sign-in path.

- Reads live accounts with no row, or whose `md5(name|email)` changed (`NAME_KEY_SQL`, beside `keyFor`).
- The text read: the account name, else `first.last@` from the email (never the address; Apple relay addresses skipped).
- Offline answer sure on gender, origin (≥ 0.7) and age → saved, `reader = offline`.
- Unsure → Gemini, **paid key only** (`backupApiKey: null`: a free tier may keep what it is sent), names only, 25 to a
  call, 100 names a run; past the cap the name waits for the next run. Gemini down or unconfigured → the offline answer
  is saved. `merge` keeps the surer answer per field.
- No name to read → `reader = none`, empty estimate.

**Cost:** 641 accounts in production (2026-12-01): the backfill is about 7 runs (under 2 hours), then a handful of names
a day. One Gemini call per 25 unsure names (Flash: well under a cent a call). A quiet tick is one indexed count.

## The dashboard (GET /api/admin/insights/conversion)

Query (all optional, additive; `insightsRepo.parseFilters`): `excludeSavingsOnly=1`, `excludeOneShot=1`,
`paid=payers|subscribers|credits|never`, and a label per dimension: `gender`, `ageRange`, `origin`, `household`, `pet`,
`deviceType`, `deviceAge`, `deviceTier`, `province`, `platform`, `membership`, `trial`.

Definitions, once each, in `repos/insightsRepo.js`:

- **Savings-only receipt** (`isSavingsOnly`): every live item line has `original_price > line_total`. Hidden with its
  drops when the filter is on. Production 2026-12-01: 7 of 482 live receipts.
- **One-shot shopper** (`isOneShot`): exactly one live receipt, with one item. Production: 4 of 208 scanning accounts,
  1 told a $75 drop, none paid.
- **Real standard shopper** (`isStandard`): scanned, not a one-shot, not only savings-only receipts.
- **Basic grocery receipt** (`isGroceryReceipt`): 5+ items, at least half in a known department, 60%+ of those food
  (`FOOD_DEPARTMENTS`: Pantry, Fresh Produce, Dairy, Baked Goods, Frozen Food, Deli, Beverages, Meat, Seafood,
  Meat Alternatives).

New in the answer: `segments` (one-shot counts and what they were told, savings-only receipts, standard accounts; counted
before the filters), `typical.standard` (medians for all / paid / never paid: receipts, items per receipt, basket, days
between receipts, days to the first drop, drops and savings told), `typical.grocery`, and breakdowns by gender, age
range, origin, household, pet, phone type / age / tier, receipts scanned, first receipt size and usual basket, each with
the share of payers. The web desk's Dashboard has the filter bar; the account page has a Profile panel
(`report.profile`, `shopperProfileRepo.forUser`).

**Income (2026-12-29, Priceback #1006, additive):** every group also carries `paidCad`, what its accounts paid, ever:
funnel, breakdowns, best segments, stores, cohorts, one-shot shoppers. It is the desk's one income rule
(`adminConsoleRepo.paidBySub`), not the "paid" of this page: see `Operations/Admin_Dashboard_Metrics.md`, *The income
everywhere*.

## Production steps

1. Apply `0074_shopper_profiles.sql` on production with its ledger row (before the deploy).
2. Merge (Railway deploys). The cron fills existing accounts in about 2 hours.
3. Deploy the web desk (`npm run deploy` in Priceback-Admin): an older backend ignores the new query and the panels
   that need the new fields stay hidden.

## Tests

`tests/shopperProfile.test.js` (lists, Gemini request/answer, phone table, line signals, the job with a fake Gemini),
`tests/insightsConversion.test.js` (filters, definitions, medians), `tests/shopperProfileDb.test.js` (dev database: the
job re-reads a changed name, the SQL signals equal the JS ones, the report's profile, the insights with filters),
`dataCleanupRegistry` (the table goes with its account). Web desk: `src/lib/insights.test.ts`.

## Family and friends left out of the dashboard (2026-12-01, later the same day)

> *"exclude shoppers from egypt or having the same postal code K1W 0P9 (these are always my family and friends) i will
> send you a list later … only from the dashboard as irrelevant"* (Maxim). Detection: IP country + the list + K1W 0P9;
> family accounts were mostly made before the real users came in (around 2026-10-03).

- **One rule:** `lib/dashboardExclusions.js`. Out when ANY matches: postal code in `postalCodes` (default `K1W0P9`), the
  country the app last opened from in `countries` (default `EG`), the email or account id in `accounts` (Maxim's list),
  or `createdBefore` set and the account's Toronto day (`displayTime.adminDay`) before it (default: off; 20 accounts were
  made before the launch week of 2026-09-28). Stored in `app_config` `DASHBOARD_EXCLUSIONS`, edited on the Dashboard
  ("Family & friends left out" panel), routes `GET/PUT /api/admin/dashboard-exclusions`.
- **Dashboard only:** `insightsRepo.conversion` drops them (with their receipts) unless `includeFamily=1`; nothing else
  reads the rule. `segments.familyExcluded` says how many.
- **Country:** `users.ip_country` / `ip_country_at` (migration 0075), written on app open (`GET /api/me/bootstrap`) by
  `lib/ipCountryStamp` at most hourly per account and only when it changes; read offline by `lib/ipCountry` from
  `lib/ipCountryRanges.json` (AFRINIC's public allocation file: 176 IPv4 ranges + 22 IPv6 blocks for Egypt), rebuilt with
  `node scripts/build-ip-country.js <url> EG`. The IP itself is never stored. Registration country: a VPN reads as its
  network's country. Only accounts that open the app after the deploy get a country.

## Phone OS: every signal, Android when nothing says iOS (2026-12-01)

> *"the os detection is not accurate … the samsung is android but it is not in the dashboard, the pixel same, anything
> that isnt IOS is android we dont support other os yet … improve the data and the device and os detection on signup"*

- **One rule:** `lib/accountOs.resolveAccountOs`, fed by **one** query, `usersRepo._osSignalSql` (account list, account
  report, segments, dashboard, profile; the segments' inline copy was folded in). Order: the latest device's reported OS
  → the build's own platform (`users.app_platform`, X-App-Platform, 3.0.7+) → the session's platform → the latest
  device's brand / model (Apple, iPhone, iPad → iOS; any other maker → Android) → an Apple sign-in → **Android,
  source `assumed`**.
- **At signup:** `GET /api/me` (called at sign-in) now stamps the app build and the IP country, not only the first
  bootstrap.
- **Production, 2026-12-01:** before, 113 of 641 accounts had no OS (93 of them carried the app's own stamp, never
  read); after: Android 220 (device 106, app 93, assumed 21), iOS 421 (device 237, app 161, session 22, Apple 1).

**Update (2026-12-01, later):** each postal code carries its own optional date. Defaults: `K1W 0P9 before 2026-10-03`
("combined"), `J0N 1P0` and `J7R 3M9` at any date ("with or without the date for now", Maxim). On the desk: one code per
line, `before YYYY-MM-DD` optional. Production: 3 K1W 0P9 accounts, 2 J0N 1P0 (Aug 17, Oct 8), 3 J7R 3M9 (Aug 12–20) left out.

## Marketing stats, stats per store, app usage (2026-12-03)

**Asked (Maxim, 2026-12-03):** *"the average price drops, the lowest, the maximum; the min price drop that convert the
user at 100% (if found); the average age range for users, the minimum conversion window in days and the maximum …
any useful stats that can help us marketing … also add the stats per store … the stats per screen used, what is the
most used screens, the most searched items … the % of the drops per receipt"*.

All computed in `repos/insightsRepo.js` (pure, under the dashboard's filters: picking a store, an age range or "Paid"
narrows every number), answered as `marketing` by `GET /api/admin/insights/conversion` (additive). Web desk:
`src/pages/DashboardMarketing.tsx`, below "What came before paying".

| Panel | Definition (one each) |
|---|---|
| Price drops told | every drop told (saving > 0): count, lowest, median, average, 75%, highest; the first drop of payers against shoppers who never paid (`spread`) |
| Drops per receipt | live receipts: share with at least one drop, drops per receipt, drops per receipt that got one, share of items that dropped (a line told twice counts once), the saving as a % of the receipt's total (`perReceiptStats`) |
| The drop that converts | per shopper, the **biggest single drop told before paying** (never paid: until now). The lowest amount T where **every** shopper told T or more paid, over at least `MIN_GROUP` = 3 shoppers (a 100% of one shopper says nothing); else "not found yet", and the amount with the best paid rate with its lift over the overall rate (`thresholds`). The same over the **total savings told** before paying. Paid rate by the biggest drop's amount ($2, 5, 10, 20, 50 steps) |
| Drops told before paying | paid rate by 0, 1, 2, 3–4, 5+ drops told |
| Conversion window | signup → paid, first receipt → paid, first drop → paid, in days: lowest, median, average, 75%, highest; what payers had before paying (receipts, drops, savings) |
| How fast they scan | paid rate of shoppers who scanned on the signup day, within the week, later, never |
| Age | estimated from the first name (rough): average age (each range's middle: 21, 29.5 … 70) of everyone and of payers, the commonest range, the best paid rate (over `MIN_SEGMENT` = 5 shoppers), paid rate per range |
| Best segments to target | every value of every dimension (store, province, phone, age, origin, household, membership, referral …) over 5+ shoppers, Unknown left out, ranked by paid rate, with its lift (× the overall rate) |
| Per store | every shopper with a live receipt at the store (one who scanned at two stores counts in both; "only here" says how many scanned nowhere else), its receipts, drops per receipt, drop amounts, paid rate (`storeStats`). Also a **Store** filter and a **Store** breakdown in "Who pays" (`DIMENSIONS.store`: the one store, "Several stores", "No receipt") |
| How the app is used | `GET /api/admin/insights/usage?sinceDays=` (`usageEventsRepo.insights`, table `app_usage_events`): screens opened (from 4.0.5), searches with the words, how often each found nothing, warehouses looked at, per Toronto day. Admins and family & friends left out unless "Family & friends included" is on. See `Technical/App_Usage_Tracking.md` |

Tests: `backend/tests/insightsMarketing.test.js`.
