# 22 · Partner commission model (brainstorm, 2026-12-07)

Status: **decided (Maxim, 2026-12-07): founding partners 6 %, standard partners 4 %, of every purchase, for as
long as the partnership lasts.** The sections after "Final rate" are the brainstorm that led there, kept as history. Replaces the "$3 to $5 per sale" of doc 19 (Maxim, 2026-12-07:
*"$3/user is not accurate, if they buy credit or monthly it doesn't hold … base the math on the annual subscription,
5 % of the sales … around 7.25 % after the commission for platforms … the maximum … the advantage for our founding
partner; non-founding partners get only 1 month free subscription and less percentage"*).

The portal already supports every shape below: a code carries `commission_pct`, `cpa_amount` (a fixed amount),
`window_months` (how long renewals count), `hold_days` and `min_spend` (`partner_codes`, `partnerEarnings.js`). A
change of model is data, not code.

## Final rate (Maxim, 2026-12-07, third round)

| | Founding partners | Standard partners |
|---|---|---|
| Share of every purchase (subscriptions, renewals, credit packs) by the followers they bring | **6 %** | **4 %** |
| How long | each shopper's first year only (12 months from sign-up), for as long as the partnership lasts | same |
| Their own PriceBack | Unlimited Annual while active | 1 month of Unlimited |
| Their followers | 15 bonus credits (worth $1 in price drops) | same |

**Updated (Maxim, 2026-12-07, fourth round): three options the partner chooses from**, all configured in the database
(`app_config PARTNER_DEAL_OPTIONS`, `backend/lib/partnerDealOptions.js`, Priceback #888):

| Option | Founding | Standard |
|---|---|---|
| A share of every purchase in the shopper's first year | 6 % | 4 % |
| A share of the shopper's first purchase only | 10 % | 10 % |
| A fixed amount per purchase, every purchase (defaults = the 6 % / 4 % money, said as amounts) | $3.00 annual, $0.30 monthly, $0.35 pack | $2.00, $0.20, $0.23 |

The fixed amounts are placeholders equal in money to the share; Maxim sets the real ones in the setting. Negotiable when
a partner refuses or asks. Store fees counted at 30 % (worst case). Code setup: `commission_pct` 6 or 4, `window_months` empty (no end),
`referee_credits` 15 on sign-up. Partner Terms §2 ("renewals for 12 months") changes to "for as long as the
partnership lasts" before the first founding partner signs.

## The market (2026-12-07)

| Program | What the shopper pays | What a partner gets | Source |
|---|---|---|---|
| Consumer subscription apps, benchmark | | **15–30 %** of subscription revenue; "start at 15–20 % of the first purchase" | insertaffiliate.com (Rewardful data), June 2026 |
| Mobile apps paying per action | | **$5–15** per first purchase or trial | same (Business of Apps) |
| Health and fitness apps | | 10–25 % | same |
| Finance / fintech apps | | $50–200 per qualified lead | same (Referral Candy) |
| Rocket Money (US, savings app) | free tier + paid Premium | **$4–10** per action, on Impact | rocketmoney.com/affiliates |
| Capital One Shopping (US, price tracking) | free | $40–200 to each side, a consumer referral (paid by the card issuer) | frequentmiler.com, itsworththefee.com |
| Wealthsimple (Canada) | free | $25 per referral, +$50 "Super Referrer" | wealthsimple.com/promotions |
| YNAB / Monarch (budgeting, US) | $109 / $99.99 a year | no public creator rate found | myfinancialfreedomtracker.com |
| No public creator program found | Flipp, Checkout 51, Caddle (Canada) | | |
| **PriceBack** | $49.99 a year, $4.99 a month, packs $3–10 | **6 % / 4 %**, on each shopper's first year only | |

**Maxim's reading (2026-12-07):** the programs above are not all comparable: most are US and at a much bigger scale,
or move money (fintech). **Rocket Money is the good comparison** ($4–10 per action). **Amazon's affiliate program pays
1–10 %** by category. 6 % sits inside Amazon's range.

Earlier reading: 6 % is **below the usual 15–30 %** for consumer subscription apps, and below the $4–10 Rocket Money pays
per action. What PriceBack offers that most don't: **no end date** (renewals pay for as long as the partnership lasts,
where many programs stop at 12 months), the founding label, a year of Unlimited for the creator, and 15 bonus credits
that give followers a reason to use the code. Expect more "is that all?" replies than the benchmark programs get; the
negotiation room is for those.

## Our latest results, and what 6 % / 4 % pays (2026-12-07)

**Measured** (production, family and friends and partners left out):
- Sign-ups: **23 a day** over the last 7 days (161), from Maxim's five one-line Facebook group posts a day.
- Paying: **1.7–2.3 %** of each cohort so far (the last week is still young); Maxim measured 3 % on 12-05.
- What paying shoppers bought (all time, store purchases): **4 annual, 11 monthly, 7 credit packs** (2 × $10,
  3 × $5, 2 × $3): 18 % annual, 50 % monthly, 32 % packs.

**Assumed** (to check as cohorts age): a monthly subscriber keeps 6 months in year one; a pack buyer buys one pack a
year (the $5.86 average).

**One paying shopper, year one:**

| | Annual | Monthly (6 months) | Pack | Weighted by our mix |
|---|---|---|---|---|
| Paid (price) | $49.99 | $29.94 | $5.86 | **$25.85** |
| We keep after 30 % | $34.99 | $20.96 | $4.10 | $18.10 |
| Founding partner, 6 % | $3.00 | $1.80 | $0.35 | **$1.55** |
| Standard partner, 4 % | $2.00 | $1.20 | $0.23 | **$1.03** |
| Every later year | annual: $3.00 / $2.00 a year | monthly: $0.30 / $0.20 a month | | |

6 % of the price is **8.6 % of what we keep**; 4 % is 5.7 %.

**One reel, founding partner (6 %), year one.** Sign-ups per reel are not measured yet (click tracking measures
them); each column is one assumption, each row one paying rate.

| Sign-ups from the reel | 2 % pay (measured) | 3 % (Maxim, 12-05) | 5 % | 10 % (Maxim's target) |
|---|---|---|---|---|
| 50 (≈ 11 of Maxim's group posts, 4.6 sign-ups each) | $1.55 | $2.33 | $3.88 | $7.75 |
| 200 | $6.20 | $9.30 | $15.50 | $31.00 |
| 1,000 | $31.00 | $46.50 | $77.50 | $155.00 |
| 12,500 (Maxim's estimate: 50k views × 25 %) | $388 | **$581** | $969 | $1,938 |

How to check a row: sign-ups × paying rate × $1.55. A creator who posts every week adds one row a week, and every
annual shopper keeps paying the creator $3.00 a year after that.

**What we keep** on the same reel, at 3 % paying and 200 sign-ups: 6 paying shoppers × $18.10 = $108.60 in year one,
minus $9.30 to the partner = **$99.30**, plus $31.99 a year from each annual shopper who renews (we keep $34.99, minus
$3.00 to the partner; $32.99 at 4 %).

## History: second round (superseded)

### Decided (Maxim, 2026-12-07, second round)

1. **Store fees are always counted at the worst case: 30 %.** Never Apple's Small Business Program (approval may not
   come, or the cap may be passed). Every figure in this doc and every future rate uses 30 %.
2. **Two options, per purchase type, offered to each partner (they pick):**
   - **Flat share of every purchase, for as long as the partnership lasts:** **6 %** founding partners, **4 %**
     standard. Renewals of the shoppers they brought keep paying (annual purchases included, year after year): a
     partner who stops posting still earns on them, and can bring new shoppers years later.
   - **First-year purchases only**, at a higher share (rate to set, see below).
   Both are starting points: they can be negotiated or adjusted when a partner refuses or asks.
3. **Founding partners:** the maximum share and Unlimited Annual while active. **Standard partners:** the lower share
   and 1 month of Unlimited.
4. Maxim's view: the rate could go even lower (his reel estimate below).

What 6 % / 4 % of the price costs us, at the 30 % fee: **8.6 % / 5.7 % of what we receive**.

| Per purchase | Price | We receive (30 %) | 6 % founding | 4 % standard |
|---|---|---|---|---|
| Annual | $49.99 | $34.99 | $3.00 | $2.00 |
| Monthly | $4.99 | $3.49 | $0.30 | $0.20 |
| Pack $3 / $5 / $10 | | $2.10 / $3.50 / $7.00 | $0.18 / $0.30 / $0.60 | $0.12 / $0.20 / $0.40 |

**The first-year option's rate, so the two are fair to each other:** a shopper who renews N years pays the flat partner
6 % × N of one year's price. With 3 years expected, the flat option is worth 18 %, so first-year-only is about
**15–18 % founding, 10–12 % standard**. Set it lower if renewals are expected to last longer.

**Terms to update once the rates are final** (`20-partner-terms.md` §2 and `src/lib/terms.ts` in Priceback-Partners):
§2 says renewals count for 12 months; the flat option pays them for as long as the partnership lasts. A code's
`window_months` NULL = no end; set 12 on first-year codes.

### Maxim's reel estimate, and the assumption to check

Maxim: a 20k creator's reel reaches at least 50,000 people; 25 % download (Facebook's minimum); 3 % of downloads pay
(measured on 2026-12-05) → 12,500 downloads → 375 paying → **$1,875** for the creator at $5 each.

The 25 % is the step to check. On Facebook ads, ~25 % is a typical **click-to-install** rate: a quarter of the people
who **tap the link** install, not a quarter of the people who **see** the post. From a view, 0.5–2 % usually tap a
link in bio or a pinned comment. With the same reel:

| Step | Maxim's estimate | With view → tap 1–2 % |
|---|---|---|
| Views | 50,000 | 50,000 |
| Tap the link | (all) | 500–1,000 |
| Install (25 % of taps) | 12,500 | 125–250 |
| Pay: 3 % today / 5–10 % soon | 375 | 4–8 / 6–25 |
| Partner earns at 6 % ($3 an annual) | | **$12–75 per reel** |

**Correction (Maxim, 2026-12-07):** his figures don't come from ads. Five one-line posts a day in Facebook groups, each
with about 2 comments, bring about 20 new users a day. Production agrees (family, friends and partners left out):
**161 sign-ups in the last 7 days (23 a day)**, 43 the week before, 229 in the 16 days before that. So the "1–2 % tap"
column is a guess from ad benchmarks; Maxim's low-effort posts already do better than it implies. The view counts of
those posts are unknown, so neither column is measured end to end.

Measured on the same cohorts: **1.7–2.3 % of sign-ups have paid so far** (the last week's cohort is still young; Maxim
measured 3 % on 12-05), and **only 16 % of last week's sign-ups scanned a receipt** (26 of 161). Activation, not the
rate, is the biggest lever: a creator who shows the scan and the drop moves that number.

An explained video converts better than an ad, and the warehouse deals, prices and live stock bring more traffic, so
the right column is a floor, not a forecast. **The first partners' click tracking (`Technical/Partner_Click_Tracking.md`,
phase 1) measures it**: clicks per view, installs, sign-ups and paying shoppers per reel, and the rate is set on
that, not on either guess.

## Prices (CAD, production `subscription_plans` / `credit_packs`, 2026-12-07)

| Product | Price | We receive after the store's 15 % | after 30 % |
|---|---|---|---|
| Unlimited Annual | $49.99 | $42.49 | $34.99 |
| Unlimited Monthly | $4.99 | $4.24 | $3.49 |
| Credit pack Starter / Pro / Max | $3 / $5 / $10 | $2.55 / $4.25 / $8.50 | $2.10 / $3.50 / $7.00 |

Which fee applies: **always 30 %** (Maxim, 2026-12-07: the worst case). The 15 % column is shown for comparison only.

## Why $3–5 per sale didn't work (Maxim is right)

$3 on a $4.99 month is 71 % of what we receive; $3 on a $3 pack is more than all of it. A fixed amount only works per
plan (see option C).

## What a partner would earn, by model

A Quebec creator with 20k followers, one video at 20k views. Assumptions, not measurements: 1 % click (200), 30 % of
clicks sign up (60), 3.5 % of sign-ups pay (doc 19's funnel: 2 paying), mix of 1 annual + 1 monthly kept 12 months.

| Model | Per annual sale | Per monthly sale (12 months) | Per pack | The video above earns | 100 paying shoppers earn |
|---|---|---|---|---|---|
| **A. 5 % of every sale** (Maxim's maximum) | $2.50 | $3.00 | $0.15–0.50 | **~$5.50** | ~$275 |
| A'. 3 % (standard partners) | $1.50 | $1.80 | $0.09–0.30 | ~$3.30 | ~$165 |
| **B. 25 % of the first year, then 0** | $12.50 | $15.00 | 25 % | **~$27.50** | ~$1,375 |
| B'. 15 % of the first year | $7.50 | $9.00 | 15 % | ~$16.50 | ~$825 |
| **C. Fixed per first purchase** ($10 annual / $1 monthly / $0.50 pack) | $10 | $1 once | $0.50 | ~$11 | ~$550 |

## The two ways to look at it

**As a share of margin (Maxim's view).** Commission comes out of revenue that also pays the servers, the AI reading,
the database, the tools and the hours. Seen this way, 5 % is a sound ceiling, and it is what we can give forever, on
every sale, renewals included.

**As the price of a new paying shopper.** The commission is paid once per shopper who would not have come otherwise;
afterwards that shopper renews (no subscriber has cancelled so far). The yardsticks we already use:

- Ads: about US$3 per install (doc 15's ceiling), and 3–4 % of sign-ups pay, so **about $75–100 per paying shopper**
  through ads.
- Doc 18: *"Continue a partner only if their cost per paying user is under about US$25."*

Option A pays **$2.50–3.00 per paying shopper**, a tenth of what we accept for a partner and a thirtieth of an ad.
Option B pays $12.50–15, still under the $25 line, and only in year one; from year two the shopper's full renewal is
ours.

Running costs per shopper are small at today's scale (the whole infrastructure is roughly $40 a month,
`Operations/Infrastructure_Cost_Rules.md`, plus the AI reads); the hours are a fixed cost, which a commission
neither raises nor lowers.

## The risk with A alone

At 5 %, the 20k creator earns **about $5 per video**. Creators compare that with a typical $150–500 fee for a reel at that size (an estimate); they stop after
one post, or ask for the fee we refuse. It also clashes with doc 19's "it pays far more than a one-off reel over time"
and "$1,000–2,000 a month for a 100k creator": at 5 % (about $2.75 per paying shopper) that needs
roughly 360–730 new paying shoppers every month. **If A is
chosen, that sentence comes out of the email** (a promise of earnings must be true, Competition Act).

## First proposal (superseded by "Decided" above)

Keep Maxim's structure (founding at the maximum, standard lower with 1 month of Unlimited) and Maxim's 5 % as the
long-term share, but pay the first year more:

| | Founding partners (the first creators) | Standard partners |
|---|---|---|
| First year of each shopper they bring | **25 %** of every payment | **15 %** |
| After that, while they are a partner | **5 %** of every renewal | **3 %** |
| Their own PriceBack | Unlimited Annual while active | 1 month of Unlimited |
| Their followers | 15 bonus credits (worth $1 in price drops) | same |
| Paid | monthly by Interac from $25, after the hold | same |

What it costs us on an annual shopper: $12.50 in year one (29 % of the $42.49 we receive), then $2.50 a year. Year two
pays it back. On a monthly shopper: $1.25 a month for a year, then $0.25.

If that is too much, **option C** (a fixed amount per first purchase) is the simplest to say in an email ("$10 for
every follower who takes the annual plan") and caps the cost exactly.

Prices from production 2026-12-07. Store fees: Apple App Store Small Business Program, Google Play service fees.
