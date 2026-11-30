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

Still missing before a phase counts as done (the app's screen stays the reference until then):

| Phase | Missing on the web |
|---|---|
| 2 | Receipt **line editor** and *Fix automatically*; zoomable photo; price-history **chart** (today a table); bulk verify/reject on Potential; `dropLabels` into `Priceback/shared` |
| 3 | Cross-links shopper → drops → ledger checked end to end; charts per day on the activity page |
| 4 | Drag-and-drop flyer upload (today a multi-file picker, read one after another); bulk name edits in a grid |
| 5 | The old console's Costco upload and sweep interval; then retire `/admin-console/` |

Each page was built against the backend's routes (all 61 paths it calls exist in `backend/server.js`) but not yet
clicked through signed in: step 5 of the go-live below covers it.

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
