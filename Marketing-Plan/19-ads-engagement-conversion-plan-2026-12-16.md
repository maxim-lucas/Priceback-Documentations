# Ads, engagement and paid conversion: audit and plan (2026-12-16)

## Where I am / next step

> Updated by each working session. The hourly continuation job resumes from here.

- **2026-12-31, R2 (the ads release) is 4.3.0, on both stores.** Maxim decided that the iPhone app shows ads too: D9 is
  closed, and §6.5 point 3 no longer applies (Priceback #1021). **Google Play:** sent and approved the same day. **Apple:**
  the page is complete; it waits for the screen recording of the tracking question (§10). Both are published by Maxim,
  by hand. Declarations, notes, texts and pictures: `Publishing-Compliance/` (`AdMob_Setup_And_Store_Declarations.md` has
  the state of each step). **Still to decide before the server switch:** D2, D4, D8, and the older installed versions that
  already carry the ads SDK.

- **Branches:** app `feat/ads-conversion-audit-2026-12-16` (worktree `D:\Workspace\Repository\Priceback\pb-ads`),
  docs `docs/ads-conversion-plan-2026-12-16` (worktree `D:\Workspace\Repository\Priceback\docs-wt-ads`).
- **Phase 0, context:** done. **Phase 1, measure:** done (§2, queries in §13). **Phase 2, store and ad rules:** done
  (§6.1, §10). **Phase 3, code audit:** done (§6.2). **Phase 4, this plan:** written.
- **Phase 5, code fixes:** done on the app branch (§11): C1 inline adaptive banners sized to their slot (A1 + the new
  A10), C2 per-slot server tuning that can only make ads fewer (`ADS_PLACEMENTS`), C3 new-account grace
  (`ADS_GRACE_DAYS`), C4 iOS ATT asked at launch with one Continue (rule 0b). Every one is inert today: no production
  binary links the ads SDK and `ADS_ENABLED` is off.
- **Merged:** Priceback **#934** (`dbbb35a2`, 2026-12-16): C1-C4, full mobile suite 559 suites / 16,962 tests green,
  `adRewardsDb` 9/9 on dev. Backend additive (two `app_config` keys read from code defaults, no migration).
- **Merged after:** Priceback **#935** (`578a5795`): the coverage floors for the ad files (adsService was 97.75 % lines
  against its 98 % floor after #934; one unreachable try/catch removed, one ATT case added; floors for `adPlacements`).
- **Phase 6, Android emulator check:** done 2026-12-16 04:37. A local release build of `main` at `dbbb35a2` with the
  ads lane on (`ADS_ENABLED=true` in `.env.local`, SDK autolinked: 70 `react-native-google-mobile-ads` Gradle tasks,
  `com/google/android/gms/ads` in the dex), x86_64, on the `Medium_Phone_API_37.0` emulator (Android 17). Checked in
  the APK: AdMob app id from `app.json` (real, as Google supports), **only Google's test unit ids**
  (`ca-app-pub-3940256099942544/…`) in the bundle and in `extra.admobBannerUnitId`, API = the development backend.
  Result: installs, launches, onboarding and the sign-in screen render, the three AdMob view managers register,
  **0 crashes** (crash buffer empty), 0 JS errors; the SDK is not started before sign-in (no `Ads` log lines), as the
  gate intends. **Not seen:** a banner itself. Ads are for a signed-in free account, and the emulator has no Google
  account (the sign-in is Google only); there is no iOS simulator on Windows. The APK is kept for a device check:
  `D:\Workspace\Repository\Priceback\local-builds\priceback-4.2.2-b80-ads-lane-test-ids-devbackend.apk` (dev
  backend, test ads only: safe to sign in and look).
- **Phase 7:** RECAP and Task_Log updated. Then the roadmap went on (continuation prompt): Performance P4 (#936), D1
  (#937), P3 / P8 re-measured (they wait for P2b), Security M-2 step 1 (#938) and the roadmap's statuses reconciled.
- **Phase 8 (2026-12-16 day), plan items that need no decision:**
  - §9's paywall event: already measurable from screen views; baseline 39 views, 25 shoppers, 0 purchases within
    60 minutes (Q12, docs #427).
  - §2.3's empty searches re-measured: about 21 % match no product at all; the rest of the 41.6 % is products not on
    sale or not priced at the shopper's warehouse (Q11). Of 108 item numbers that found nothing in 30 days, 69 are
    products we have, none with a price at the warehouse searched. A coverage gap, not a search defect: E3's synonyms
    would move little.
  - **E4** built: Priceback **#940**, "Lowest price in n days" under today's price on the price history page, one rule
    (`PriceHistorySeries.lowestInDays`, 30 days minimum).
  - **2.4** built: Priceback **#941**, a "No paper receipt?" card under the scan buttons (Costco or no store): the
    Costco app steps (Account → Orders and Purchases → the receipt → a screenshot) and "Choose a screenshot" (the
    Photo library pick). Opening it is counted as the view `ScanAppReceiptTip`, so its use can be measured.
  - **E5** built: Priceback **#942**, the store's own review prompt right after a claim of $1 or more is written
    (`services/reviewPrompt.js`, `DetailScreen.confirmClaimLines`), as doc 17 says: from the shopper's **second**
    claimed receipt, never in the first session, at most once a year on the phone, never while the sign-in is failing,
    the native API only (`expo-store-review` ~55.0.18: SKStoreReviewController / Play In-App Review), no screen of
    ours before it, never blocks the claim. Prod 2026-12-16: 117 shoppers ever claimed, 34 on two receipts or more.
    Native module: next store build only. The local Android release build links it (`ExpoStoreReview`, Play's review
    classes in the dex); iOS cannot be built on Windows.
  - **Doc 17 B** built: Priceback **#944** (stacked on #942, merged after it). After a written claim of $1 or more, a
    "Share PriceBack" card under the receipt header: the OS share sheet with the amount, the shopper's invite code and
    `priceback.ca/app?s=share` (the site's `/app` already counts `s` as a source and passes it to Play). The credits
    are named only to a shopper known to be on Pay-as-you-go; no code on the phone yet opens Invite friends. Views
    `ClaimShare` / `ClaimShare.share` measure shares per claim. Doc 17 A's image card is not built (it needs an
    image-capture native module; the text share carries the same message).
  - **§9 M1** built: Priceback **#943**. Each paywall door that the screen before it cannot tell
    apart names itself (`paywallNav.PAYWALL_DOORS`: Home 4, Profile 4, Plan & credits 2, the ad banner 1), and the
    paywall records the view `Paywall.<door>` right after `Paywall` (unchanged, so the dashboard's count is unchanged).
    Measured by §13 Q13 from the next store build.
  - **#945** (privacy fallback text) and **#946** (the SKAdNetwork list) since. All seven are app changes: they reach
    shoppers with the next store build.
  - **Merged 2026-12-16, 20:54-20:56 Toronto (Maxim):** #940 (`4f712540`), #941 (`f620a56d`), #942 (`ffe2f47d`),
    #943 (`3853611f`), #945 (`8589d2a5`); prod `/health` ok on `bec2ffdf` afterwards, no failed job, no new Sentry issue.
    **Merged 2026-12-18 (Maxim, "when harvest pauses"):** #946 (`a229849c`, 14:58) and #944 (`0e0c9915`, 15:08),
    both app-only, both `SKIPPED` by Railway (a watch-path filter now keeps app-only merges from redeploying,
    `Operations/Deploy_Safety.md`); with them #949 (`11e83a71`, the reminder emails by time zone, deployed 15:13).
    Every plan-19 app change is now on `main` and reaches shoppers with the next store build. The night-window plan
    for them (12-17 and 12-18 missed: the PC slept and the harvest held `deploy.safe`) is no longer needed.
  - Not built, decision needed: 1.2 (a new reminder), 1.3 / D3, 1.6 (a send to 181 accounts), 2.1 / D5, stage 3 / D6.
    1.1 is mostly in place (the paywall's "Unlocks your $X · plus $Y for future drops" line).
- **Found 2026-12-16 (D12, a blocker for BOTH stores' next submission):** four declarations no longer match the app
  (§12 D12 table): the policy's § 4 sharing switch (removed 2026-11-20), searches declared nowhere, the
  delete-account page's photo promise (photos are kept 90 days by age), the 90-day analytics window (no prune). Recommendation and draft text in §12; nothing
  published. The app's own Privacy fallback text was also false; fixed in Priceback #945.
- **2026-12-18 to 12-22, ads preview and submission checks (no build):** a clickable preview of every ad slot on an
  Android phone (412 dp) and an iPhone (390 pt), with a table of the 14 slots and their sizes and the
  first-submission checklist (a private Claude artifact, shared with Maxim). Checked 2026-12-22:
  - **app-ads.txt is live:** `priceback.ca/app-ads.txt` returns 200, `google.com, pub-4663837040719790, DIRECT,
    f08c47fec0942fa0`. That publisher matches both AdMob app ids in `app.json` on `main`. Done.
  - **#915** (only Android links AdMob; iOS ignores `ADS_ENABLED`) and **#946** (the SKAdNetwork list, 50 ids) are
    both merged. iOS ads now wait on D9 alone.
  - `ADS_ENABLED: "true"` is set only on the `lab` EAS profile (Google test units, development backend). The
    production profile does not carry it, which is right until the decisions below.
  - Still open before the first ads submission: D12 (privacy policy and delete-account page), the device check of
    the banners with the kept APK, Play Console (advertising ID declared, Data safety updated, at the same time as
    the ads build), then the production ads build itself (real unit ids in EAS production env, a store build, then
    the backend `ADS_ENABLED` row).
- **2026-12-22, release order decided by Maxim:** "build a pre-ads version first to publish all fixes with no risk
  of time of approval on submission this time, then we will publish ads." Two store releases, in order: **R1
  pre-ads** (every fix on `main` since v4.2.2, no ads, no new tracking, so the review has nothing new to question),
  then **R2 ads** (§10). Steps and gates: §9b. Nothing built yet.
- **D12 done 2026-12-22** (rows 1 and 3 live on priceback.ca, Website #44; row 2 not declared, Maxim's call; §9b).
- **Next:** Maxim builds R1 the night of 2026-12-22; then Claude does §9b step 6 in Claude in Chrome (Data safety Photos, artifact checks); then decisions D1-D11 and D13 (§12) for R2; a device check of the banners with the APK above; the iOS steps of rule
  0b (c-e) and A7.

---

**Asked (Maxim, 2026-12-16):** the AdMob account is approved. Audit the app so the next submission with ads is not
refused, plan for both stores to be approved on the first submission, optimize from the usage data, and find the
best ad locations, the best engagement and above all the best paid conversion and receipt-scan rate. Today about
27 % of shoppers scan a receipt and fewer than 2 % pay, while paid installs will cost about $2 each. Target: a full
plan to reach at least 25 % paid conversion, for future and existing users.

## 1. The answer on one page

1. **The numbers Maxim quoted are right.** 1,095 real accounts: 28.2 % scanned a receipt, 1.92 % paid (21 payers:
   13 subscriptions, 8 credit packs). December is much weaker: 488 sign-ups, 17.4 % scanned, **0.41 % paid**.
2. **Almost every payer came the same way: a scanned receipt, then a price drop, then the lock.** 20 of 21 payers
   had a drop, 18 of 21 had gone below zero. Payers among shoppers who got a drop: 11 %. Among locked shoppers:
   14.3 %. Among drops of $40 or more: 50 %. Under $5: 0 %. **No one has ever paid without first being shown money.**
3. **The December slump is Quebec plus the prices-first positioning, not a broken app.** Quebec sign-ups before
   December scanned at 41 % and paid at 2.7 %; Quebec's December sign-ups (377, mostly from the new "check prices"
   message) scanned at 17.5 % and **none paid**. Ontario stays at 31-41 % scanning and 4-6 % paying. These new
   shoppers came to check prices. They do that: 73 % open Prices, 50 % search. Nothing in the app sells them
   anything for it.
4. **The engagement is real and it leaks in two places.** 435 shoppers a week, about 96 a day. **42 % of searches find
   nothing** (65 % on the On sale side, people looking for a PS5 that is not on sale). And **60 % of shoppers who open
   the Scan screen leave without scanning** (197 opened it, 79 scanned) — most have no receipt at hand.
5. **25 % of all sign-ups paying is not reachable by tuning today's model.** Today's chain is 28 % scan × 59 % get a
   drop × 11 % pay = 1.8 %. Even a top-decile result on every step gives about 8 %. 25 % needs a second reason to pay
   that does not depend on a receipt (price alerts, watchlist, every warehouse's price, history), and a moment where
   every new shopper meets it. §5 gives the path in three stages: 2 % → 5 % (30 days) → 10-12 % (90 days) → 20-25 %
   (needs the stage-3 decision on what stays free).
6. **Ads cannot pay for a $2 install, and badly placed they cost more than they earn.** Expected ad revenue is about
   $0.15-0.40 per sign-up per year. One extra payer is worth more than 100 ad users. So ads go on browse screens
   only, never where a shopper is about to scan, claim or pay, and never in a new shopper's first three days (§6).
7. **Paid installs at $2 lose money until conversion is about 10 %** (§4). The stop rule: no paid campaign above
   $2 per install until a cohort shows at least 8 % paid by day 35, measured.

## 2. Measured baseline (prod, read-only, 2026-12-16)

Real accounts only: live, not flagged, not asking for deletion, not admins, not partners, and not the Dashboard's
family-and-friends list (`DASHBOARD_EXCLUSIONS`: listed emails, Egypt, five postal codes). Queries: §13.

### 2.1 The funnel (Q1, Q3)

| Step | Accounts | Rate |
|---|---|---|
| Signed up | 1,095 | 100 % |
| Scanned at least one receipt | 309 | 28.2 % |
| Scanned two or more | 163 | 14.9 % |
| Got a price drop (charged) | 181 | 16.5 % (58.6 % of scanners) |
| Balance went below zero (drop locked) | 126 | 11.5 % |
| **Paid** (a subscription or a credit pack) | **21** | **1.92 %** |
| Subscriptions in force today | 13 | |

| Who pays | Rate |
|---|---|
| Shoppers who scanned | 6.5 % (20 of 309) |
| Shoppers who got a drop | 11.0 % (20 of 181) |
| Shoppers whose balance went below zero | 14.3 % (18 of 126) |
| Got a drop, never below zero (the 75 welcome credits covered it) | 3.6 % (2 of 55) |
| Median days from sign-up to paying | 16 |
| Average drops found per recipient | $13.35 (median $9.53) |

Pay rate by the money found (Q6): under $5: **0 %** (0 of 38) · $5-15: 13.2 % · $15-40: 9.1 % · $40 and more:
**50 %** (4 of 8). By the debt reached: -50 to -150 credits pays best (18.8 %).

### 2.2 By cohort, platform, province (Q1, Q2, Q6)

| Cohort | Sign-ups | Scanned | Paid |
|---|---|---|---|
| Before November | 296 | 37.5 % | 3.38 % |
| November | 311 | 36.3 % | 2.89 % |
| December (to 12-16) | 488 | **17.4 %** | **0.41 %** |

| Province, cohort | Sign-ups | Scanned | Paid |
|---|---|---|---|
| Quebec, before December | 368 | 41.0 % | 2.72 % |
| **Quebec, December** | **377** | **17.5 %** | **0 %** |
| Ontario, before December | 153 | 41.2 % | 5.88 % |
| Ontario, December | 51 | 31.4 % | 3.92 % |

iOS 689 accounts (29.8 % scanned, 2.32 % paid); Android 350 (26.3 %, 1.43 %). Quebec is 68 % of all accounts.

### 2.3 Engagement and retention (Q4, Q5, Q7)

- Screen views since the counter started (2026-12-04, builds 4.0.5+): Home 3,102 views by 501 shoppers; Prices
  (route `Deals`) 2,266 / 311; a product's price history 1,729 / 232; Receipts 993 / 300; Scan 795 / 276; Profile 672;
  All prices 665 / 84; receipt detail 352; To claim 203 / 47; Paywall 37 / 23 (counted since 12-14).
- Last 7 days: **435 shoppers**, about **96 a day**.
- Sign-ups of 12-04 to 12-14 (404): 23 % opened the app again the next day, 43 % within a week, 12 % on day 7
  exactly, 20 % on three or more days. That is ordinary for a shopping app; retention is not the bottleneck.
- New shoppers since 12-04 (453): 73 % opened Prices, 73 % opened a price list or history, 50 % searched, 47 % opened
  Scan, **17 % scanned** (+5 % whose only scans were refused), 4 % saw the paywall.
- Searches, last 14 days: 3,642 by 230 shoppers. **41.6 % found nothing**: All prices 23.9 %, On sale **65.4 %**
  (171 of 197 searchers hit an empty On sale list at least once). Top empty searches: "ps5" (53, 23 shoppers),
  "playstation" (20), Le Creuset, Coors, turkey, Lego, Owala. The On sale side already offers "see the regular price"
  on All prices (`pricesTab.onSaleEmptyState`); it offers nothing to keep the shopper's interest.
  **Re-measured 2026-12-16 08:20 (§13 Q11):** most of the 41.6 % is a product we have that is simply not on sale (On
  sale) or has no price at the shopper's warehouse (All prices: "squishmallow" 28 products, none with a warehouse
  price; "playstation" 39, 5). Searches whose words match **no Costco product at all**: All prices **19.2 %**, On sale
  **23.8 %**, about **21 %** together. That rest is item numbers we do not have, products Costco does not sell here
  ("écharpe missoni", "tête de moine") and typos. French words are not the cause: "téléviseur" is in 426 names,
  "bière" 66, "mélangeur" 36. So E3's target is the 21 %, and E1 (a watch on a product not on sale) is the lever for
  the On sale side.
- Push permission granted: 712 of 1,095 (65 %).
- Paywall since 12-14: 23 shoppers saw it, **0 bought** afterwards. 8 payments since 12-01, all from older cohorts
  except 2.

### 2.4 Money in (Q8)

Lifetime: 14 subscribers (monthly and annual, 20 initial purchases incl. re-subscriptions), 10 credit packs (2 × $3,
4 × $5, 4 × $10). About **$350-400 gross since launch**, or **$0.33-0.37 per sign-up**.

## 3. Reconciling "27 % scan" with "prices first"

`positioning-prices-first` (Maxim, 2026-12-12): PriceBack is marketed as the app to check warehouse prices and daily
savings, not as a receipt scanner, and a falling first-scan rate was expected. The numbers confirm it: the drop is the
December Quebec cohort, and those shoppers do browse.

The conflict is real, though, because **revenue today comes only from scans**. A shopper who never scans never gets a
drop, and no one has paid without a drop. So:

- **Keep prices first** as the acquisition message and the main screen.
- **Stop using "scan rate of all sign-ups" as the target.** Track three numbers instead: weekly price browsers
  (engagement), scans among shoppers who bought something at Costco in the last 30 days (the people for whom a scan is
  worth it), and paid conversion at day 35.
- **Give price browsers their own reason to pay** (§5 stage 2). That is what makes prices-first pay. Until it exists,
  prices-first acquisition brings engaged shoppers who cannot pay.

## 4. Unit economics at $2 per install

| Item | Value | Basis |
|---|---|---|
| Cost per install | $2.00 | Maxim |
| Install → account | about 75 % (not measured: the stores' console counts) | assumption, to measure |
| Cost per account | **about $2.65** | |
| Net per subscriber, first year | monthly: about $17 (4 months at $4.99, 15 % store fee); annual: $42.49 | store small-business fee 15 % |
| Net per pack buyer | about $5.60 | average pack $6.60 |
| Blended net per payer, year 1 (today's mix) | **about $20-25** | |
| Ads, net per account per year | **$0.15-0.40** | §6.4 |
| **Revenue per account today** | **about $0.45** (1.92 % × $23 + ads) | |
| **Break-even paid conversion** | **about 11 %** at today's mix; **about 7 %** if 60 % of payers take the annual plan | |

**Stop rule (proposal):** no paid campaign above $2 per install until a cohort reaches 8 % paid by day 35, and pause any
channel whose day-35 revenue per install is below 50 % of its cost after 300 installs.

## 5. The path to 25 % paid

Today's chain: 28 % scan × 59 % get a drop × 11 % pay = **1.8 %**. Best-in-class on each step of the same chain
(50 % × 75 % × 22 %) gives **about 8 %**. So the plan has three stages. Each stage keeps Maxim's rule from the trial
screen (2026-12-03): **let a new shopper try the app before asking for money or a decision.**

### Stage 1 — the money moment (weeks 1-4) → target 4-5 % of new sign-ups, 25 % of drop recipients

Psychology: loss aversion and the endowment effect. Money the app has found is felt as the shopper's own, and losing it
hurts more than paying. Today that moment is weak: 86 % of locked shoppers never pay, and none under $5 do.

| # | Change | Why | Measure |
|---|---|---|---|
| 1.1 | The lock screen shows the return on paying, in the store price: "$23.40 waiting · unlock with $3 → you get $20.40 back", the smallest pack that covers it first, Unlimited second. The design is in place (Paywall "V2 · Your money first"); the ratio line is new | Anchoring on the gain, not the price. A pack that covers the debt is a small, obvious yes | pay rate of locked shoppers, 14 % → 25 % |
| 1.2 | **Real deadline reminders**: 7 and 2 days before a locked drop's claim window closes, "$23.40 expires Friday" (push + email, inside the existing drop reminder schedule) | Scarcity that is true. The 30-day window is real; today nothing says it is closing | locked payers within 7 days of the reminder |
| 1.3 | **Do not lock drops under $5.** Charge them as today (or not at all) but never hide them: 0 of 38 shoppers paid to see one. Show the item and let the shopper claim, so the first experience of PriceBack is money in hand | A lock on $2 trains the shopper that the app nags; a $9+ first lock pays 13 %. Business rule → decision D3 | scans after the first drop, second-drop rate |
| 1.4 | The first locked drop of a shopper's life: let them claim **one** item now and lock the rest (Conversion_Analysis 2026-10-29, lever 1) | The first claimed refund is the proof that turns a sceptic into a payer (reciprocity) | locked → paid |
| 1.5 | Annual first: on the money-moment paywall, Unlimited yearly selected by default with the saving written as a price (`storePrices.annualSavings`, already compliant) | Annual payers are worth 2.5× a monthly one and do not churn in month 2 | annual share of new subs |
| 1.6 | **Win back the 126 locked and 55 drop-recipient accounts** with one email + push: their own total, the deadline, the pack that covers it | Existing users: the fastest money in the plan | paid among the 181 |

### Stage 2 — a reason to pay for price browsers (weeks 3-10) → target 8-12 % of new sign-ups

The December shoppers came for prices. Give Unlimited the features a price browser wants, and let free shoppers taste
them:

| # | Change | Why |
|---|---|---|
| 2.1 | **"Tell me when it goes on sale"** on every product page and on the empty On sale search ("ps5": 53 searches, 23 shoppers in 14 days). A push the day a saving starts at the shopper's warehouse. Free: a small number of watches (decision D5); Unlimited: no limit. `Roadmap/Deals_Watchlist.md` is the spec to finish | The Hook model: trigger (the push) → action (open) → variable reward (a saving) → investment (more watches). It is also the most natural paid feature for this audience |
| 2.2 | **Every warehouse's price and stock** (compare nearby warehouses) and **full price history** marked as Unlimited after the welcome period | Already built for everyone; today nothing tells the shopper it has value |
| 2.3 | **From browsing to scanning**: on a product page the shopper has bought before ("Bought before" already knows), "Costco refunds the difference if the price drops within 30 days. Scan this receipt and we watch it for you" | Ties the scan to the shopper's own intent at the moment they look at a price they paid |
| 2.4 | **Built (#941).** **No receipt at hand → the Costco app's digital receipt.** On the Scan screen, a second path: "No paper receipt? Costco app → Account → Warehouse purchases → screenshot", screenshots are read and approved since #919 | 60 % of shoppers who open Scan leave without scanning. Every Costco member has two years of receipts in the Costco app |
| 2.5 | **Goal-gradient on scanning**: "Scan your receipts from the last 30 days: 1 of 3 done, about $X is usually found" (**measured 2026-12-16, decision D13**) | Progress makes the next step feel smaller (Zeigarnik, goal-gradient) |

### Stage 3 — a welcome period, then a choice (weeks 8-14) → target 20-25 % of new sign-ups

Every new account gets **14 days with every Unlimited feature**, without being asked anything and without a card
(server-granted, not a store offer). On day 10-12 the app shows what it did for them ("PriceBack watched 6 products,
found $18.40 on 2 receipts, told you about 3 savings") and asks them to keep it. After day 14, free shoppers keep the
basics: this week's savings at their warehouse, credits for drops, ads.

- Why it fits the screen-H lesson: nothing is asked at sign-up; the question comes after the shopper has seen the
  value, with their own numbers.
- Why it can reach 20-25 %: it turns every sign-up into a shopper who has used the paid features, which is what hard
  paywall apps get (RevenueCat 2026: hard paywall 10.7 % median at day 35, top quartile about twice that) without the
  hard wall at the door.
- **Store wording:** this is not a store free trial. The app never calls it a "free trial" or "free week" of the
  subscription (3.1.2(c), rejection #1). Name: "Welcome period", "Période de bienvenue".
- What stays free and for how long is decision D6.

### Existing users (1,095 accounts)

| Group | Size | Move |
|---|---|---|
| Locked, with money waiting | 126 | 1.2 + 1.6 now |
| Got drops free (never locked) | 55 | 1.6 with their total found so far; Unlimited framed against it |
| Price browsers who never scanned (Quebec December) | about 300 | 2.1 + 2.4 when built; the welcome period offered to them once, as to a new shopper |
| Dormant (no visit in 30 days) | measure | one email with this week's savings at their warehouse; no paywall |

### Targets (proposals, decision D1)

| Measure | Today | 30 days | 90 days | Stretch |
|---|---|---|---|---|
| Paid by day 35, new sign-ups | 0.4 % (Dec), 1.9 % (all) | 4-5 % | 10-12 % | **20-25 %** with stage 3 |
| Paid, of shoppers who got a drop | 11 % | 20 % | 25 % | 30 % |
| Weekly price browsers | 435 | +15 % | +40 % | |
| Searches that find nothing | 41.6 % (of which ~21 % match no product at all, §2.3) | 30 % | 20 % | |
| Scan screen opened → scanned | 40 % | 50 % | 60 % | |

## 6. Ads

### 6.1 The rules that decide placement (sources: §12)

- **AdMob:** ads must not cover content or **shift it** when they load (accidental clicks); never next to buttons or
  navigation; banners never float or move over content; one request per 60 seconds per slot at most; ads in
  scrolling content use the **inline adaptive** size; rewarded ads only after an explicit opt-in, with the reward
  stated before each ad, never cash, and refusing must not block the app.
- **Google Play Ads policy:** no ad that appears suddenly where the user is used to tapping; no full-screen ad at
  launch, at exit or unexpectedly; a full-screen ad must be closable within 15 s; no interstitial after every action.
- **Apple:** ads only in the main app, appropriate for the age rating, interstitials clearly marked and closable,
  "Why this ad" reachable without leaving the app (AdMob's AdChoices does it); tracking only after ATT consent,
  features never gated on it; a pre-permission screen is allowed but must not push ("Continue", never "Allow") and
  must not offer a way around the system prompt (rejection #2).
- **Quebec Law 25 (68 % of accounts):** technology that profiles a person must be off by default and the person told
  how to turn it on. Personalized ads on Android use the advertising ID for profiling; decision D8.

### 6.2 Audit of the ads code as it stands (`main` 27ab4918)

| # | Finding | Severity | Fix |
|---|---|---|---|
| A1 | **Feed rows use the anchored adaptive size** (`AdBanner` → `resolveBannerSize`), the format Google defines for a banner fixed to the screen's top or bottom. In a scrolling list Google specifies the inline adaptive size | Medium (fill and policy) | **C1** (this branch) |
| A2 | **An ad loads after the screen and pushes the rows down.** By design the slot is zero-height until a creative arrives (Maxim: no gaps). With `firstAfter: 3`, the first feed ad sits on the first screen, so the rows under the shopper's thumb move about a second after the list appears. AdMob: ads must not shift content; Play: no ad that appears where the user is used to tapping | **High** (account-level risk) | Decision D2 (first ad below the first screen: `firstAfter ≥ 6`); C2 makes it a server row, no release |
| A3 | **Up to three ads on Home** (`home` banner, an ad row closing the store list, one closing active receipts), and two feed ads can be on screen at once in a feed (every 4 rows). Home is the first screen of every visit | High (density, first impression) | D2: Home one ad, at the end; feeds every 8 rows; C2 makes it a server row |
| A4 | **Ads on conversion screens**: the Scan, price-tag and barcode intros, barcode "not found" (beside the retry buttons), the price translator, and the products of a receipt (where drops are claimed) | High for revenue: one lost scan costs about $1.50 in expected revenue (59 % × 11 % × $23 net per payer), an ad view earns about $0.002 | D2: off on those slots; C2 lets the server turn a slot off |
| A5 | **iOS ATT soft-ask has "Not now"** and asks only when an ad is about to load (server switch on, Pay-as-you-go, not a reviewer). That is rejection #5 (App Review could not find ATT) and the 2.8.18 pattern (rejection #2), both at once | Blocks iOS ads | **C4** (this branch): rule 0b of `Ads_Revenue_Concept.md` §4 |
| A6 | No grace period: a brand-new shopper sees ads from the first screen. 72 % of December first scans happened within 24 hours of sign-up | Medium (activation) | **C3** (this branch), the number is decision D4 |
| A7 | `skAdNetworkItems` holds 13 of Google's 50+ ids and `NSPrivacyTrackingDomains` a placeholder list (iOS only) | Medium (attribution only) | Before the iOS ads build, from Google's current list  · **Checked 2026-12-16:** the SKAdNetwork half is done (Priceback #946, Google's 50 ids of 2026-01-30). The tracking domains are not a placeholder: five Google domains (`googleads.g.doubleclick.net`, `pagead2.googlesyndication.com`, `tpc.googlesyndication.com`, `googleadservices.com`, `app-measurement.com`); confirm against the iOS build's privacy report (Xcode → Generate Privacy Report), which also merges the Google Mobile Ads SDK's own manifest |
| A8 | Ad refresh is set in the AdMob console per unit | Low | AdMob: 60 s or Google-optimized, never shorter |
| A9 | One banner unit serves every slot, so AdMob cannot report per placement | Low (measurement) | One unit per slot family: feed, footer, product page, rewarded |
| A10 | **Every banner was asked for at the full screen width** (an adaptive size with no `width` takes the device's), while every slot sits in a card or list row 40-50 points narrower (Deals row: 12 margin + 14 padding each side; the card's own padding and border). The creative was drawn wider than its box and cut at both edges by `overflow: hidden`. AdMob forbids altering or cropping an ad | **High** (policy: ad modification) | **C1** (this branch): the slot is measured once and the ad asked for at that width |

What is right and stays: the gate fails closed (a subscriber never sees an ad, not for a frame), a failed ad leaves no
gap, every ad carries the "Ad" label with "Remove ads" above the creative (never beside it), no interstitial, no
app-open ad, test ids only outside production (`assertAdsConfigIsShippable`), the kill switch is a server row.

### 6.3 Recommended placement (decision D2)

The principle: **ads where the shopper browses, never where they scan, claim or pay, and never in their first days.**

| Screen | Views / 12 days | Slot | Format | Rule |
|---|---|---|---|---|
| Prices · On sale | 2,266 | `dealsFeed` | inline adaptive, every third one a 300×250 | first after 6 rows, then every 8, at most 6 |
| Prices · All prices | 665 | `warehousePricesFeed` + footer | inline adaptive | same |
| A product's price history | 1,729 | **new** `productPage` | inline adaptive under the chart | one per page, never above the buttons |
| Home | 3,102 | `home` | inline adaptive at the end of the page | one ad only; the in-list rows off |
| Receipts list | 993 | `receipts` footer + `receiptListFeed` | inline adaptive | feed rule above |
| Help, tutorials, credit history | low | footers | inline adaptive | unchanged |
| Rewarded "earn credits" | | Profile, Plan & credits | rewarded | opt-in only; decision D7 |
| **Off** | | `scan` (Scan, price tag, barcode, translator), `barcodeEmpty`, `receiptProductsFeed`, `homeStores`, `homeActiveReceipts` | | conversion screens and Home density |
| **Never** | | paywall, onboarding, sign-in, a receipt's detail, To claim, interstitials, app-open | | |

### 6.4 What ads will earn (estimate)

Pay-as-you-go shoppers make about 1,000 screen views a day. With §6.3 about 40 % of them carry one ad: about 400
impressions a day. Canadian banner prices at this volume: about $0.50-1.50 per thousand, medium rectangle about
$1-3. **About $8-25 a month today**, $0.15-0.40 per account per year. A tenfold user base gives $100-250 a month.
Ads are a supplement and a reason to subscribe ("no ads"), never the business model.

**§6.3 as one row** (Admin · app_config `ADS_PLACEMENTS`, live on the next reconcile, no release; every slot not named
keeps the app's table, and a value that would show more ads is ignored):

```json
{"dealsFeed":{"firstAfter":6,"every":8,"max":6},
 "warehousePricesFeed":{"firstAfter":6,"every":8,"max":6},
 "receiptListFeed":{"firstAfter":6,"every":8,"max":6},
 "scan":{"off":true},"barcodeEmpty":{"off":true},"receiptProductsFeed":{"off":true},
 "homeStores":{"off":true},"homeActiveReceipts":{"off":true}}
```

The new `productPage` slot is not built: it needs a build (an `<AdBanner slot="productPage">` under the chart).

### 6.5 Order of the rollout

1. Android first (Priceback #915 already makes the build switch Android-only), with §6.3 as server rows from day one.
2. Two weeks of measurement per slot (fill, eCPM, and the guard metrics: scans per new shopper, paywall views,
   day-7 return), against the same weeks without ads for new shoppers (the grace period is the natural holdout).
3. ~~iOS only if Android earns enough to justify the ATT prompt and a review cycle (decision D9).~~ **Changed by Maxim,
   2026-12-31: both stores together, from 4.3.0.** Still true, and the reason to start with few ads: iOS shoppers pay
   1.6× more often than Android ones; the iOS first run is the most valuable minute in the app.

## 7. Engagement

| # | Change | Expected |
|---|---|---|
| E1 | On sale empty search → "Tell me when it goes on sale" (2.1) and the regular price, in one card | 65 % empty On sale searches become a watch |
| E2 | Weekly "new savings at your warehouse" push, Thursday 9:00 local (savings change weekly), with the count and the best saving in the shopper's departments | A reason to open the app every week; today the push loop serves only shoppers with drops |
| E3 | Search: name forms and brands that find nothing ("le creu", "playstation 5") get a closest-match line already (server typo fallback); add brand and model synonyms from the empty-search list every week (Admin → How the app is used) | 41.6 % → 20 % empty |
| E4 | Price history page: "Lowest in 90 days" / "Usually on sale every N weeks" line when the history says so. **Built (#940): "Lowest price in n days". The "usually on sale" line waits for data (measured 2026-12-16, prod, read-only): the savings history starts 2026-10-26 (7 weeks); counting back-to-back coupon periods as one sale, 94 of 2,583 products had 3+ separate sales in one province and 38 a regular cadence (gaps within ±4 days, average cycle ~16 days). Seven weeks cannot say "usually". Re-measure on 2027-04-26 (6 months); build it then if a few hundred products show a regular cadence** | Turns a lookup into a decision; the most-viewed content page |
| E5 | A shopper who claimed money: the share card and a store review prompt right after (doc 17). **Review prompt built (#942), the referral share card (doc 17 B) built (#944); the image card (A) is not** | Spread at the moment of joy |

## 8. Scan rate

Measured gaps: 47 % of new shoppers open Scan, 40 % of them scan. The moves are 2.3, 2.4 and 2.5 above, plus:

- The Scan screen's first line says what a scan gives, in the shopper's money ("Costco shoppers here get back $13 on
  average"), using the real average from §2.1, refreshed monthly.
- A refused scan (21 new shoppers had only refused scans since 12-04) keeps the shopper: "We kept your receipt. Our
  team checks it within a day" — Priceback #927 saves the readable ones; say so in the app.

## 9. Measurement to add

- ~~A `paywall` row in `app_usage_events`~~ **Already measurable (found 2026-12-16):** the paywall records the screen
  `Paywall` when it opens (builds since 2026-12-14); the screen before it (before `Scan`, which hosts it) is the entry,
  and a purchase within 60 minutes (`subscription_events` INITIAL_PURCHASE / NON_RENEWING_PURCHASE / PRODUCT_CHANGE,
  `credit_ledger` topup_purchase) is the outcome (§13 Q12). **Baseline 12-14 → 12-16: 39 views by 25 shoppers, 0
  purchases within 60 minutes.** Entries: Home 29 views (18 shoppers), Profile 5, Receipts 2, Deals, Manage
  subscription and To claim 1 each. Home has four doors (the promo panel, "See plans", the hero, the guarantee strip)
  that this cannot tell apart; the `reason` param (`paywallNav.openPaywall`) is passed only by the lock surfaces.
  **Built 2026-12-16 (M1, Priceback #943):** every such door now names itself and the paywall records
  `Paywall.<door>` after `Paywall` (§13 Q13). From the next store build.
- Store console installs per day (Play, App Store Connect) against new accounts per day, to know install → account.
- Per-slot AdMob units (A9).

## 9b. Release order: R1 pre-ads first, then R2 ads (Maxim, 2026-12-22)

**Why.** 2.8.8 sat 10 days in Apple's review, and the ads release brings things a reviewer questions (ATT, tracking
label, advertising ID). If both come in one submission, an ads question holds back every fix. R1 ships the fixes with
nothing new for review. R2 then changes only the ads.

**R1 = `main` as it is (v4.2.2 → next version), production profile, ads lane OFF.** On `main` since v4.2.2
(2026-12-16), app-side: #940 lowest price in n days, #941 "No paper receipt?", #942 store review prompt
(`expo-store-review`, native), #943 paywall door views, #944 share card after a claim, #945 Privacy fallback text,
#966 duplicate receipt stopped at Start tracking, #974 notifications optional on Android, plus the backend fixes
that are already live. **Added by Maxim 2026-12-22:** #983 the shopping list (a cart in Prices) and its "Back in stock"
alert. No new permission, SDK or tracking. #934's ad code and #946's SKAdNetwork ids are in the source and are **stripped** from a
production build (the ads plugin, its `skAdNetworkItems`, the tracking privacy manifest and AD_ID all live on the lab
lane: `plugins/withIosAdsPrivacyLane.js`, `plugins/withAndroidAdsPrivacyLane.js`, `scripts/laneAutolinking.js`).

**R1 gates, in order:**
1. **D12 decided 2026-12-22 (Maxim):** row 1 option A and row 3 option A, **live on priceback.ca** (Website #44,
   `90c09450`: § 4 rewritten EN+FR with the R3-6 referral sentence, "crowdsourced sharing" out of the opt-in lists,
   photos "deleted within 90 days of upload, also after a receipt or account is deleted" in § 5 and on the
   delete-account page EN+FR; checked against prod `app_config`: receipt photos 90, tag photos 30, OCR captures 90).
   Row 2: **not declared, Maxim's decision ("this is a prototype")**; no manifest change, not raised again. Row 4 (the
   analytics prune) can wait until 2027-03-03. **Left:** Play Console Data safety, Photos = collected and retained
   (not processed ephemerally): step 6 below, after the first build.
2. **No code change for D12 in R1.**
3. **Mobile suite green on `main`, version bump, tag before building, build from the tag** (release rule).
4. **Check the artifacts, not the config** before submitting: the `.aab` has no `io/invertase/googlemobileads` in its
   dex and no `AD_ID` in its manifest; the iOS build's Info.plist has no `NSUserTrackingUsageDescription` and no
   `SKAdNetworkItems`, and its privacy manifest has `NSPrivacyTracking` false or absent. Any of these present = stop.
5. Submit both stores. The store build budget (15 a platform) applies: one build a platform.
6. **After Maxim's first R1 build (planned the night of 2026-12-22, by Maxim): Claude does the rest in the browser
   (Claude in Chrome),** in this order:
   - Step 4's artifact checks on the build Maxim made (from `eas build:list` / the downloaded artifacts).
   - **Play Console → App content → Data safety:** Photos = collected, **retained** (not processed ephemerally),
     purpose app functionality; save, then **re-load and read back** before saying it is done (Play Console stages
     edits). EN and FR listings share this form. The shopping list's row and policy line (`Play_Data_Safety_Answers.md`,
     top) go in the same visit **if Maxim says yes**.
   - Whatever the store consoles still ask for that R1's submission needs (release notes EN/FR, the reviewer notes),
     then the submission itself only with Maxim's go (`eas submit` / the Console's "Send for review").
   - A login page: keep the tab, ask Maxim, wait. Nothing about ads in R1's forms (advertising ID stays "no").

**R2 = the ads release, only after R1 is approved on both stores.** §10 is its checklist. Before it: D1-D9 answered,
the banner device check with the kept APK, real unit ids in the EAS production env, `ADS_ENABLED` on the production
profile, Play Console advertising-ID declaration + Data safety (advertising) the same day, iOS rule 0b steps if D9 is
yes. The server `ADS_ENABLED` row is turned on only after R2 is live in the stores.

## 10. First-submission checklist for the ads release

### Google Play (Android ads build)

- [ ] Play Console, App content → **Ads: Yes**; **Advertising ID: Yes, Advertising or marketing**; **Data safety**
      back to the 2026-11-25 answers (`AdMob_Setup_And_Store_Declarations.md` Phase D). Read each one back after
      saving (`play-console-save-changes-gotcha`). These go **before** the upload, internal track included.
- [ ] Target audience 18+ (no Families policy, no child-directed treatment); content rating questionnaire answered
      again with ads.
- [ ] Store listing EN + FR: no "no ads / sans publicité" left; "Unlimited: no ads" is true and may stay.
- [ ] **Play listing, checked live 2026-12-16 (EN + FR): it still has the "EARN FREE CREDITS / GAGNEZ DES CRÉDITS
      GRATUITS — watch a short video … earn free credits" block.** No Android build offers rewarded videos (ads are
      off today, and the first ads build has banners only). Remove the block in Play Console before the ads
      submission (better now: it describes a feature the app does not have, Play's misleading-claims policy), and put
      it back only with rewarded ads (D7). The App Store listing never had it (`App_Store_Listing_Copy.md`, docs #429).
- [ ] Privacy policy § 3a Advertising live: **verified 2026-12-16** (priceback.ca/privacy-policy names AdMob,
      the advertising ID and the opt-out).
- [ ] **Blocker found 2026-12-16 (D12): the privacy policy's § 4 describes a switch the app no longer has.** EN and FR
      say price contributions are "opt-in only", controlled by "Share Costco prices" in the profile, with an
      immediate server-side delete when it is switched off, and list crowdsourced sharing as opt-in under Privacy by
      default. The switch was removed from Me on 2026-11-20 (Task_Log), `getPrefs` forces `shareCostcoPrices: true`,
      and every Costco scan contributes. A policy that does not describe the app is a reason to refuse (Apple 5.1.1(i),
      Play User Data policy) and a Law 25 problem. Applies to both stores' next submission, ads or not. Same day,
      three more (D12 table): searches stored but declared nowhere (policy, Data safety, App Store label, manifest);
      the delete-account page promises photos are purged at deactivation while they are kept 90 days by age; the
      policy's 90-day analytics window has no prune behind it (first rows reach 90 days on 2027-03-03).
- [ ] `app-ads.txt`: **verified 2026-12-16**, `https://priceback.ca/app-ads.txt` HTTP 200 text/plain, no redirect;
      `www` redirects there (Google follows it). AdMob → Apps → app-ads.txt must read "Found".
- [ ] EAS production env `ADS_ENABLED=true` (iOS safe since #915); build log `adsSdk=linked`; merged manifest has
      `AD_ID` and our app id; `assertAdsUnlinked` passes.
- [ ] Device check with a test-ads lab build (never a real unit outside production): Pay-as-you-go account sees ads
      only on §6.3's slots; a subscriber sees none and no gap; no ad moves a row under the finger.
- [ ] AdMob: payments + tax done, unit refresh ≥ 60 s, sensitive categories blocked as Maxim chooses, `PG` rating.
- [ ] Server `ADS_ENABLED=true` only once the build is live; `ads.placements` and `ADS_GRACE_DAYS` set first.
- [ ] Play reviewer account is complimentary Unlimited, so it sees no ads; nothing in Sign-in details needs to change.

**Done for 4.3.0 on 2026-12-31, Google Play part:** Ads, Advertising ID, Data safety (four shared types), texts, pictures, sign-in
details; approved. Left on this list: the device check of the banners, and the server switch.

### App Store (D9 answered yes on 2026-12-31)

**Done for 4.3.0:** the question at the first launch, App Privacy, EN and FR texts of the question, the review notes, the
age rating. **Missing: the screen recording.**

- [ ] Rule 0b in the binary (C4 below): ATT requested on a fresh install for every account, the reviewer's
      included, whatever the server switch or the plan; one "Continue" before it, no "Not now".
- [ ] App Privacy: Device ID, Advertising Data, Product Interaction, Coarse Location used for tracking, Third-Party
      Advertising; matches `ios.privacyManifests` field by field.
- [ ] `NSUserTrackingUsageDescription` EN + FR (`InfoPlist.strings`; **present 2026-12-16**: `assets/locales/en.json` / `fr.json`, app.json `locales`), `skAdNetworkItems` refreshed (**done in Priceback #946**: Google's 50 ids of 2026-01-30, was 13), tracking domains
      from the SDK's own `PrivacyInfo.xcprivacy`.
- [ ] Review notes: the ads paragraph and the exact taps to see the ATT prompt; a screen recording on a physical
      iPhone in the Attachment.
- [ ] Every item of `App_Store_Rejections.md` §0 (IAPs attached, access code first, Canadian sandbox, EULA links).

## 11. Code (Priceback #934, merged 2026-12-16 as `dbbb35a2`)

All four are inert today (no production binary links the ads SDK, `ADS_ENABLED` is off) and change nothing at their
defaults. Tests ship in each commit and were mutation-checked (a rule removed turns its tests red).

| # | Change | Files | Tests |
|---|---|---|---|
| C1 | **Inline adaptive, sized to the slot** (A1, A10). Every slot scrolls, so `"inline"` is the default format (capped at 100 points high), the 300×250 stays every third feed ad. `AdBanner` measures its slot once (`onLayout`), takes off what the loaded card and the caller's horizontal margins will use (`loadedChrome`), and only then asks for the ad, at that width. A 300×250 never goes into a slot under 300 points: it takes the inline size there | `src/components/AdBanner.js` (`adSizeFor`, `resolveInlineSize`, `loadedChrome`), `src/constants/adPlacements.js` | `AdBanner.test.js`, `dealsAds.test.js` |
| C2 | **Server tuning per slot, fewer ads only** (D2). `app_config ADS_PLACEMENTS` → `/api/me ads.placements`: per slot `off`, a later `firstAfter`, a wider `every`, a lower `max`, a rarer `bigEvery`. `tuneRule` moves each field only toward fewer ads, so no row can break the 2026-11-26 rule; a property test drives every combination. Default `{}` = the table | `shared/adPlacementTuning.js` (+ `backend/shared` mirror), `backend/lib/adsAccountView.js`, `backend/config/defaults.js`, `src/services/adsService.js`, every list screen (`placementFor`) | `adPlacementTuning.test.js`, `adsService.test.js`, `backend/tests/adsAccountView.test.js`, `adRewardsDb.test.js` 9/9 on dev |
| C3 | **New-account grace** (D4). `app_config ADS_GRACE_DAYS` (default 0, at most 60) → `/api/me ads.graceUntil`, sent to a Pay-as-you-go account still inside it. No banner until then; the rewarded offer is untouched | same as C2 | same |
| C4 | **iOS ATT, rule 0b** (A5). On a binary that carries ATT (iOS with the SDK linked), the question is asked at launch (navigator ready, app active), for every account, the reviewer's included, whatever the server switch and plan. The explainer has one control, **Continue**, then always Apple's prompt: "Allow relevant ads" and "Not now" are deleted (EN + FR), the 30-day deferral is gone, an unanswered explainer times out forward to the prompt, never past it. Copy rewritten neutral (no incentive). Every binary without ATT never touches it | `src/services/adsService.js` (`requestAttAtLaunch`, `scheduleAttAtLaunch`, `attAtLaunchApplies`), `src/components/AdsAttPrimer.js`, `App.js`, `src/services/i18n.js` | `adsService.test.js`, `AdsAttPrimer.test.js` (one control; no forbidden word or incentive in any language) |

Still needed before an iOS ads submission (rule 0b c-e, not code): a screen recording on a physical iPhone in App
Review Information, App Privacy tracking types declared again, the "No ads, no tracking" reviewer paragraph replaced,
and A7 (`skAdNetworkItems` from Google's current list).

## 12. Decisions for Maxim (each with my recommendation; nothing below is switched on)

| # | Decision | Recommendation |
|---|---|---|
| D1 | Targets of §5 | Adopt: 4-5 % at 30 days, 10-12 % at 90, 20-25 % with stage 3 |
| D2 | Ad placement §6.3 (replaces "first after 3, then every 4" of 2026-11-26 and the Home rows) | Adopt; it is server rows once C2 is live, so it can be changed in a minute |
| D3 | Drops under $5 never locked (1.3). Since #930 (2026-12-16) drops under $2 are sent free (`PRICE_DROP_FREE_BELOW = 2`) | Raise `PRICE_DROP_FREE_BELOW` to 5: 0 of 38 shoppers whose drops totalled under $5 ever paid |
| D4 | No ads in an account's first N days | 3 days (`ADS_GRACE_DAYS = 3`) |
| D5 | Watches allowed on the free plan (2.1) | 3; unlimited on Unlimited |
| D6 | Welcome period (stage 3): length, what stays free after | 14 days; free keeps this week's savings at the shopper's warehouse, drops with credits, ads |
| D7 | Rewarded ads on (Profile, Plan & credits; SSV and `ADMOB_REWARDED_AD_UNITS` first) | Yes, after two weeks of banners |
| D8 | Quebec Law 25: personalized ads | Non-personalized by default, a "Personalized ads" switch in Profile to turn them on; ask counsel |
| D9 | iOS ads | **Decided 2026-12-31 (Maxim): yes, with 4.3.0.** The recommendation was: not before Android ads earn $100 a month |
| D10 | Paid installs | Stop rule §4: not above $2 per install until a cohort reaches 8 % paid by day 35 |
| D11 | Annual plan selected by default at the money moment (1.5) | Yes |
| D12 | **Privacy declarations vs the app (found 2026-12-16, §10; the four rows of the D12 table below).** Row 1, policy § 4: (A) Make the policy say what the app does: contributions are part of the service, not a setting; deleted with the account (true: `DELETE /api/me/account` → `crowdRepo.revokeForDevice`, scoped to this owner) or on request; drop "Crowdsourced sharing" from the opt-in list. (B) Bring the switch back (an app build; `DELETE /api/me/observations` still exists for it, kept for this reason) | **A now** (a website change, live in seconds once approved; draft below), and ask counsel whether Law 25 wants a separate consent for anonymised contributions: if yes, B in the next build. Nothing published until Maxim approves |
| D13 | **Plan 2.5, the "usually found" figure (measured 2026-12-16, prod, read-only).** Receipts bought 31-75 days ago (every window closed), the Dashboard's family-and-friends exclusions applied in the query (17 accounts; admins not removed): 339 receipts, 179 shoppers. **52.5 % of receipts were told a price drop; $4.98 found per receipt on average** ($6.50 median when one was found). Of the 34 shoppers with 3+ such receipts, **85 % were told at least one drop**, median total **$14.75** (a quarter $4.38 or less). Found = paid unit (`line_total / quantity`) minus the price told, times the units told; the best told price per line. | The figure exists; where it goes is Maxim's. His scan nudge rule (ScanReceiptNudge, 2026-12-16: no noise for shoppers already scanning) rules out a progress card for active scanners. **Recommendation:** one line in the existing "first" sheet, a share and no dollars: "Shoppers who scan 3 receipts: 85 % get a price drop." (FR: « Parmi les acheteurs qui numérisent 3 reçus, 85 % obtiennent une baisse de prix. ») A dollar figure from 34 shoppers is too thin to print; re-measure monthly. |

**D12, every place a declaration no longer matches the app (checked against `main` and the live pages, 2026-12-16):**

| # | Declared | What the app does | Where it must change | Options (recommendation first) |
|---|---|---|---|---|
| 1 | Policy § 4: price contributions are opt-in, "Share Costco prices" switch, delete on switch-off; § 1 "opt-in for crowdsourced price sharing"; § 5 "until you toggle … off"; Privacy by default lists it as opt-in | The switch was removed 2026-11-20; `getPrefs` forces sharing on; account deletion revokes the owner's observations (`crowdRepo.revokeForDevice`) | Policy EN + FR (§ 1, § 4, § 5, Privacy by default) | A: the policy says what the app does (draft below); counsel on Law 25. B: the switch back (app build) |
| 2 | Policy § 1 "App activity — screen views, scans completed, claims filed, language changes"; Play Data safety has no **In-app search history**; App Store label and `ios.privacyManifests` have no **Search History** | Since 2026-12-03 every search on Deals / Warehouse prices is stored with its words and the account (`app_usage_events` kind `search`, `backend/lib/usageEvents.js`) | Policy § 1 ("searches in the app"); Play Console Data safety: In-app search history, collected, not shared, Analytics; ASC App Privacy: Search History, linked, Analytics; `app.json` `NSPrivacyCollectedDataTypeSearchHistory` (next build) | Declare them (recommended: the searches are what found the coverage gap, §2.3). Or stop storing the words |
| 3 | **delete-account page**: "receipt or price-tag photos held for processing (removed by our daily cleanup once the account is deactivated)", "photos purged within our daily cleanup cycle"; Play answers sheet: receipt images "not retained by us"; policy § 5 says nothing of photos | Since audit #6 (H3) photos are kept **by age**: receipt photos and OCR captures 90 days from upload, through receipt AND account deletion (`pruneReceiptImages`, `RETENTION_RECEIPT_IMAGES_DAYS` / `RETENTION_OCR_CAPTURES_DAYS`, whose own description says to state the window in the policy) | delete-account page EN + FR, policy § 5, Play Data safety Photos (retained, not ephemeral) | A: the pages say "photos are deleted 90 days after upload, also after an account is deleted" (true today). B: delete a deleted account's photos at once (code; reverses H3's choice). Play reads the deletion page: **A before the next Android submission** |
| 4 | Policy § 5: "Analytics events — 90 days on our servers" | Nothing prunes `app_usage_events`; the first rows (2026-12-03) turn 90 days old on **2027-03-03** | A prune job (code) or the policy's number | Decide the window before 2027-03-03: 90 days (a prune in `runDbRetentionJobs`, built when asked) or a longer stated window (the funnel and cohort analysis use these rows) |

Same policy edit, same approval: Security **R3-6** (`Security/Security_Roadmap.md`): the inviter sees a referee's
Google name and photo (`referralsRepo.listReferees`), and § 4's "no link back to your identity" is untrue of the
`devices.owner_sub` link that export and erase use. Its fix is two sentences in the same § 4 rewrite: name the
referral disclosure, and "not shown to anyone; linked to your account only so you can export or erase it".

Rows 1-3 are text on priceback.ca and in the store consoles; nothing is published or changed without Maxim. Row 2's
manifest line and row 4's prune are code, built on his answer.

**D12 row 1 draft (A), § 4, for Maxim to approve before the website changes (EN; FR in the same meaning):**
> **4 Crowdsourced price contributions.** When you scan a Costco receipt, PriceBack adds anonymised price
> observations to its pricing database: (warehouse ID, SKU, unit price, date, hashed device ID). They are how
> PriceBack knows warehouse prices, which Costco does not publish, and they are part of the service rather than a
> separate setting. No receipt photo, no item name beyond the master product name on the receipt, no link back to
> your identity. They are deleted when you delete your account, at the latest 24 months after the latest
> observation, or sooner on request (section 6, Your rights & choices).

And in Privacy by default, remove "Crowdsourced sharing" from the list of opt-in features; in the retention schedule,
"retained until you toggle Share Costco prices off" becomes "retained until you delete your account". FR: § 4
"Contributions collaboratives de prix", the same three changes. The heading also loses "(opt-in only)" / "(opt-in)".
Also stale, in the app (fixed by Priceback #945, night window): the Privacy fallback modal (shown only when
the browser cannot open the policy) said receipt photos never leave the phone and that we never collect personal
information; receipt images are backed up to our storage and the account holds an email and a postal code.

## 13. Queries (prod `xjfrlzwonyaorwktnkpj`, schema `priceback`, read-only, 2026-12-16)

Every query starts from the same real-account set:

```sql
with cfg as (select value::jsonb j from priceback.app_config where key='DASHBOARD_EXCLUSIONS'),
exe as (select lower(jsonb_array_elements_text(j->'accounts')) e from cfg),
adm as (select jsonb_array_elements_text(value::jsonb) sub from priceback.app_config where key='ADMIN_USER_SUBS'),
par as (select user_sub sub from priceback.partners where user_sub is not null),
acc as (
 select u.* from priceback.users u
 where u.status and u.deletion_requested_at is null and not coalesce(u.flagged,false)
   and u.sub not in (select sub from adm) and u.sub not in (select sub from par)
   and lower(coalesce(u.email,'')) not in (select e from exe)
   and coalesce(u.ip_country,'') <> 'EG'
   and upper(replace(coalesce(u.postal_code,''),' ','')) not in (/* the excluded postal codes */))
```

The excluded postal codes are the test and partner households of `Technical/Shopper_Profiles_And_Conversion_Filters.md`;
they are not repeated here.

- **Q1 funnel by cohort:** per account, `exists(receipts)`, `count(receipts)`, first `topup_refs`,
  `subscription_started_at` unless `subscription_is_sandbox`; grouped by sign-up month.
- **Q2 platform and province:** the same, grouped by `app_platform` and `provinces.code`.
- **Q3 drops and locks:** `credit_ledger` joined to `credit_event_types`: first `price_drop_charge`, the sum of
  drop charges ÷ 15 (dollars), first row with `balance_after < 0`; payers among each group; median days to pay.
- **Q4 retention:** `app_usage_events` `kind='screen'`, Toronto days, sign-ups 12-04 to 12-14: active on day 0, 1,
  1-7, 7, and on 3+ days.
- **Q5 first-weeks path:** sign-ups since 12-04: screens Deals / WarehousePrices / WarehousePriceHistory / Scan /
  Receipts / Paywall / ManageSubscription, `kind='search'`, `receipts`, `unsaved_scans`.
- **Q6 province × cohort, drop size, debt:** as Q3, bucketed.
- **Q7 searches:** `kind='search'`, last 14 days, `results = 0` by screen and by query.
- **Q8 money:** `topup_refs` by product; `subscription_events` by product and event type.
- **Q11 searches that match no product (2026-12-16):** each empty search's query, accents folded, every word a
  substring of a Costco `products.search_text`; empty searches whose query matches none, over all searches, by screen.
  A lenient test (substring, no synonyms), so the true "nothing at all" rate is at most this.
- **Q12 paywall funnel (2026-12-16):** `app_usage_events` `kind='screen'`, `lag(screen)` and `lag(screen, 2)` per
  account ordered by `occurred_at, id`; a `Paywall` row's entry is the screen before `Scan` (the route that hosts
  it); the outcome is a purchase by the same account within 60 minutes (`subscription_events` INITIAL_PURCHASE /
  NON_RENEWING_PURCHASE / PRODUCT_CHANGE, not sandbox; `credit_ledger` `topup_purchase`, not sandbox).
- **Q13 paywall doors (from the build after 2026-12-16):** as Q12, with the door read from the `Paywall.<door>` row
  that follows a `Paywall` row for the same account within a few seconds; doors are `home_promo`, `home_low_balance`,
  `home_subscribe`, `home_guarantee`, `me_export`, `me_get`, `me_plan_card`, `me_guarantee`, `manage_plans`,
  `manage_resubscribe`, `ad_remove`. A `Paywall` row with no door row is a lock (its `reason`), a deep link or a build
  before this one.

Sources for §6.1: AdMob program policies (support.google.com/admob/answer/6128543), implementation guidance
(answer/2936217), banner implementations (answer/6275345), inline adaptive banners
(developers.google.com/admob/android/banner/inline-adaptive), interstitial guidance (answer/6066980), app open ads
(answer/9341964), rewarded ads (answer/7313578), native ads (answer/6329638); Google Play Ads policy
(support.google.com/googleplay/android-developer/answer/9857753); Apple App Review Guidelines 2.5.18, 3.1.2, 5.1.1,
5.1.2 and User Privacy and Data Use (developer.apple.com/app-store/user-privacy-and-data-use/); RevenueCat State of
Subscription Apps 2026 (as summarised in `15-growth-and-conversion-plan.md` §2).
