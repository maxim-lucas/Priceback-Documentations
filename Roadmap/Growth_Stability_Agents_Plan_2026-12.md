# PriceBack — Usage analysis, growth, stability & autonomous-agent plan (2026-12-12)

> **How to use this page:** every initiative has an ID (S = stability, A = activation, C = claim/retention, V = virality,
> M = monetization, P = proactive, X = simplicity, O = operations/agents). Pick IDs; the next phase executes only those.
> Each line shows **Impact / Effort / Risk** and whether it needs **your decision (🟡)**, **money (💲)** or **an app release (📱)**.
> Approved 2026-12-12. **Status 2026-12-12:** E1, E2 and E4 are fixed (Priceback #912, Bugs #409); the `SUPABASE_DB_LIMIT_MB` part of S9 is done.
> Agents (O): O1–O3 built 2026-12-12 as `AI-HQ/` (8 departments, 9 agents, 20 skills); scheduling (O2) waits for Decision D-20261212-01. The rest of the menu is open for selection.

---

## Context

You asked for: (1) a deep analysis of how PriceBack is actually used, (2) how to make it more proactive, simpler and
more share-worthy so word of mouth and conversion grow, (3) scaling for the user surge, (4) a sweep of
errors (Sentry, Supabase, logs) to stabilise the app before something breaks, and (5) a multi-level persona-agent system so Claude runs the app day to day and
only escalates big decisions to you.

All numbers below come from **production, read-only, measured today**: Supabase SQL plus advisors, Railway logs from
01:01 to 05:36 UTC (a quiet night window, so peak will be worse), and a read of the code across the app, backend, admin, docs and social repos. It builds
on and does not repeat: `Marketing-Plan/15-growth-and-conversion-plan.md`, `17-product-led-spread-plan.md`,
`Roadmap/Scaling_Plan_By_User_Count.md`.

---

## 1. What the data says (the 10 findings that drive the plan)

| # | Finding | Evidence |
|---|---|---|
| F1 | **Growth is accelerating.** | 204 sign-ups this week (record), 508 in 30 days, 955 accounts. WAU 391, DAU 124. Spiky weeks (posts and creators): 122, 161, 133, 204. |
| F2 | **First-scan rate is falling — INTENDED (Maxim, 2026-12-12).** The app is now marketed as the place to check warehouse prices and daily savings, not as a receipt scanner; shoppers find Scan once inside. Read the scan rate as a secondary metric; activation = browsing prices / watching an item. | 28% ever scan a receipt (267/955). By cohort: earlier weeks 31–58%, **11-30 → 17%, 12-07 → 14%**. Receipts per week are flat at ~75 while sign-ups tripled. 153 of the 265 who ever scanned did it on day 0, so if the first session fails the user is mostly lost. |
| F3 | **What people do every day is browse prices, not scan receipts.** | Top screens (30 d): WarehousePrices 2,642 views / 201 users, Deals 2,211 / 211, Home 1,785 / 333, PriceHistory 871 / 138. Receipts 555 / 191, Scan 466 / 180. **185 of the 245 price browsers have never scanned a receipt.** |
| F4 | **"Expired" claims are mostly un-tapped, not lost (Maxim, 2026-12-12).** Most shoppers claim at the counter and never tap Claimed. Truly lost = the shopper never opened the app after the drop push (no `app_seen_at` after it). C1/C2 should measure that, not the tap rate. | 564 drop alerts sent; **87 claimed by the shopper (15%)**; **240 expired unclaimed ($1,202)** against $1,267 claimed. As much value expires as gets claimed. |
| F5 | **There is no word-of-mouth loop.** | 11 referred accounts out of 955 (1.2%), 7 referrers. No share card, no review prompt anywhere in code. The referral reward is 15 credits, about $1. Nothing happens after "Mark as Claimed", the happiest moment in the app. |
| F6 | **Conversion is at benchmark; the leak is upstream** (confirms doc 15). | 13 active subscriptions; 24 initial purchases + 8 credit packs, all time. Locked accounts pay at ~17%. |
| F7 | **Push volume is high and shows no visible effect.** | 2,525 scan reminders to 725 users in 30 d, while receipts stayed flat. Admin alerts: **1,533 pushes in 30 d to you** (noise). |
| F8 | **Searches reveal demand we don't serve.** | Top searches with zero results: ps5 / playstation (37), coors (9), touchland, squish. Electronics demand fits Best Buy (live in dev, off in prod). |
| F9 | **Onboarding is long and has walls.** | ~13–16 taps plus typing to reach Home, then 5–8 more to track one receipt. Sign-in is mandatory with no skip. Android won't create an account without the notification permission. The trial screen defaults to "Free tools only", which grants nothing. |
| F10 | **Most of the funnel can't be measured.** | Screen events exist only after sign-in. Onboarding steps, permission grants, the trial choice and which paywall entry led to a purchase are invisible. |

## 2. Stability & scaling findings (what could break as users grow)

| # | Finding | Evidence | Severity |
|---|---|---|---|
| E1 | ✅ FIXED #912 — **The Prices screen API is slow, on the most-used screen.** | `/api/me/warehouse-prices`: avg 1.4 s, **24% over 2 s, max 9.6 s** in a quiet window. Pool saturated (`waiting=2 total=10`). Hot SQL (pg_stat_statements): regular-prices `max(price_since)` CTE 2.0 s mean × 4,272 calls; "watched products" CTEs 0.7–4.2 s; `product_details facets` 0.3 s × 7,868; stock reads 0.34 s × 6,049. Search queries with 550+ bind parameters are logged. | 🔴 High |
| E2 | ✅ FIXED #912 (721 → 586 MB + daily bloat rebuild; S2 compute still a 💲 option) — **The DB no longer fits in RAM.** | 721 MB, up from 329 MB on 11-29. Cache hit **99.42%** (was 99.9997%). Micro compute = 1 GB RAM. Storage is fine (Pro, 8 GB); memory is not. | 🔴 High |
| E3 | **Catalogue tables are growing fast.** | `warehouse_stock_reads` 187 MB / 1.04 M rows, `product_regular_prices` 155 MB, `…_history` 104 MB / 705 K. They grow with products × warehouses × time, not with users. No retention policy. | 🟠 |
| E4 | ✅ FIXED #912 (migration 0088) — **Security: `priceback.partner_clicks` has RLS disabled** (Supabase "critical" advisory). Anyone with the anon key could read or write it. Fix: `ALTER TABLE priceback.partner_clicks ENABLE ROW LEVEL SECURITY;`, after checking the website worker writes through the backend or the service role. | advisor | 🔴 |
| E5 | **The OCR budget will be hit.** | 430 Vision units by Dec 12 → ~1,100 projected for December, crossing the 1,000 soft line: free users capped at 10/day and tag scans paused. With 3× sign-ups, the 5,000 hard cap means **every scan refused** for the rest of the month. | 🟠 🟡💲 |
| E6 | **Email limit.** | Resend 100/day vs drop-reminder emails at up to 100 per run. It saturates as users grow. | 🟡 |
| E7 | **Railway limit.** | `RAILWAY_USAGE_LIMIT=5` in config. If that is a hard spend cap, the API stops. Needs verifying. | 🟠 🟡💲 |
| E8 | **Auth noise.** | 7 d: 161 `verify_threw` on `/api/me/bootstrap`, 128 on `/api/me`. Need to classify: expired tokens or a real sign-in fault. | 🟡 |
| E9 | **Blind spot: Sentry is unreadable from this PC.** | No `.env` with `SENTRY_API_TOKEN` after the move to `D:\`. Crash data could not be read today. | 🟠 (needs you once) |
| E10 | **One API replica runs all 28 cron jobs** (scaling plan tier T1 starts at 1,000 accounts; we are at ~1,000 now). Harvests run for up to 47 min and 3.9 h inside the API process. | job_runs | 🟠 |
| E11 | Minor: 79 unindexed FKs (mostly lookup tables, low value), 14 unused indexes, Auth uses a fixed 10 connections, stale `SUPABASE_DB_LIMIT_MB=500` (should be 8,000), stale paths in `.claude/commands/wrapup.md` and CLAUDE.md, a merge artifact in `Task_Log.md`, a website contact-form key placeholder (`REPLACE_WITH_WEB3FORMS_ACCESS_KEY`, so messages may be lost). | | 🟢 |

---

## 3. The menu

### S — Stability & scaling (do first; nothing else matters if Prices times out)

| ID | Initiative | Impact | Effort | Risk | Flags |
|---|---|---|---|---|---|
| **S1** | **Fix `/api/me/warehouse-prices`.** EXPLAIN the 4 hot queries. Add covering indexes (e.g. `product_regular_prices(channel_id, product_id, price_since)`), precompute "latest price per product" into a small table refreshed by the harvest, cache the watched-product set per user, add a short-TTL in-memory/HTTP cache for public price lists, and cap search bind parameters. Target p95 < 500 ms. | 🔴 High | M | Low (read path; additive migrations) | — |
| **S2** | **Supabase compute Micro → Small** (2 GB RAM; ~+US$15/mo). Restores the cache hit and buys headroom for S1. Scaling plan T1. | High | XS | Low (a few seconds of restart) | 💲🟡 |
| **S3** | **Catalogue retention.** Keep 90 d of `warehouse_stock_reads` raw, roll older rows into daily aggregates; skip-unchanged writes in the regular-price history (the doc's ">5,000 rows/night" tripwire). | Med | S | Med (data deletion → keep a backup first) | 🟡 (retention window = business rule) |
| **S4** | **Close `partner_clicks` RLS** after checking the writer path. | High (security) | XS | Low | — |
| **S5** | **Budget tripwires before they trip.** Decide the December OCR ceiling, Resend plan, and verify the Railway cap. Add each to `/health` and to a daily SRE digest at 70/90%. | High | S | Low | 🟡💲 |
| **S6** | **Restore observability.** Sentry user token on this PC, plus a Railway log digest (5xx, p95 per route, pool waits) and a weekly Supabase advisor diff. Classify the 289 `verify_threw` (E8). | High | S | None | needs you once (token) |
| **S7** | **Move cron jobs out of the API** into the existing worker pattern (`workers/catalog.js`), then run **2 API replicas** (scaling plan T1). | High | M–L | Med | 💲 small |
| **S8** | **Custom API domain** (`api.priceback.ca`) shipped in the next build, so the host can move without a release (scaling plan T0 item still open). | Med (future-proof) | S | Low | 📱 |
| **S9** | Housekeeping: config row 500→8,000, stale paths, Task_Log artifact, contact-form key, admin-alert push noise (batch into a digest). | Low–Med | XS | None | — |

### A — Activation (biggest growth lever: F2, F3, F9)

| ID | Initiative | Impact | Effort | Risk | Flags |
|---|---|---|---|---|---|
| **A1** | **"Prices first" onboarding.** Let people browse prices and deals before signing in (it's what they use daily). Ask for sign-in at the first moment of intent: scan, watch an item, or claim. | 🔴 High | M | Med (auth gating; backward compatibility) | 📱🟡 |
| **A2** | **Watch from the Prices screen.** "🔔 Notify me if this drops" on any product. Turns 185 non-scanning browsers into tracked shoppers, and leads naturally to "Bought it? Scan the receipt and we'll get you the difference." | 🔴 High | M | Low | 📱 |
| **A3** | **Shorter onboarding.** Cut 4 slides to 1, postal code only (warehouse inferred), trial default = the free credits (not "Free tools only"), remove the Android notification wall (ask at the first drop instead). | High | S | Low (Apple 5.1.1 rule: no persuasion) | 📱🟡 (trial default) |
| **A4** | **"Instant value" first scan.** Right after the first receipt, show "We're watching N items. Here's what similar items dropped by recently", using the history we already have, so day 0 isn't empty. | High | S | Low | 📱 |
| **A5** | **Past-receipts import in onboarding** (the costco.ca 30-day PDF tip is push-only today). Move it into the first-run flow. | Med–High | S | Low | 📱 |
| **A6** | **Pre-sign-in funnel analytics.** Anonymous install id → onboarding steps, permission grants, trial choice, paywall entry point (extend `app_usage_events`; no new SDK). Needed to measure everything else. | High (enabler) | S | Low | 📱 |

### C — Claim & retention (F4: as much value expires as gets claimed)

| ID | Initiative | Impact | Effort | Risk | Flags |
|---|---|---|---|---|---|
| **C1** | **"Claim pack" at the counter.** One screen with barcode/receipt, item, paid vs now, the amount, and the Costco wording to say, made for showing the cashier. Plus an Apple/Google Wallet-style "next Costco trip" card. | 🔴 High | M | Low | 📱 |
| **C2** | **Deadline-aware escalation.** Replace generic reminders with "$X expires Sunday" at D-7 / D-3 / D-1, with the morning hold window. Turn on `PENDING_CLAIMS_REMINDER_ENABLED` (currently **false**). | High | S | Low (config + copy) | 🟡 (cadence) |
| **C3** | **"Going to Costco?" moment.** Optional geofence near the shopper's warehouse: "You have $X to claim here". Opt-in, local-only. | High | M | Med (location permission review) | 📱🟡 |
| **C4** | **Lifetime savings as the hero.** "You've got back $X with PriceBack" on Home, plus the monthly recap reframed around money back. | Med | S | Low | 📱 |

### V — Virality / word of mouth (F5)

| ID | Initiative | Impact | Effort | Risk | Flags |
|---|---|---|---|---|---|
| **V1** | **Claim celebration + share card** (doc 17 A). An "I got $X back" image via `react-native-view-shot` (already installed) with a referral link. | 🔴 High | M | Low | 📱 |
| **V2** | **Native review prompt** after the 1st or 2nd successful claim (doc 17 C; once a year; never on a refusal). | High (ASO) | XS | Low | 📱 |
| **V3** | **Referral that's worth sharing.** Today 15 credits ≈ $1. Proposal: "Give a month of Unlimited, get a month" or a credit amount equal to a typical drop. | High | S | Med (cost) | 🟡 business rule |
| **V4** | **Shareable product price pages.** "Costco dropped X to $Y" deep links from the Prices tab (app.priceback.ca already serves public prices; make them indexable with OG images). Free SEO plus group-chat spread. | Med–High | M | Low | 🟡 (noindex → index) |
| **V5** | **Weekly "Costco drops" content** auto-published from the existing social routines, with in-app share buttons. The social pipeline already exists; this only connects it. | Med | S | Low | — |

### M — Monetization (F6; mostly downstream of A and C)

| ID | Initiative | Impact | Effort | Risk | Flags |
|---|---|---|---|---|---|
| **M1** | **Paywall attribution.** Know which entry point sells (A6 enabler). | Med | XS | None | 📱 |
| **M2** | **Value-framed paywall at the claim celebration.** "You got $X back. Unlimited would have caught $Y more" (real numbers only; no free-period words, per rule 3.1.2(c)). | Med–High | S | Med (App Review) | 📱🟡 |
| **M3** | **Simplify the money model** (credits + negative balance + locks + auto-reload + guarantee + promos is hard to explain). Proposal for discussion only. | High long-term | L | High | 🟡 big decision |

### P — Proactive intelligence (the "it works for me" feeling)

| ID | Initiative | Impact | Effort | Risk | Flags |
|---|---|---|---|---|---|
| **P1** | **Push rebalancing.** Fewer generic scan reminders (2,525/mo, no lift), more value pushes (drops, expiring money, watched-item drops). A/B with a holdout group. | Med | S | Low | 🟡 cadence |
| **P2** | **Weekly personal digest** (push + email): "Your items this week: 2 dropped, 1 expiring, 3 deals at your warehouse". | Med–High | M | Low (Resend limit, E6) | — |
| **P3** | **Unmet-demand loop.** Zero-result searches (PS5…) → "We'll tell you when it's at Costco or Best Buy" plus a signal for the store roadmap. | Med | S | Low | — |

### X — Simplicity

| ID | Initiative | Impact | Effort | Risk | Flags |
|---|---|---|---|---|---|
| **X1** | **Me tab diet**: group 15+ rows into Account / Money / Help; remove the two dead notification switches (`notifDropCharge`, `notifOtherCredit`). | Low–Med | S | Low | 📱 |
| **X2** | **Scan review**: hide the advanced editing tools behind "Fix something"; the default path is one tap, "Looks right". | Med | M | Med (parser-adjacent → no Costco parser changes without your OK) | 📱 |
| **X3** | Remove dead or hidden features from the code (streak, hidden Detail cards, retired push types) to reduce surface area. | Low | S | Low | — |

---

## 4. O — The autonomous persona-agent organisation

**Goal:** Claude runs PriceBack day to day; you get **one weekly digest** and are pinged only for a decision in the
escalation list. It is built from pieces that already exist here: Claude Code **cloud scheduled tasks** (the `/schedule` skill;
two social routines already run this way), **project subagents** in `Priceback/.claude/agents/` (one exists:
`layered-architecture-guardian`), your memory rules, and GitHub PRs as the audit trail.

### 4.1 Levels

```
L0  Maxim (owner): decisions only, from the Decision Inbox; weekly digest
 │
L1  Chief of Staff (scheduled daily 07:30 Toronto + weekly Monday digest)
 │  reads every L2 report, keeps the Decision Inbox, enforces the escalation policy,
 │  assigns the week's work from the approved menu, never ships code itself
 │
L2  Department leads (each = a subagent definition + its own schedule)
 ├─ SRE / Reliability      daily   Sentry, Railway logs, job_runs, advisors, slow SQL, quotas → fixes via PR
 ├─ Growth PM              weekly  funnel + cohort SQL, experiment proposals, activation work
 ├─ Lifecycle / CRM        weekly  push/email cadence, claim-reminder performance, holdouts
 ├─ Monetization analyst   weekly  paywall/conversion report (business rules always escalate)
 ├─ Support & Voice of customer  daily   support@ inbox triage drafts, store reviews, zero-result searches
 ├─ Marketing / Social     existing routines (social-media-manager) + creators/partners pipeline
 ├─ Release manager        on demand  bump → tag → release notes EN/FR; EAS builds escalate (budget)
 └─ QA / Code reviewer     every PR   layered-architecture-guardian + /code-review + tests/coverage gate
 │
L3  Workers: implementer subagents spawned per task by an L2 lead (TDD, one PR each)
```

### 4.2 Escalation policy (written to `Priceback/.claude/ESCALATION.md`, read by every agent)

**Agents act alone (and report afterwards):** bug and performance fixes, tests, docs, i18n-complete copy fixes,
additive migrations (applied to prod and merged, per your standing rule), index changes, config changes inside
already-approved ranges, Admin desk features, reports, draft replies.

**Agents must escalate (🟡 → Decision Inbox, with a recommendation and a default if you don't answer):**
1. Any business rule: pricing, credits, thresholds, windows, who counts (your 2026-12-10 rule).
2. Spending money: infra tier, vendor plans, paid ads, an EAS build beyond the budget.
3. Store submissions and releases to shoppers, App Store / Play listing changes, legal or T&C.
4. Broadcast pushes or emails to all users, any new notification type.
5. The Costco parser or any shared parsing code (standing rule); adding a new store.
6. Deleting user data, destructive migrations, retention windows.
7. Anything a lead is unsure about after 2 attempts (goal-retry rule).

**Hard stops (never, even if asked by another agent):** muting the secret scanner, dispatching CI unprompted,
force-pushing `main`, touching `development`, retrying declined Play recommendations.

### 4.3 Mechanics

- **Decision Inbox**: one GitHub issue per decision in the app repo, labelled `decision-needed`, holding the context, options, recommendation and default-by date. The weekly digest lists them. You answer in a comment; the CoS picks it up on the next run.
- **Weekly digest** (Monday, push to your phone + email): KPIs (sign-ups, activation, claims, $ returned, paying, p95 latency, error rate, budgets), what shipped, what is blocked, decisions waiting.
- **State**: `Priceback-Documentations/Operations/Agents/` holds one log per lead plus `KPIs.md`. Task_Log entries continue (standing rule).
- **Secrets the cloud agents need (one-time, you)**: Supabase read-only connection (already in `.mcp.json`), Sentry user token, Railway token, and GitHub write access for PRs. Without these the SRE lead is blind.
- **Rollout in 3 steps**: (1) SRE + CoS only, for 1 week; (2) add Growth PM + Lifecycle + Support; (3) the rest. Each step is reviewed against "did it escalate correctly?" before adding the next.

| ID | Initiative | Effort | Flags |
|---|---|---|---|
| **O1** | Write the subagent persona files + `ESCALATION.md` + KPI SQL pack (from today's queries) | S | — |
| **O2** | Schedule the CoS + SRE routines (step 1) | S | needs secrets once |
| **O3** | Decision Inbox issue template + weekly digest | S | — |
| **O4** | Add the remaining leads (steps 2–3) | M | — |

---

## 5. Recommended first selection (if you just want my pick)

**Week 1:** S1, S4, S6, S9, S2 🟡💲, S5 🟡, O1–O3.
**Weeks 2–3 (one app release 📱):** A6, A3, A2, V1, V2, C1, C2.
**Then:** A1, A4/A5, S3, S7, P1–P3, V3–V5, X1–X3, M1–M2. M3 is discussion only.

Why: E1/E2 sit on the screen people use most and will degrade with every new user. A6 makes every later bet
measurable. A2 + A3 attack the worsening activation (F2/F3). C1/C2 recover the ~$1,200 that expires unclaimed (F4). V1/V2 turn
that recovered money into word of mouth (F5).

## 6. Decisions I'll need from you (only for the items you pick)

S2 compute upgrade (~US$15/mo) · S5 December OCR ceiling and Resend plan · S3 retention window · A1 browsing before
sign-in · A3 trial default · C2/P1 push cadence · V3 referral reward · V4 make public price pages indexable · the agent
secrets (O2).

---

## 7. Critical files (for the execution phase)

- Prices API + SQL: `Priceback/backend/server.js` (route `/api/me/warehouse-prices`, `/api/public/warehouse-prices`), `backend/repos/*` price repos, `backend/db/migrations/` (next is 0088), `backend/db/client.js` (pool).
- Config: `backend/config/defaults.js`, `app_config` rows (`OCR_*`, `PENDING_CLAIMS_REMINDER_ENABLED`, `SUPABASE_DB_LIMIT_MB`).
- Onboarding: `src/screens/OnboardingScreen.js`, `src/screens/onboarding/{SlideStep,SignInStep,AccountStep,TrialStep}.js`, `accountRules.js`, `PermissionsPrimingScreen.js`.
- Prices/watch: `src/screens/DealsScreen.js`, the WarehousePrices screens, `watch_registrations` table.
- Claim: `src/screens/DetailScreen.js` (~line 287), `ToClaimScreen.js`, `ClaimAssistantScreen.js`, `backend/jobs/pendingClaimsReminder.js`.
- Share/review: `src/screens/InviteFriendScreen.js`, `src/components/CreditsExtras.js`, `react-native-view-shot`.
- Analytics: `src/services/usageService.js`, `backend/repos/usageEventsRepo.js`, `insightsRepo.js`.
- i18n: `src/services/i18n.js` (EN + FR for every label; `npm run i18n:check`).
- Agents: `Priceback/.claude/agents/`, `Priceback/.claude/commands/wrapup.md` (fix path), cloud routines via `/schedule`.

## 8. Verification (per selected item)

- **Backend**: TDD per item. Full backend suite locally (`npm test`, c8 gate; never two suites at once) + mobile Jest; coverage ≥ floor + 1%. Migration applied to dev, then prod, then a schema fingerprint check.
- **S1**: before/after p50/p95 of `/api/me/warehouse-prices` from Railway logs and `pg_stat_statements` mean_ms; target p95 < 500 ms, no pool waits.
- **S2/E2**: cache hit back to ≥ 99.9%.
- **Funnel items**: weekly cohort SQL (the pack in O1). Success bars: first-scan rate 14–17% → 35%; shopper claim rate 15% → 30%; claimers who share ≥ 8%; referred sign-ups ≥ 5%.
- **App items**: built via the `device` profile and tested on a phone before any store release (EAS budget respected; builds escalate).
- **Agents**: one week of SRE + CoS dry-run reports reviewed against the escalation policy before they act alone.

## 9. Regression risk (standing rule)

The S items touch the read path of the Prices API: covered by existing route tests, and new indexes are additive.
App items ride one release with backward-compatible backend changes. The Costco parser is untouched by
everything here (X2 stays on presentation only and asks first if it goes deeper).
