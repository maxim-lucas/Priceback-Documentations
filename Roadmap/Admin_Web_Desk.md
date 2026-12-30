# The admin desk on the web (admin.priceback.ca)

Maxim, 2026-11-30: *"build the entire admin backend on the admin.priceback.ca, it is easier to approve price
drops too with option to regroup price drops per user or per product or per warehouse or by ending date … i hope
this isnt in the same repo … a design based on the app design … i hope the admin on web can be quicker than the app
one"*, then *"with a root menu, sections"*, *"add lots of features that can be more useful on a web admin that were
limited in a app desk … more flexibility to help me manage the full app"*, *"design it also as a intranet website, a
menu, pages, header, footer"*, and *"the side menu … too dark … integrate few colors template that i can choose from
in the settings section"*.

## Decisions

| Question | Decision | Why |
|---|---|---|
| Where the code lives | **Its own repo, `maxim-lucas/Priceback-Admin` (private)**, on disk at `E:\StudioProjects\Priceback-Admin` (C: is full) | Maxim: not in the Priceback repo. The phone build and the backend stay untouched by web work |
| What it is | A static site: Vite + React + TypeScript, TanStack Query for the cache. ~85 KB gzipped | No server of its own: nothing to run, patch or pay for. Fast: lists stay on screen while they refresh |
| Where it runs | **Cloudflare Workers static assets** (free), custom domain `admin.priceback.ca` | Same account as the website; $0; no Railway memory |
| How it reaches the data | The **same `/api/admin/*` routes** as the app desk, on `https://api.priceback.ca` | One backend, one set of rules. A web feature that needs data the API does not give gets an additive route in Priceback |
| CORS | The API allows exactly `https://admin.priceback.ca` (Priceback #809, `backend/lib/webOrigins.js`); every other page stays refused | The M-4 deny-by-default rule always said "the day a web client appears, this becomes an allowlist" |
| Sign-in | Google Identity Services with the app's **web** OAuth client, exchanged once for a PriceBack session (`POST /api/auth/session`, like the iPhone app): 15-min access token in memory, rotating refresh token in the browser, refreshed under a cross-tab Web Lock | No new auth system. The API decides who is admin (`ADMIN_USER_SUBS`); a shopper signing in gets 403 on every admin route |
| One rule, one function | `src/shared/*` are generated copies of `Priceback/shared/*` (`npm run sync-shared`; `check-shared` fails a deploy on drift). Times: `displayTime` (Toronto for instants, a calendar day as itself) | Priceback CLAUDE.md. The app desk's badge and button rules are mirrored in `src/lib/dropLabels.ts` with their source named; moving them into `Priceback/shared` is phase 2 |
| Design | The app's design system v2 and logo, as an intranet site: header + top menu with a dropdown per section, page band (breadcrumb, title), the section's menu on the left, footer (API health, Toronto clock, shortcuts) | Maxim's asks. **Six themes** for the frame (Mint default, Emerald, Forest, Ocean, Slate, Sand), Settings · Appearance, saved per browser |

## Phases

Each phase ships when its screens do everything the app's screen does; until then the menu marks the tool **in the
app** and its page says so.

| Phase | Screens | Web-only extras |
|---|---|---|
| **1 (2026-11-30, built)** | Frame, sign-in, Home (tiles + Needs action + every section), **Price-drop queue**, Settings | Group by shopper / product / warehouse / ending date with group totals and "approve the group"; multi-select with a selection bar; keyboard (j/k/x/a/r, /, Esc); Ctrl+K go-to; CSV export; the view in the address (shareable links); colour themes |
| 1b (2026-11-30, live) | **Potential price drops** (unverified prices, clearance at other warehouses, held for low confidence; verify, verify and skip, not a real price, bonus, clearance send / skip; bulk), Settings · Live updates | Sort by claim end / saving / lines / province; evidence beside the receipt lines; lists refresh every minute; the tab title shows the drops waiting; opt-in desktop notification when they rise |
| 2 | Receipt review (photo beside the reading, line editor), Price lookup + price history | Side-by-side photo/reading; zoomable photo; history charts; bulk verify/reject on Potential; move `dropLabels` into `Priceback/shared` |
| 3 | Accounts (search, full report, credits, suspend/flag), Manage credits, Credit drift, Notifications to approve, User segments, Activity dashboard | Sortable/filterable tables of every account; cross-links shopper → receipts → drops → ledger; charts per day; CSV of any list |
| 4 | Price sweep, Harvest jobs, Tag reviews, Unlinked warehouses, Saving Window, Product names, Barcode feeder, Flyer scan, Data cleanup | Live job status (auto-refresh); drag-and-drop multi-file flyer upload; bulk name edits in a grid |
| 5 | Stores, Partners, Promo codes, Service health, Quotas, Incidents, App version; the Costco upload and the sweep interval of the old `/admin-console/` | Then retire `/admin-console/` (it stays reachable at `api.priceback.ca/admin-console/` until then) |

### First cut of phases 2–5 (2026-11-30, live, Worker version `78379f1f`)

Every menu item now opens a working page on the web (Priceback-Admin `main`); the "in the app" placeholder is gone.
The Home page is replaced by the **Dashboard** (tiles, Needs action, and the conversion insights of Priceback #811:
funnel, time to pay, what shoppers do before paying, breakdowns, monthly cohorts). Shared pieces: a sortable,
searchable table with CSV on every list, a settings editor for the server's settings routes, and a page error
boundary (a response shape a page did not expect fails that page only, with a notice).

**2026-12-01, conversion filters and shopper profiles** (Priceback `feat/shopper-profiles-insights`, Priceback-Admin
`feat/conversion-filters-profiles`): the Dashboard gets a filter bar (hide savings-only receipts, hide one-receipt
one-item shoppers, paid / subscribed / credits / never paid, gender, age range, origin, household, pet, phone, phone age
and tier, province, membership), the typical real shopper's medians, basic grocery receipts, the one-shot panel and
breakdowns with the share of payers; the account page gets a Profile panel. Definitions:
`Technical/Shopper_Profiles_And_Conversion_Filters.md`.

Still missing before a phase counts as done (the app's screen stays the reference until then):

| Phase | Missing on the web |
|---|---|
| 2 | Bulk verify/reject on Potential; `dropLabels` into `Priceback/shared` (the confidence and re-entry words are still mirrored in the web's `lib/dropLabels.ts`) |
| 3 | Charts per day on the activity page; the ledger linked from a drop |
| 4 | Drag-and-drop flyer upload (today a multi-file picker, read one after another); bulk name edits in a grid |
| 5 | The old console's Costco upload and sweep interval; then retire `/admin-console/` |

Each page was built against the backend's routes (all 61 paths it calls exist in `backend/server.js`) but not yet
clicked through signed in: step 5 of the go-live below covers it.

### Second pass (2026-11-30, Maxim's review, Worker `8c30071b`)

Maxim: *"the receipt viewer should be really advanced compared to the mobile app … price history as a chart … the
price lookup should have all surrounding warehouses with their prices and search radius configuration"*, *"it should
work as a web"*, *"products everywhere should also show the product image"*, *"not in a separate tab … a popup"*,
*"the good/bad label, or any clicked already button … is not showing"*, and a compact layout for the sparse pages.

| Area | What it does now |
|---|---|
| Web behaviour | A shopper's name opens their full report; a product or its item number opens the product page; a receipt opens the receipt. Quiet links (`.ent`), never the bright hyperlink. Product pictures on every product row (`GET /api/admin/products/images`, batched per page). Every picture opens in a popup over the page; a click outside closes it |
| Receipt reviewer | Compact overview on top (warehouse, dates, shopper name · province, figures, status, confidence) with every review state shown as it stands (✓ Reviewed with its time, ✓ Good / ✓ Bad, parser flag); the photo in a viewer with zoom levels (fit, fit width, 25–800 %, wheel, drag, double click, overview map), rotation, contrast / brightness / grey / invert, full screen, OCR capture switcher; lines edited in place, one added at a time; **Find** per line: item number start × name (starts with / contains) × price, crossed into one list, plus the lists by number, name and price, in a popup to pick from (`GET /api/admin/receipts/:id/candidates`); *Fix automatically*; header editor; reject with the reason list and the reverse-drops flow; file facts (`GET /api/admin/receipts/:id/file`: size, type, dimensions, upload time, key, etag); OCR text with search and copy; previous / next with `[` `]`; unsaved-edit guard |
| Product page | Picture, names, links out, current price at the place, price-history **chart** (official and community step lines, sightings by tier, savings bands, hover), prices at every official warehouse around a centre with a radius (5–500 mi or km) and a count (`GET /api/admin/prices/nearby`), savings, every price on file |
| Price-drop queue | The four sending switches and the automatic-approval summary; confidence filters with counts; the score on each row; *Re-check* on Same-Day; a units picker; a details panel (checks failed / notes / passed, re-entry, balance, links); receipt and other-read links |
| Dashboard | Each funnel step also shows its share of everyone who signed up |
| Compact pages | Plain values as a grid of small facts, nested data as folding cards side by side, job cards in a grid with their details folded, settings in columns |
| App desk | Receipt review shows the shopper's name and province (`adminReceiptView.ownerText`, next build) |

Backend: Priceback #812 (file facts, nearby prices) and #813 (line candidates, product images, `ownerName`). The web's
`src/shared/app/*` are now synced copies of the app's own receipt-editing rules (`adminEditForms`, `adminAutoFix`,
`adminQualityCheck`, `receiptMath`, `receiptReviewTotals`), so the web edits a receipt exactly as the app does.

### Third pass (2026-11-30 evening, Worker `a99a9339`)

| Area | What it does now |
|---|---|
| Potential · Held for low confidence | Select several, approve or reject them through the queue's bulk route; a single reject asks first |
| Activity | One small bar chart per counter per **Toronto day** (14 / 30 / 90 / 365 days), a table and CSV (`GET /api/admin/activity/daily`, Priceback #816; a test pins the days' sum to the overview's counters) |
| Costco price file | The old console's price-file preview / import and product photos (many files or a folder), on the admin's session (`/api/admin/costco-import/session/*`, `PUT /api/admin/product-images/:store/:sku/session`, #816). The sweep interval was already on Price sweep. `/admin-console/` can retire once Maxim has used it once |
| Receipt review | The picture card sticks under the overview bar and reaches the window's bottom (it was a fixed `100vh − 250px` guess). The OCR captures stay as they are: the stored photo, then the copies Vision read (1200 px, then 2000 px when the first read was unsure) |
| Costco is apart | Store on every row (queue, held drops, receipts list and page, Potential cards); a warehouse only for Costco rows; `.97` clearance, costco.ca link and clearance actions only on Costco cards (`shared/costcoPriceRules` synced, Price_Drop_Sweep_Rules rule 13) |
| Install guard | `npm run check-locks` / `npm run reinstall`: refuses `npm ci` while a process runs from `node_modules` (a dev server left running since the morning broke an install) |

Still missing: `dropLabels` into `Priceback/shared`; retiring `/admin-console/` (after Maxim has used the web Costco
price file once).

**2026-12-03 (Priceback-Admin #14):** the ledger linked from a drop (the account page's Credit ledger panel, the line's
`drop:<line>:<cents>` charges marked), flyer pages by drag and drop (read one after another, with a page count), product
names edited in a grid ("Save n changes"). Dashboard (Maxim): opens on Today; Needs action is a bell in the header on
every page; no price-checker counter; "From signup to paying" right after the cards, the rest in tabs (Shoppers,
Conversion, Stores & price drops with a store menu, Segments & cohorts, App usage, Left out); the filters fold under
their header; admins and partners are left out of every counter by default with family & friends (Priceback #845,
`lib/dashboardExclusions` `leaveOut`).

Later, desk-wide: an **audit trail of admin actions** (needs a backend table), saved views per list, notifications in
the browser when the queue grows, a print/PDF of any report.

## Go-live (phase 1)

| Step | State |
|---|---|
| 1. API allows the origin, `claimBy` on queued drops (Priceback #809) | **merged and live 2026-11-30 10:23** (`access-control-allow-origin: https://admin.priceback.ca` on `api.priceback.ca`) |
| 2. Google OAuth web client `695135372222-jgr8…`: add **Authorized JavaScript origins** `https://admin.priceback.ca` and `http://localhost:5173` (Google Cloud Console, project 695135372222) | **done 2026-11-30 by Maxim** in the console (the Chrome profile's account has no access to the project). Before it, Google answered "Error 401: invalid_client · no registered origin". Google applies it within 5 min to a few hours |
| 3. `npx wrangler login` once (Cloudflare account Prosoft Inc.) | **done 2026-11-30** (OAuth token on this machine) |
| 4. Point `admin.priceback.ca` at the Worker: delete the `admin` CNAME (→ Railway) and its `_railway-verify.admin` TXT in Cloudflare, then `npm run deploy` (the Worker's custom domain creates its own record). Remove the Railway custom domain `43196a7c…` | **done 2026-11-30**: records deleted, Worker `priceback-admin` deployed (version `d56e33ae`), `https://admin.priceback.ca` answers 200 with the CSP; Railway domain removed. The old console stays at `https://api.priceback.ca/admin-console/` |
| 5. Sign in on admin.priceback.ca, approve one drop, check it left the app desk too | after 4 |

## Known follow-ups

- `priceDropQueueRulesDb.test.js`: 4 tests fail on `main` too (a Same-Day listing fixture on the dev DB), found while
  testing #809. Not caused by it; to look at.
- The app desk's pending-tab rule (`isHighConfidence`) and the badge rules live inside the app screen file: phase 2
  moves them to `Priceback/shared` so the phone and the web read one copy.

**2026-12-01, audit and Partners** (Priceback `feat/dashboard-exclusions-partners`, Priceback-Admin): every `/api` call
the desk makes was checked against the server's routes (all exist) and every list it reads against the real answer.
Fixed blanks: Partners (read `stats.*`, the server sends `summary.*`), Promo codes (`discountPct`/`expiresAt` vs
`subDiscountPct`/`creditBonusPct`/`endsAt`), Tag reviews (price and end date are in `parsed`), Accounts (receipts and
last seen: the server list now sends `receiptCount` and `appSeenAt`); the Incidents page showed 601 sign-in refusals as
"$601.00" (a `total` under `auth` is a count, `format.isMoneyKey`). Partners is a complete page: create, edit (name and
type now editable on the server), retire, codes (make, edit the deal until first use, dates, cap, end/reactivate),
statement + CSV, payouts, portal invite (emailed to an address typed in when the partner has none on file).


## Evolution (built 2026-12-04, Priceback #850, Priceback-Admin #15)

*"a new section for the evolution of the app by day, week, month and year for the main cursors (new accounts, receipt
scanned, price drops number, price drops total amount, subscribers, credit packages purchases) with categories"* (Maxim).

User Management › **Evolution** (`/evolution`), from `GET /api/admin/evolution?grain=&periods=&includeLeftOut=`:

| Metric | Category | Definition (one, shared with the overview) |
|---|---|---|
| New accounts | province | accounts created |
| Receipts scanned | store | receipts not deleted |
| Price drops sent | store | drop notifications |
| Price drops total | store | paid − lowest price told, × qty, in the period of the line's first notice (`DROP_AMOUNT_SQL`) |
| New subscribers | plan | first paid charge, never a trial or a credit pack (`_firstPaidSql`) |
| Credit packs bought / revenue | pack | top-ups, never sandbox (`_topupRowsSql`); revenue at the catalogue CAD price |

Toronto calendar periods (weeks start Monday); the dashboard's left-out accounts are excluded unless the toggle is on.
Each panel: the chart, the last period and its change, the categories with total and share (a click shows one), CSV.
`adminEvolution.test.js` pins that ten years of totals equal the overview's all-time counters.

## Accounts: plans, screen views, account dashboard (built 2026-12-20, Priceback #957, Priceback-Admin #44)

*"i need to see the subscription status, type of subscription (yearly, monthly, ..etc), the counts of saving screen uses
(all of them with filters not only the 200 accounts but all the accounts) also in the account page … an overview as a
dashboard, sub menu buttons to access the actions for every management"* (Maxim).

**List** (`GET /api/admin/users`, additive): each row carries `subscriptionStatus`, `subscriptionPeriod`
(monthly | annual | other), the plan product, trial / partner / sandbox, `subscriptionInForce` and `views` of one screen.
Filters `plan=inForce|free`, `subPeriod`, `subStatus`, `viewsScreen` (default `Deals`, the savings tab labelled
"Prices"), `viewsSinceDays`, `minViews`; `sort` + `dir` run over every matching account. `summary` / `total` count every
matching account, never the page; the desk loads every page (200 each) so its search and CSV cover all of them.

| Definition | One rule |
|---|---|
| Plan period | `storeProducts.planPeriod` (+ SQL twin `planPeriodSql`) of the last plan product (a credit pack never counts); `partnerDealOptions.purchaseKind` reads it |
| In force | `subscriptionGate.isCreditExempt` |
| Screen views | `app_usage_events` kind `screen` (app 4.0.5+), Toronto calendar window (`adminWindow`) |

Cost: one light query over all matching accounts per list load (61 ms on prod for 1,190 accounts, 2026-12-20).

**Account page**: sub menu Overview · Drops · Receipts · Credits · Subscription · Activity · Devices & sign-in · Profile ·
Full report (`?tab=`; a ledger link `?item=` opens Credits). The report gains `subscription.period / product / trial /
inForce` and `usage` (views per screen, all time and 30 days).

## Receipt merge (built 2026-12-22, Priceback #981, Priceback-Admin #53)

*"3 and a button on admin web desk to select multiple receipt to merge"* (Maxim). It came from a shopper's one Costco PDF
receipt, scanned as three print-preview screenshots (RC-89).

- **Receipt review:** a checkbox per row. Picking never opens the receipt, picks stay across filters and pages, and the
  CSV leaves the column out. Then *Merge N receipts…*, which is off with the reason unless the picks are 2 to 10 live
  receipts of one shopper and one store.
- **The drawer** runs the server's preview: the whole merge, written nothing. It shows how the receipts are merged
  (print-preview pages, two app screenshots, or the lines joined in scan order), the verdict, the figures to the cent,
  the warnings, the receipt kept (a choice when the lines are joined) and the lines it will carry. *Merge N receipts*,
  or the red *Merge anyway* when the lines do not add up. The kept receipt then opens for review.
- **Route:** `POST /api/admin/receipts/merge` (additive, admin only, a preview unless `dryRun: false`).
- **Rules:** `Technical/Receipt_Merges.md`. The server also merges print-preview pages by itself after an upload
  (Admin `RECEIPT_PRINT_PREVIEW_MERGE`).

## Layout rules (2026-12-22, Priceback-Admin #51, #52, #54–#58)

Maxim, 2026-12-22:
- *"anything having the same type of workflows shouldbe listed as this style or better for easier navigation and overview"*
- *"any action workflows should have a run button on the same line or tab so the admin can do his work easily"*
- *"a dashboard should only be measured and overview not so much details, on click i go to the details"*

| Page shape | Rule | Built on |
|---|---|---|
| A list of things of one kind (jobs, harvests, checks, ceilings, stores, codes) | One line each, grouped by type, with a status rail and a status word. Details open on a click. The action sits on the line: Run, a switch, a choice | `components/RunTable` (`CellText`, `StatusCell`, `DetailList`) |
| A page that mixes features | Tabs, like the account page. `?tab=` opens one. Use `remember: false` when the first tab must always open first | `lib/usePageTab`, `.dash-tabs` |
| A dashboard | Measures only, in tiles of one size; details open on a click. **Money first, then growth, then the rest, on every screen** (Maxim, 2026-12-29; it was growth first). The home cards alone have Growth and Price drops on the left, the money on their right (below) | Home (#55, #59, #61), `lib/activityCounters` |
| Settings | Only what the route accepts is editable. A `*Locked` flag or an env-pinned field is shown read-only, with where to change it | `SettingsEditor`, `lib/settingsLayout` |

- **Colours: basic families only.**
  - Rails in the run table:
    - green: done, live, open to everyone;
    - amber: needs a look, near a ceiling, full;
    - red: failed, at a ceiling;
    - grey: off, never run, not measured;
    - blue: running, admins only, not started.
  - **Every section of the dashboard has a colour of its own, never used by another** (Maxim, 2026-12-30: *"colors should never be repeated. so app
    usage and growth should never be the same, same for the green color. every section name should have a different color even Money vs Income they are 2
    different, keep green for money"*). #64:

    | Section | Colour | Section | Colour |
    |---|---|---|---|
    | Money | green | App use | pink |
    | Income | purple | Other scans | brown |
    | Growth | yellow | Watch | red |
    | Price drops | blue | Partners | grey |
    | Next 7 days | orange | Toward paying | turquoise |

    A new section takes a new colour: `src/styles.css` `.fam-<section>`, and its name in `lib/activityCounters` `SECTION_LABELS`. A test fails when two
    sections share a colour, or when one has none. The colours of a chart's own series (plans, credits) are inside its section and do not count.
  - **A card or a chart that has a category is filled whole with its colour, not only its top border: a rule for all cards** (Maxim, 2026-12-29). One rule
    in `src/styles.css` does it for anything with a `.fam-*` class. A tile with no category (Accounts, Segments, Partners) stays white.
- **Confirmations.**
  - Ask before anything that reaches shoppers or takes something away: running a job, opening a store to everyone,
    closing a live store, switching the Home banner on, switching off a promo code in force, flagging an account.
  - Use the app's words wherever the app has the same action.
  - Moving between two held states (store off and admins only) asks nothing.
- **Read only the fields the server sends.** Check each field against the route before showing it. #58 found two
  switches that never worked because of fields the server never sends.
- **No invented thresholds.** Late, stalled and warning lines come from the app or the server, or from Maxim.
- **Replacing a table keeps its CSV download.**
- **Each rule module ships with tests.** `src/lib/*.ts` gets a `*.test.ts`, with mutation checks. Each route a page
  reads has a demo fixture (`src/lib/demo.ts`, opened with `?demo`).
- **After a deploy, the first live load can be blank** ("Failed to fetch dynamically imported module") while the new
  files reach every Cloudflare location. A reload fixes it.
- **Cloudflare builds and publishes the site by itself on every merge to `main`** (GitHub check *Workers Builds:
  priceback-admin*, about a minute). Merge, wait for that check, look at the live page. A `npm run deploy` on top only
  makes a second switch-over, and a second blank moment.

## Money first, one drops table, readable account tabs (2026-12-29, Priceback #1005 #1006 #1010, Priceback-Admin #59 to #63)

Maxim, 2026-12-29:
- *"the admin screen for drops is not showing enough details or show id for receipt without helping me, no amounts, no
  date. two tables same concept but different structure. unify the table and make it easier to manage. same for all
  accounts tabs (full report is unreadable in this structure)"*
- *"i need a full money income integration on all main features and graphs"*
- *"money should be on top on the homepage, and also prioritized on any screen. for the activity cards on homepage
  dashboard, the 2 growth cards below them the 2 price drops cards"*
- Later that day: *"the dashboard cards, move the Growth and Price drops sections on the left instead of the right so the
  money and next 7 days sections be on the right of them"*

**Home cards.** Left: Growth over Price drops. Right: Money over Next 7 days and Toward paying. On a narrow window the
groups stack and the money is on top. The place is one rule, apart from the ranking (`lib/activityCounters`
`ON_THE_LEFT`): the Activity page, one flow of tiles, stays money first.

**A card opens what it counts.** Every card of the home page opens a list; the three of *Next 7 days* too since #63 (Renewals expected, Trials
ending, Will not renew), the soonest end first. A new counter gives the server's name of its accounts (`accounts` in `lib/activityCounters`), and the
link follows from it: the page's period, and the left-out accounts while they are counted. The Accounts page names the list by the card's own words
(`activityName`). On the server the number and the list come from one read, so they cannot disagree.

**App usage, the Shopping list tile.** How many shoppers added a product, how many opened the list, and who did only one of the two: a product can be added
from its price without ever opening the list. Each number opens its accounts, where the Accounts page counts the same ones (Shoppers or Everyone chosen).
See `Technical/App_Usage_Tracking.md`. The tab is two full rows of tiles: a new tile needs the room of another one.

**Income.** One figure everywhere: the server's Total gain (`Operations/Admin_Dashboard_Metrics.md`). The site never
computes it. Three sources, three purples on every chart, the income's colour (`lib/income`): monthly plans, yearly plans, credit packs.
Where the accounts counted are not all the accounts, the label says so ("Income from open accounts").

**Account tabs.** Overview · Plan and payments · Credits · Drops · Receipts · Activity · Phones & sign-ins · Profile ·
Full report.

| Tab | What a line says | Rule module |
|---|---|---|
| Drops | One table for the drops told and the locked ones: product, receipt (store, day, warehouse), paid → now, saving, credits, told, claim by, state. Under the state: one button, Lock or Unlock, and *Notify the shopper* for an unlocked drop not announced yet (`Technical/Admin_Block_And_Drop_Locks.md`) | `lib/accountDrops` |
| Plan and payments | One line per payment or plan change, with its amount; a purchase that is not income says why | `lib/accountReport` |
| Credits, receipts, activity, phones | Plain words, one line per item, totals and CSV | `lib/accountReport` |
| Full report | The same tables one after the other, money first. The raw answer is folded at the bottom | `components/AccountSections` |

- A receipt is named by its store and purchase date, never by its id.
- An Android phone has no sign-in to list: it signs in with Google directly, and only iPhones open a session here.
- **Tables:** `DataTable` columns take `whole` (an amount or a date never breaks) and `min`; on a narrow window the table
  scrolls in its own box. Buttons belong in the state cell, not in a column of their own that a laptop pushes off screen.
- **Page tests without a browser:** `src/test/draw.tsx` draws a page to text from the sample data (`src/test/browser.ts`
  first). `pages/money.test.tsx` holds "money first" and the colours on every page, `pages/usage.test.tsx` the App usage tab and the
  lists the cards open, `pages/account.test.tsx` the account tabs, also with an almost empty account and with a server that does not send
  the new fields.
