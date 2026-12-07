# 19b · Outreach review after the first 16 emails (2026-12-07)

What worked and what did not in the first two waves of `19-influencer-partnership-proposal-email.md` (v3 and
v3.1), checked against the production database, and what changes in v4. Written for Maxim's review before
any new creator is contacted.

## The numbers

| | Wave 1 (v3, 12-06) | Wave 2 (v3.1, 12-06/07) | All |
|---|---|---|---|
| Sent | 7 (1.6k–7.2k followers) | 9 (5.8k–22.2k) | 16 |
| Delivered | 7 | 8 (1 bounce) | 15 |
| Replied in 24 h | 0 | 3 (Majorie 22.2k in 3 h, Trycia 12.3k in 12 min, Mel 13.7k in 12.5 h) | 3 (20 %) |
| Said no / stop | 0 | 0 | 0 |

Older Meta DMs (Nov, v0): 13 contacted, 2 replies (Vithusha & Vinoshan asking a fixed fee + commission;
Mohamad Younes declined).

The sample is small, but the split is clear: every reply came from a 10k–25k account. Nobody under 8k has
replied yet (their follow-up is due 12-10).

## What went well

1. **The subject line and the personal line work.** "Partenariat rémunéré" plus one real post of theirs
   got a 20 % reply rate in a day, three times the usual cold rate. Trycia answered in 12 minutes.
2. **The 10k–25k tier answers.** All three replies are 12k–22k. They are used to brand deals and answer
   fast. Keep this tier first.
3. **The product is an easy pitch.** Nobody questioned whether the app is useful. Majorie already asks
   Costco for price adjustments herself, and that is the best profile: she does by hand what the app does.
4. **French for Quebec.** All three replies are Quebec creators, answering in French.
5. **Nobody said "stop"**, and there were no spam complaints from the marketing@ alias.
6. **The log works.** Replies, the bounce and the Nov Meta contacts are in `creator_outreach`, so nobody
   gets a second first message (costco.windsor.mama was caught that way).

## What went wrong

1. **Every reply asked the same four things**: the rate, how and when they are paid, how long, and the
   contract. The first email says "set together", so each reply needs a second round trip and Maxim's
   input. **Fix (v4):** the email links to a public partner page (`Website/Partners_Page_Draft.md`) with
   the terms, and the email says "up to $5 per paid sale". Rate per code stays in the portal.
2. **Every reply wanted to try the app first**, and we had no way to let them do it without a manual
   step. **Fix (v4):** each email carries a personal test code (Unlimited Annual, one use) and the three
   steps to use it. See "The test code" below.
3. **Two of four replies asked for money upfront** (Trycia, Vithusha & Vinoshan). Both describe
   themselves as **UGC** creators (Trycia teaches UGC as a side income; Vithusha's profile says "UGC").
   UGC creators sell content by the piece; an affiliate deal is not their model. **Fix (Maxim, 2026-12-07):**
   UGC creators are **never skipped**: they get a different proposal that asks their rates and their average
   reach (19, "v4 · UGC creators"), and Maxim decides go or no go on the answer.
4. **A rule was broken:** @mel.ferland (1.6k) was emailed although under 3k is skipped. No follow-up to her.
5. **A bounce from a typo in a bio** (aa.chevierr@gmail.com for Andrée-Ann Chevrier). **Fix:** before
   sending, compare the address to the name and handle; when it looks misspelled, contact by DM instead.
6. **Two proof points in the email are not supported by the database as measured today** (see next
   section). This is the most important item: partners will repeat them in #ad posts, and a claim in an
   ad must be true and provable (Competition Act).
7. **"Share your link and earn" is not how earnings work today.** The portal's share link
   (`priceback.ca/?code=…`) does not carry the code into the app (the site ignores `?code=`, and there is no
   install-referrer attribution); a partner earns only on shoppers who **type the code while creating their
   account**. A partner who posts only the link earns nothing, and will think we don't pay. **Fix (v4 + guide):**
   every post says the code out loud and in writing (`21-partner-tutorials.md`, Part 3). **Product fix proposed:**
   the site shows "Your code: X" when `?code=` is present, and the Android install referrer pre-fills the onboarding
   code field. Worth doing before the first partner posts.
8. **Meta's creator search was down**, so only 2 of 10 sends happened on 12-07. Not ours to fix; email
   creators found on TikTok/Instagram bios fill the day.

## The claims, checked against production (2026-12-07)

Read-only queries on the production database, Costco receipts whose 30-day window has passed, every
drop the shopper was told (price-drop notifications) or claimed.

| Claim in v3.1 | What the data says | v4 wording |
|---|---|---|
| "3 in 4 people who scan their receipts get a price drop" | **66 %** of shoppers (95 of 145) got at least one drop; **74 %** of those who scanned 4 receipts or more (17 of 23) | "**2 in 3** shoppers who scan get a price drop, **3 in 4** of those who scan regularly" |
| "On small grocery receipts alone they average close to $30–40 in price drops a month" | Shoppers with a drop in a month got **$12.31** on average that month (median $9.00; 191 shopper-months) | Removed. Use "**an item that drops comes back about 20 % cheaper**" (322 claimed lines: $2,443 back on $11,643, 21 %) |
| "5–10 % back on claims" (Maxim's estimate for the new paragraph) | On Costco receipts that got a drop: **3.2 %** of the whole receipt (median 2.8 %); **4.8 %** on receipts under $150. Per dropped item: **21 %** | "about 3 % of the whole receipt, nearly 5 % on smaller grocery runs, and the item that dropped about 20 % cheaper" |
| "Every annual subscriber got a drop in their first month", "no subscriber has cancelled" | Not re-measured here (Maxim's figures, 12-06) | Kept, Maxim to confirm they are still true |

The $30–40 figure may come from a narrower group (subscribers, or a few heavy shoppers). If Maxim has
that measurement, it can come back with its group named ("our annual subscribers average…").

**Queries** (run with `railway run -s Priceback`, `default_transaction_read_only = on`): told amount per
line = max(claimed_savings, (paid unit price − lowest notified price) × units); summed per receipt and
per shopper-month; receipts with a deleted_at excluded. Scripts kept out of the repo; rerun before quoting.

**Maxim's decision (2026-12-07, after this review):** the first two claims stay as in v3 ("3 in 4", "$30–40 a
month"); the measurements above stay here for the record. The third is kept, opened with "up to".

## Real examples (production, 2026-12-07)

Left out with the admin dashboard's rule (`lib/dashboardExclusions`: family and friends by postal code and by list,
partners' own accounts); **admins kept** (Maxim). 23 accounts left out. Shown without names; an example is quoted
only with the store, the item and the amounts.

**Highest by percentage, one item**

| Store | Item | Paid | Price after | Back | % |
|---|---|---|---|---|---|
| Costco | Ninja Flip | $99.97 | $49.97 | $50.00 claimed | **50 %** |
| Best Buy | Samsung 85" TV | $3,699.99 | $2,848.97 | $851.02 claimed | 23 % |

A whole Costco receipt: **up to 29 %** came back (3.2 % on average over 248 receipts with a drop, 4.8 % under $150).
Per dropped item: 20.3 % on average (481 lines).

**Highest by amount, one item**

| Store | Item | Paid | Price after | Claimed |
|---|---|---|---|---|
| Best Buy | Samsung 85" TV | $3,699.99 | $2,848.97 | **$851.02** |
| Costco | Ninja kitchen system | $199.99 | $149.99 | $50.00 |
| Costco | PS5 digital bundle | $839.99 | $789.99 | $50.00 |
| Costco | Ninja Flip | $99.97 | $49.97 | $50.00 |
| Costco | Picture frame set | $179.99 | $139.99 | $40.00 |
| Costco | Beef tenderloin | $204.60 | $169.60 | $35.00 |

**Best return on what the shopper paid PriceBack** (claimed ÷ paid; store purchases only, promotional plans excluded)

| Shopper | Plan | Paid | Claimed | Return |
|---|---|---|---|---|
| QC | monthly | $4.99 | $58.50 | **11.7×** |
| ON | monthly | $9.98 | $60.50 | 6.1× |
| ON | monthly | $9.98 | $35.50 | 3.6× |
| ON | monthly | $9.98 | $31.00 | 3.1× |
| QC | monthly | $9.98 | $30.00 | 3.0× |

Annual subscribers read lower (0.5–0.9×) only because their year has just started: $49.99 is paid on day one and
the drops come over twelve months. Never quote an annual return before the year ends. The largest totals were
claimed on trial credits alone ($53.00, $50.00, $34.00 with $0 paid); the $851 TV was claimed by an admin account.

## Grocery inflation and the Costco Executive comparison (for v4)

- **Statistics Canada:** food purchased from stores is up **29.0 % in five years** (August 2021 →
  August 2026, the figure to quote) and 33.0 % since September 2020 (six years, September 2026 release); still **+2.0 %** in the
  12 months to October 2026.
- **Costco Executive membership (Canada):** $130 a year, a **2 % reward on pre-tax purchases, capped at
  $1,250 a year**, used as a voucher in the warehouse, not cash (costco.ca/executive-rewards).
- **PriceBack:** no cap on drops; works on top of the Executive reward (they stack). On a Costco receipt
  that gets a drop, about 3 % of the whole receipt comes back, nearly 5 % on smaller grocery runs.

How to say it fairly: the Executive 2 % applies to every purchase; PriceBack's 3 % applies to receipts
where a price dropped. So the email never says "PriceBack gives more than Executive". It says PriceBack
**adds** to it, with no cap. Costco is named only as a fact about its own program, never criticised.

## The fee rule (Maxim, 2026-12-07)

> "the person asking for upfront payment … is a no go … the short answer is no for any one asking for money
> having less than 5K followers, if we have similar cases over 5K we will study the pros and cons"

1. **Under 5k followers and asks for money upfront:** a short, polite no. The offer stays open on results.
2. **5k and over:** studied case by case (below), Maxim decides. Until he does, the reply offers the
   results-based deal and the test code, and promises nothing.
3. The first email never offers a fee.

### Trycia (@tryciacoiffeusestyliste, TikTok 12.3k): pros and cons of a fee

| For a small fee | Against |
|---|---|
| Answered in 12 min: motivated, professional | Teaches UGC as a side income: her model is selling content, not audience |
| Mom of 8, Costco hauls: her audience shops at Costco weekly | 12.3k: Majorie (22.2k) and Mel (13.7k) said yes without a fee |
| A fee buys content we can reuse in our own ads (UGC rights) | Paying one sets the price for every next creator who hears of it |
| | No data yet on how many paid sign-ups a 12k account brings |

**Recommendation: (a) results only**, with the founding-partner rate and the test code, and one opening:
if her first two posts bring at least N paid sign-ups (Maxim sets N), we pay for her next video as UGC we
can reuse in ads. That pays for proven content, not a promise. If she still refuses, decline politely.

### Vithusha & Vinoshan (Instagram, "Couple Content | UGC")

Follower count not on file. Read it from their profile first: under 5k → the short no; 5k+ → same answer as
Trycia. They answered on Nov 19 and nobody replied: the reply opens with an apology for the delay.

## Reply drafts (send after Maxim sets the rate and creates the test codes)

All replies carry: the test code, the partner page, the tutorials page, and the portal invite once the
partner says yes. `{{rate}}` is the founding-partner amount per paid sale Maxim sets for that partner.

### Mel (@melauquebec), FR

> Merci Mel! Voici tout ce qu'il faut pour essayer PriceBack et voir si c'est pour vous :
>
> **Votre code d'essai : {{test_code}}** (PriceBack Illimité annuel, pour vous)
> 1. Téléchargez l'application : https://priceback.ca/app
> 2. Connectez-vous et, à la création du compte, entrez le code dans « Un code d'un ami ou d'un créateur ? »
> 3. Numérisez un reçu Costco récent : on surveille les prix pour vous pendant 30 jours.
>
> Les conditions du partenariat (rémunération, paiements, durée) : https://priceback.ca/partenaires
> Les tutoriels : https://priceback.ca/partenaires/guide
>
> En tant que partenaire fondatrice, vous recevez {{rate}} $ par vente payée apportée par votre lien, payé
> chaque mois par virement Interac dès 25 $. Une question : préférez-vous TikTok seulement, ou aussi
> Instagram? Je vous envoie ensuite votre lien et l'accès à votre portail.

### Majorie (@majorieguilbault), FR

> Bonjour Majorie, merci beaucoup! Comme vous demandez déjà vos ajustements de prix chez Costco, vous allez
> voir tout de suite ce que l'application fait pour vous.
>
> **Votre code d'essai : {{test_code}}** (Illimité annuel). Les 3 étapes : https://priceback.ca/partenaires/guide
>
> Les conditions de partenaire fondatrice :
> - {{rate}} $ par vente payée (forfaits et abonnements) des personnes inscrites avec votre lien
> - sur leurs achats tant que vous êtes partenaire, et sur leurs renouvellements pendant 12 mois
> - payé chaque mois par virement Interac, dès 25 $ dus; tout est suivi en direct dans votre portail
> - aucun minimum de publications, aucune exclusivité; les publications sont identifiées #pub
> - les conditions complètes : https://priceback.ca/partenaires
>
> Dès que vous me dites oui, je vous envoie votre lien et votre accès au portail.

### Trycia (@tryciacoiffeusestyliste), FR (option a, pending Maxim)

> Bonjour Trycia, merci pour votre réponse rapide et votre franchise. Pour l'instant, notre programme est
> basé sur les résultats seulement, sans cachet, et c'est ce que nos partenaires fondateurs ont accepté.
> Pour que ça vaille vraiment votre temps, je vous offre le taux de partenaire fondateur : {{rate}} $ par vente
> payée, sur leurs achats tant que vous êtes partenaire et sur leurs renouvellements pendant 12 mois, payé
> chaque mois.
>
> Et si vos deux premières vidéos amènent {{N}} inscriptions payantes, nous vous payons la suivante comme
> contenu UGC que nous pourrons utiliser dans nos publicités.
>
> Votre code d'essai : **{{test_code}}** (Illimité annuel). Conditions : https://priceback.ca/partenaires
> Pas de fréquence imposée, pas d'exclusivité; le contrat est l'entente partenaire que vous acceptez dans le
> portail. Si ce n'est pas pour vous, aucun souci, et merci encore!

### Vithusha & Vinoshan, EN (Instagram DM)

Under 5k:

> Hi Vithusha & Vinoshan, sorry for the slow reply. Our partner program is results-only: no fixed fee,
> for any creator. If you'd like to try it that way, here's a code to test PriceBack Unlimited yourselves
> ({{test_code}}) and the terms: https://priceback.ca/partners. Either way, thank you!

5k and over: the Trycia answer, in English.

## Open decisions for Maxim

1. The founding-partner amount per paid sale (`{{rate}}`, within $3–5) and N for Trycia's opening.
2. Approve the corrected proof points (or give the measurement behind $30–40 a month).
3. Approve the partner page and the tutorials, so they can go live on priceback.ca before v4 is sent.
4. Create a test code per creator (admin desk → Partners → "PriceBack test access" partner, Unlimited
   months 12, max uses 1). See `19-influencer-partnership-proposal-email.md`, "The test code".
5. Andrée-Ann Chevrier: TikTok DM instead of email?

Sources: [StatCan CPI, September 2026](https://www150.statcan.gc.ca/n1/daily-quotidien/261019/dq261019a-eng.htm),
[StatCan CPI, August 2026](https://www150.statcan.gc.ca/n1/daily-quotidien/260914/dq260914a-eng.htm),
[StatCan table 18-10-0004](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000403),
[Costco Executive rewards](https://www.costco.ca/executive-rewards.html).
