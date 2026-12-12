# 24 · Micro-creator tier: small accounts, start small, earn the year (proposal, 2026-12-09)

Status: **proposal for Maxim.** Nothing below is sent or built until he decides the four open points at the end.

## Why (Maxim, 2026-12-09)

> "find a solution for low followers accounts (3K–5K or less), maybe offer just 1 month unlimited, not a full year,
> and if the account brings over 100 paid users he auto-upgrades or admin-approval upgrades to unlimited annual …
> be prepared to get the whole Canadian market on board … be in every house, even for deals only … people love the
> idea but lose interest at payment, so the influencer's role is to explain and clarify and bring them without
> hesitation."

Today small accounts are cut off: **under 3K = skipped** (doc 19 "Targeting"), and the v4 email offers every creator
a year of Unlimited. Production (2026-12-09): **22 profiles were set to not_a_match only for being under 3K**, and 12
more 1K–5K accounts sit in the queue or were contacted. A micro deal that costs us almost nothing opens that pool and
every one like it.

## What already exists (no new code for the start)

The **standard tier** is already this deal (`backend/lib/partnerDealOptions.js`, migration 0086):
**1 month of Unlimited** on the test code, **4 %** of every purchase in each follower's first year (or 10 % of the
first purchase, or a fixed amount), 15 bonus credits for followers. The founding tier is 12 months + 6 %.
So "start with 1 month" = create the partner as **standard**. What's missing is the **promotion rule** and the
**email that says it**.

## The math on "100 paid users" (measured, doc 22)

Sign-up → paying is **about 2 %** in production (Maxim measured 3 % on 12-05).

| Paying followers | Sign-ups needed at 2 % | at 3 % | What a 3K account brings per post (estimate: 20–100 sign-ups) |
|---|---|---|---|
| 5 | 250 | 170 | reachable in a month of weekly posts |
| 25 | 1,250 | 830 | a strong micro creator, several months |
| 100 | 5,000 | 3,300 | out of reach for a 3K account; it's a 50K+ result |

At 100, almost no small creator ever upgrades, so the promise reads as a wall rather than a goal. What we give away
is cheap: a year of Unlimited costs us OCR only, while 5 paying followers leave us about **$90** in year one
(5 × $18.10 after 30 % store fees).

## Recommendation: a three-step ladder

| Step | When | They get | Who decides |
|---|---|---|---|
| **Starter** (any size ≥ 1K, Canadian, Costco content) | they say yes | 1 month Unlimited · 4 % · followers get 15 credits | — (standard tier) |
| **Year earned** | **5 paying followers** | Unlimited extended to 12 months | auto-flag, Maxim approves on the desk |
| **Founding** | **25 paying followers** (Maxim's bar: 100) | founding tier: 6 % (new followers) + Unlimited renewed while active | auto-flag, Maxim approves |

- **"Paying follower"** = a shopper who signed up with the partner's code, made at least one store purchase that is
  past the 30-day hold and not refunded, and is not the partner's own account or a known family/friend account.
- **Why approval, not fully automatic:** the flag is automatic (the desk shows the count and a "Promote" button,
  plus an email to Maxim when a partner crosses a step), but a human click catches a creator buying through their own
  family's accounts. One click, no extra work.
- **Rate change on promotion:** 6 % applies to followers who sign up **after** the promotion; codes are frozen at
  first redemption (`partnersRepo.updateCode`), so nothing already earned is re-priced.
- **Same deal for everyone** stays true: the ladder is public on priceback.ca/partners, and every creator can climb it.
  Bigger creators (10K+) keep the founding offer from the first email, as today.

## The creator's job: take the hesitation out of paying

The micro brief (sent with reply template A) gives them the three answers that make people pay:

1. **"It pays for itself."** One drop usually covers a month ($4.99); 3 in 4 people who scan get one.
2. **"You can't lose on the annual plan."** No price drop in the first year → we add another year of Unlimited
   (Price-Drop Guarantee; never call it "free").
3. **"Try before you pay."** Every new account starts with trial credits, plus 15 bonus credits with my code (worth
   $1 in price drops). Credits are said in price-drop dollars, never in scans.

Format that works for small accounts: one Costco haul reel showing their **own** drop from the app, with code in the
caption and bio; #ad / #pub.

## v4-micro · first email (short; for accounts under 5K)

Same rules as v4: no code in the first email, partner created only after "yes".

**EN, subject:** Paid partnership: PriceBack × {{handle}}

> Hi {{first_name}}, {{personal_line}}.
>
> I'm Maxim, founder of PriceBack, a Canadian app that tells shoppers when an item drops after they bought it, so
> they can get the difference back. 3 in 4 people who scan their receipts get a price drop.
>
> I'd love you as a partner: you share your code, your followers get 15 bonus credits (worth $1 in price drops), and
> you earn 4 % of every purchase they make in their first year. You start with **a month of PriceBack Unlimited**
> to try it on your own Costco receipts; when **5 of your followers subscribe**, it becomes a full year, and at
> **25** you move up to our founding-partner terms. No fee, no minimum, no exclusivity. Details:
> https://priceback.ca/partners
>
> Reply "yes" and I'll send your personal code and link.
>
> Maxim Lucas, Founder · marketing@priceback.ca

**FR, objet :** Partenariat rémunéré : PriceBack × {{handle}}

> Bonjour {{first_name}}, {{personal_line}}.
>
> Je suis Maxim, fondateur de PriceBack, une app canadienne qui avertit quand un article baisse de prix après
> l'achat, pour récupérer la différence. 3 personnes sur 4 qui numérisent leurs reçus obtiennent une baisse de prix.
>
> J'aimerais t'avoir comme partenaire : tu partages ton code, tes abonnés reçoivent 15 crédits bonis (l'équivalent
> de 1 $ en baisses de prix) et tu touches 4 % de chaque achat qu'ils font pendant leur première année. Tu commences
> avec **un mois de PriceBack Illimité** pour l'essayer sur tes propres reçus Costco; quand **5 de tes abonnés
> s'abonnent**, ça devient une année complète, et à **25** tu passes aux conditions de partenaire fondateur. Aucuns
> frais, aucun minimum, aucune exclusivité. Les détails : https://priceback.ca/partenaires
>
> Réponds « oui » et je t'envoie ton code personnel et ton lien.
>
> Maxim Lucas, fondateur · marketing@priceback.ca

(Footer as v4: #ad note, independence line, address, "reply stop". Figures re-checked before the first send.)

## What to build once Maxim decides (small)

1. Desk → Partners: a **paying followers** column (rule above) and a **Promote** button (extend the partner's
   Unlimited to 12 months; switch tier to founding at step 2).
2. Daily cron (logs to `job_runs`): partners crossing 5 / 25 → email to Maxim.
3. Partner portal: the ladder and "3 more paying followers to your year" progress.
4. priceback.ca/partners (EN/FR): the ladder, public, so it stays the same deal for everyone.
5. Targeting floor in doc 19/23: 3K → 1K, with the vetting rules unchanged (Canadian, Costco content, real comments);
   re-open the 22 small-account `not_a_match` rows.

## Open points for Maxim

1. **Steps:** 5 → year, 25 → founding (recommended), or one step at 100?
2. **Promotion:** auto-flag + your approval (recommended), or fully automatic?
3. **Floor:** 1K followers (recommended), or keep 3K?
4. **Founding at the top step:** 6 % on new followers + Unlimited renewed while active, as for founding partners today?
