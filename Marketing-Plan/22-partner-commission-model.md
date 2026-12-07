# 22 · Partner commission model (brainstorm, 2026-12-07)

Status: **brainstorm with Maxim, nothing decided.** Replaces the "$3 to $5 per sale" of doc 19 (Maxim, 2026-12-07:
*"$3/user is not accurate, if they buy credit or monthly it doesn't hold … base the math on the annual subscription,
5 % of the sales … around 7.25 % after the commission for platforms … the maximum … the advantage for our founding
partner; non-founding partners get only 1 month free subscription and less percentage"*).

The portal already supports every shape below: a code carries `commission_pct`, `cpa_amount` (a fixed amount),
`window_months` (how long renewals count), `hold_days` and `min_spend` (`partner_codes`, `partnerEarnings.js`). A
change of model is data, not code.

## Prices (CAD, production `subscription_plans` / `credit_packs`, 2026-12-07)

| Product | Price | We receive after the store's 15 % | after 30 % |
|---|---|---|---|
| Unlimited Annual | $49.99 | $42.49 | $34.99 |
| Unlimited Monthly | $4.99 | $4.24 | $3.49 |
| Credit pack Starter / Pro / Max | $3 / $5 / $10 | $2.55 / $4.25 / $8.50 | $2.10 / $3.50 / $7.00 |

Which fee applies: Google Play charges **15 %** on every subscription, and 15 % on the first US$1M a year of other
sales. Apple charges **15 %** under the Small Business Program (under US$1M a year, if PriceBack is enrolled), else 30 %
in a subscription's first year and 15 % after. **To check: is PriceBack enrolled in Apple's Small Business Program?**

So 5 % of the price is **5.9 % of what we receive** at 15 %, and 7.1 % at 30 %. (The 7.25 % estimate matches a 31 %
fee; at our size it is most likely 15 %.)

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

## Proposal to discuss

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

## Decisions for Maxim

1. A (5 % / 3 % flat), the proposal (25 % → 5 %, 15 % → 3 %), or C (fixed per first purchase)?
2. How long renewals pay: 12 months (today's terms, `window_months` 12) or as long as the partner is active?
3. Apple Small Business Program: enrolled? (It changes every figure above by up to 16 points.)
4. The email's `{{rate_line}}`: say the number ("25 % of their first year") or "a share of every sale"?

Prices from production 2026-12-07. Store fees: Apple App Store Small Business Program, Google Play service fees.
