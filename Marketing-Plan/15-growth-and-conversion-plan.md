# Growth and conversion plan: spread faster, convert better (2026-12-04)

Written after the first Meta test (Meta Ads details: `14-meta-ads-campaign-strategy.md`). Data: production
database, aggregates only, accounts not deleted or flagged. Benchmarks are vendor data, not PriceBack's own.

## 1. Where PriceBack stands (699 sign-ups)

| Step | Accounts | Rate |
|---|---|---|
| Signed up | 699 | 100 % |
| Scanned at least one receipt | 220 | **31.5 %** (68.5 % never scan) |
| Charged for a price drop | 148 | 21 % |
| Balance went below zero (locked) | 101 | 14.4 % |
| **Paid** (credit pack or subscription) | 21 | **3.0 %** |

- Paid within 35 days of sign-up: **1.9 %** (accounts older than 35 days: 6 of 313) and **2.6 %** (last 35 days:
  10 of 386).
- Of the 21 payers, 20 had scanned a receipt, 19 were charged for a drop and **17 had gone below zero first**.
  Locked accounts pay at **16.8 %** (17 of 101); scanners pay at **9.1 %** (20 of 220).
- Counted per sign-up, not per download, so true download-to-paid is lower.

## 2. Benchmarks

| Source | Number |
|---|---|
| RevenueCat 2026, freemium apps, day-35 conversion | **2.1 %** (hard paywall 10.7 %) |
| RevenueCat 2026, all categories, day-35 download-to-paid | 2.6 % on iOS, 0.9 % on Google Play |
| RevenueCat 2026, Shopping category, day-35 download-to-paid | about 1.3 % (read from a summary, not verbatim) |
| RevenueCat 2026, Utilities | download-to-trial 6.5 %; no download-to-paid figure found |

No public figure was found for Finance or Lifestyle. Treat the comparison as "same ballpark", not exact.

**Reading:** PriceBack's conversion (1.9-2.6 %) is **at the freemium benchmark and above the Shopping one**. The
conversion step is not what is broken. The leak is upstream: **68.5 % never scan a receipt**, and the people who
reach the lock convert well. More installs of people who never scan will not pay back.

## 3. Plan, in priority order

Communities and platforms now limit organic reach without paid ads (Maxim, 2026-12-04), so organic posting is
a supporting channel, not the engine. The engine is: activate more of the people who already arrive, make each
user bring others, pay partners only per result, and keep paid ads as small gated tests.

| # | Phase | When | Cost | What |
|---|---|---|---|---|
| 0 | Measure | days 1-3 | free | Weekly numbers: sign-ups, first scan, drop seen, locked, paid, by source. Use `priceback.ca/app?s=<source>` for every link; count Meta Android by new accounts per day (Meta cannot count installs yet). |
| 1 | **Activation** (biggest lever; **scans below zero, day 0/1/3 pushes and the receipts-export tip built 2026-12-04**, doc 16) | weeks 1-2 | dev time | Get the first scan in the first session; push on day 0, 1 and 3 ("scan your last Costco receipt"); show a sample of what a shopper could get back; never let a below-zero balance stop scanning; let a locked shopper claim one drop now. |
| 2 | **Conversion moments** | weeks 1-3 | dev time | Charge on the first drop reveal (decision pending); send drop pushes in the local morning (**done 2026-12-04**, see doc 16). Removed on 2026-12-04 by Maxim: the "$80/month" Unlimited copy item (Unlimited is $4.99/month or $49.99/year; the "$80" in the app is a savings threshold in the help text, not a price) and the "shorten the drop review delay" item (the ~15-day delay was for expired receipts only, not a general delay). |
| 3 | **Product-led spread** (detailed plan: doc 17) | weeks 2-3 | credits | Shareable "I got $X back" card with a referral code at claim success; make the existing two-sided referral credits visible at that moment; review prompt right after a successful claim. |
| 4 | **Creators and partners, pay per result** (detailed plan: doc 18) | weeks 2-4 | commission only | 5-10 Canadian savings and Costco-finds creators, newsletters and group admins, each with their own `?s=` link; pay credits or a fixed amount per verified paying user (doc `10-creator-and-agency-partner-program.md`). |
| 5 | **Paid micro-tests with a stop rule** | weeks 3-5 | about $70 per test | Apple Ads Search Results $3-5/day, total cap about $70 over two weeks, no "Costco" keywords. Google Search $3-5/day on intent phrases (skip the $600-credit offer: it forces about $10/day). Meta Android: keep as awareness, widen pin radius to 10 miles. |
| 6 | **Measurement fix in the app** | next build | dev + release | Facebook SDK or Meta Install Referrer so Meta and the iOS 14+ option work; ship only through the lab-lane rule. |

### Stop rules for paid tests

Revenue per paying user is about US$50 (yearly plan) or $3-10 (packs). At 3 % paying, an install is worth about
**US$1.5**. Continue a paid channel only if the cost per install is under about **US$3 AND** at least 25 % of its
installs scan a receipt within 7 days; otherwise pause it. If phase 1-2 lift paying to 5 %, an install is worth
about US$2.5, and the limit rises with it.

### Targets (proposals, to be agreed)

First-scan rate 31 % -> 45 % in 30 days; paid within 35 days 2.6 % -> 4 %; locked accounts that pay stay at 15 %+.

## 4. Decisions for Maxim

1. Phase 2, first payment on first drop reveal: a pricing and backend decision (listed as "not yet decided" in
   `Conversion_Analysis_2026-10-29.md`).
2. Which creators and partners to approach first, and the commission amount.
3. Whether to run the Apple Ads and Google tests at all, given the stop rule.
4. When to cut the build with the Facebook SDK.

## 5. The rest, documented only (not implemented)
- **Paid micro-tests (phase 5):** Apple Ads Search Results and Google Search with the stop rule above; Maxim concluded paid is too
  expensive for now. Revisit once activation and the share loop lift the value of an install.
- **Measurement in the app (phase 6):** Facebook SDK or Meta Install Referrer in the next build (lab-lane rule for native SDKs),
  so Meta can count installs and the iOS 14+ campaign option appears. Open Meta items: Android pin radius 1 -> 10 miles (needs
  Maxim's OK), delete the draft "Priceback Launch - Copy", iPhone campaign paused until the SDK ships.
- **Plans:** item 4 in `17-product-led-spread-plan.md`, item 5 in `18-creators-and-partners-pay-per-result-plan.md`, what was built in
  `16-activation-and-morning-pushes-built.md`.
