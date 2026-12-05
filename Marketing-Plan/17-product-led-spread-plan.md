# 17 · Plan: product-led spread (plan item 4)

Goal: every shopper who just got money back brings others, at almost no cost. Platforms now throttle organic reach, so the
product itself must carry the message. Not built yet; this is the plan.

## Moments (in order of value)
1. **Claim success** (the shopper just saw $X back). Highest emotion, highest willingness to share.
2. **First drop reveal** (before the claim), for the shareable "found $X" teaser.
3. **After the second claim**, the review prompt.

## A. Shareable "I got $X back" card
- A generated image card (PriceBack mark, the amount, the product name optional and OFF by default, "Costco price match"),
  built on the phone from the claim data, shared with the OS share sheet.
- Link inside the share text: `priceback.ca/app?s=share&ref=<referral code>` so the source report counts shares.
- Privacy: no name, no receipt, no warehouse. The amount only. EN/FR text through `t()`.
- Rule: never show the card when the amount is under $1 (nothing to brag about).

## B. Referral made visible
- The two-sided referral credits already exist. Show them on the claim-success screen: "Give 25 credits, get 25" (use the live
  configured amounts, never a hardcoded number) with the share button next to it.
- The referred shopper lands with the code applied (deep link already carries it).

## C. Review prompt
- Ask for the store review right after a **successful claim**, once per shopper per year, never on a refusal, never in the first
  session, never when a push-token or sign-in problem is open. Use the native in-app review API; no custom persuasion
  (see the iOS rule "a permission explainer may not persuade", 5.1.1(iv)).

## Measure
- Shares per claim, installs from `s=share`, referred sign-ups reaching a first scan within 7 days, rating after the prompt.
- Success bar: 8 % of claimers share; each share brings at least 0.15 installs. Review after 4 weeks.

## Order and size
1. Referral line on the claim-success screen (small, backend already there).
2. Share card (medium: image generation + share sheet + i18n).
3. Review prompt (small, but gated and rate-limited).
Ships in one app build; shopper-facing, so it goes through the normal store release.

## Risks
- Misleading amounts: use the claimed amount only, never an estimate.
- Spam feel: one share button, no auto-share, no contact upload.
