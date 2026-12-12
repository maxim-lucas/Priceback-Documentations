# 19 · Influencer affiliate proposal (email), Canada

Status (2026-12-07): **v4 drafted for Maxim's review; v3.1 stays the version in use until he approves v4.**
v4 (below the internal context) follows the review of the first 16 emails, `19b-outreach-review-2026-12-07.md`: a
personal test code in the email, links to the public partner page and the tutorials, the grocery-inflation and
Costco Executive paragraph, and the proof points corrected to what production shows. v3.1 (2026-12-06: "3 in 4"
without "nearly", the $30–40 a month proof, made in Canada, "active partner"; the first 7 went out as v3). Sent from **marketing@priceback.ca** (a Zoho alias of the
support mailbox, created 2026-12-06), one personalized email per creator, to a business email the creator published
themselves (Instagram bio / contact button, TikTok bio, Facebook page "About", YouTube "About", or their own website).
Send log: `19a-influencer-outreach-log.md`.

Builds on `10-creator-and-agency-partner-program.md` (deal shapes, compliance) and
`18-creators-and-partners-pay-per-result-plan.md` (pay per result). Tracking: `partners.priceback.ca`, link
`priceback.ca/app?s=<slug>`.

## Internal context (never in the email)

Decided by Maxim, 2026-12-06:

- **Commission:** about **$3 to $5 maximum per sale**, by the creator's follower level. Never stated in the email:
  "set together based on your profile and your potential".
- **Duration:** the partner earns on new sign-ups for as long as they are a partner, and on **renewals for the first
  year**. The email says only "month after month, for as long as you're a partner"; it never says "renewals" (that would
  read as renewals forever).
- **Potential:** a 100k+ creator should be able to reach **$1,000–2,000+ a month**. Not in the email; it is why the
  email can say the link "pays far more than a one-off reel over time".
- **Founding-partner terms:** the first creators get better terms (Maxim to set: e.g. a slightly higher commission or a
  longer comp plan). The email promises the label, not a figure.
- **Funnel numbers (for the speech, not quoted):** sign-up → paying about 3–4 %; **70–75 % of shoppers who scan get a
  price drop** (quoted as "nearly 3 in 4"); about 15 % of drop recipients pay for credits or subscribe.
- **Proof points quoted (true on 2026-12-06, Maxim):** no subscriber has ever cancelled; **every annual subscriber got at
  least one price drop in their first month**; on small grocery receipts alone, shoppers average close to **$30–40 in
  price drops a month**; "3 in 4" scanners get a drop (no "nearly", Maxim 2026-12-06); fast-growing in Canada. Stop
  quoting one the day it stops being true.
- **The partner's own Unlimited Annual is kept while they are an active partner.** The email says only "for as long as
  you're an active partner"; the rule (Maxim to set, e.g. no sign-up through the link in 90 days → the plan is not
  renewed) goes in the partner terms sent with the link, never as a warning in the first email.
- **The Price-Drop Guarantee** (`src/services/guaranteeService.js`): Unlimited Annual; no price drop found in the first
  year (at least 15 receipts scanned, plan kept) → PriceBack adds another year of Unlimited. Maxim: one of the strongest
  conversion points for paid users. Never call the added year "free".
- **Competitor (US):** never named and never criticized in writing. The email says "the only app built for Canadian
  shoppers that…"; the comparison is for a call. **Made in Canada is the answer to it** (Maxim, 2026-12-06): the email
  leans on "made right here in Canada" and "clear pricing, no surprises", and never says the competitor's "free" is
  false. Calling a named or recognisable rival misleading in writing risks a defamation or Competition Act complaint;
  the contrast is ours to show, not theirs to be accused of.
- **Stores:** Costco and Best Buy live; **Home Depot and RONA+ next** (OK to name); a clothing store later (never name it).

Added 2026-12-07 (Maxim; measurements in `19b-outreach-review-2026-12-07.md`):

- **Money upfront:** a creator under **5k followers** who asks for a fee gets a short, polite no (the results deal
  stays open). **5k and over:** pros and cons studied case by case, Maxim decides. The first email never offers a fee.
  Every creator who said yes so far, with bigger audiences, accepted results-only.
- **Proof points (Maxim, 2026-12-07):** "3 in 4 who scan get a drop" and "$30–40 a month on small grocery receipts"
  **stay as in v3** (Maxim's call; 19b keeps the measurement taken that day). Added, measured 2026-12-07 with the
  dashboard's left-out rule (family and friends, partners; admins kept): an item **up to 50 %** cheaper (Ninja Flip,
  Costco, $99.97 → $49.97, $50 claimed), a Costco receipt **up to 29 %** (3.2 % on average, 4.8 % under $150), the
  largest claim **$851.02** (Samsung 85" TV, Best Buy, $3,699.99 → $2,848.97), the best return **$58.50 claimed on a
  $4.99 monthly plan** (11.7×). Examples in `19b-outreach-review-2026-12-07.md`. Rerun before quoting again.
- **15 bonus credits on every earning code (Maxim, 2026-12-07):** the shopper who enters a partner's code gets 15
  credits on sign-up (`partner_codes.referee_credits` 15, trigger sign-up), on top of the 75 trial credits. It is why a follower
  types the code. **Never say in public what credits buy in scans** (Maxim, 2026-12-07: scan credits on receipts may be
  removed): emails, posts, the site and the guide say credits in price-drop dollars, "15 bonus credits (worth $1 in price drops)",
  never "15 scans" (15 credits per $1 of drop, `CLAIM_CREDITS_PER_DOLLAR`). Partners are advised (optional) to put their
  link and code in their bio, posts, reels and stories.
- **Grocery inflation (Statistics Canada):** food from stores **+29.0 % in five years** (August 2021 → August 2026,
  the one quoted), +33.0 % since September 2020 (six years), still +2.0 % a year (October 2026).
- **Costco Executive (Canada):** $130 a year, 2 % on pre-tax purchases, **capped at $1,250 a year**, a voucher, not
  cash. PriceBack **adds** to it with no cap; never "PriceBack beats Executive" (the 2 % is on every purchase, our 3 %
  on receipts that got a drop).
- **The test code:** every email carries a personal code, so the creator can try Unlimited before answering (every
  reply so far asked to test first). See "The test code" below.
- **Partner page and tutorials:** `priceback.ca/partners` (`/partenaires` in French) carries the terms everyone
  asked for (rate range, payment, duration, contract); `priceback.ca/partners/guide` the tutorials. Drafts:
  `Website/Partners_Page_Draft.md`, `21-partner-tutorials.md`. v4 is not sent before both are live.
- **The rate (Maxim, 2026-12-07):** not a fixed $3–5 per sale (a $4.99 month or a $3 pack can't carry it): a share
  of each sale, based on the annual plan, founding partners at the maximum, the others lower with one month of
  Unlimited instead of a year. **Final (Maxim, 2026-12-07): founding partners 6 %, standard partners 4 %, of every
  purchase their followers make in each follower's first year, for as long as the partnership lasts** (Maxim, 2026-12-08: first year of the user only; was "renewals included, no end"); store fees always counted
  at 30 %; open to negotiation when a partner refuses or asks. Market comparison and the math on our own results:
  `22-partner-commission-model.md`.
- **Never a reference in a sent proposal (Maxim, 2026-12-07):** no program, company or benchmark named in an email,
  a reply or a public page; say only **"our rates are in the upper range of the market"** ("nos taux sont dans le haut
  de la fourchette du marché"). The comparisons stay in `22-partner-commission-model.md`.
- **A partner can make their own code (Maxim, 2026-12-07)** in the portal, in one format so the brand stays ours:
  4–16 letters and digits, one dash at most (not first or last), at least 3 letters of their name or handle, no space,
  accent or other sign, no store name, "PriceBack" or promise word ("FREE", "GRATUIT"), never a friend code's shape,
  at most 3 active codes, same deal as their main code. One definition: `backend/partnerCode.validateCustomPartnerCode`.
  A code with a dash is matched without it (every build strips the dash when typed).
- **UGC creators are never skipped (Maxim, 2026-12-07):** they get the UGC proposal below (we ask their rates and their
  average reach), and Maxim decides go or no go on their answer. **They never get Unlimited Annual: credits to
  demonstrate the app** (their test code carries `{{demo_credits}}`: **450 credits, $30 in price drops**, Maxim 2026-12-07).
- **Three options, the partner picks (Maxim, 2026-12-07):** 6 % (founding) / 4 % of every purchase, or **10 % of the
  first purchase**, or **a fixed amount per purchase** by type; configured in the database (`PARTNER_DEAL_OPTIONS`),
  picked in the portal until the code's first sign-up, negotiable.

## The test code (v4)

**Rule (Maxim, 2026-12-09): no code in the first email.** The first email offers the free year and says "reply 'yes'
and I'll send your personal code and your link". The partner record (and with it both codes) is created **only after
the creator answers yes**, then sent with reply template A (19d).
**Why:** creating a partner for every creator we write to would fill the desk with partners who never answered or
never accept, and hand out a year of Unlimited to people who may never post. We only know they accept when they reply.
In the drafts below, steps 1–3 and `{{test_code}}` move to the reply; the first email keeps the offer only.
(Exception left as is: Mandy Curran, partner #8, was created 2026-12-09 before this rule; her email carries no code.)

A partner code is a "friend or creator code" typed once, **while the account is created** (onboarding: "Got a code
from a friend or a creator?"). The server refuses it after setup (`account_setup_complete`), and the app link
(`priceback.ca/app`) does not carry a code into the app, so the email gives the code and the three steps.

- **Automatic (Priceback #888, migration 0086, Maxim 2026-12-07):** creating the partner on the admin desk makes both
  codes at once. The **test code** (`<NAME>TEST`, e.g. `MELAUQUEBECTEST`): one use, expires after 60 days, earns
  nothing, and **links the partner's own account** when they redeem it (the app then shows their earning code and link
  on the Invite screen). Influencers and agencies: Unlimited, **12 months founding, 1 month standard**. **UGC creators:
  450 demo credits ($30 in price drops), never Unlimited** (Maxim, 2026-12-07). The **earning code** (from the Instagram handle or the
  name, e.g. `MELAUQUEBEC`) carries 15 bonus credits for followers and the option picked (default: share). Values:
  `app_config PARTNER_DEAL_OPTIONS` (`backend/lib/partnerDealOptions.js`). So a partner record is created **before**
  the email, and the email carries the test code; their link is `priceback.ca/p/<EARNING CODE>`.
- A creator never earns on their own sign-up (terms §10): the test code's redemption never counts in a statement.
- **Already a PriceBack user?** The code can't be entered after setup: the email says "reply and I'll add it to your
  account", and the admin grants it by hand.
- Log the code sent in `creator_outreach.offer`.

## Targeting

1. **Now: creators with 3k–10k followers, Quebec first (French), then Ontario (English)**, then the rest of Canada.
   Under 3k is too small to bring enough sign-ups (Maxim, 2026-12-06): skipped.
   Deals / Costco / aubaines / budget / family / home content, Canadian audience, real comments. Quebec is PriceBack's
   biggest audience today, then Ontario.
2. **Next: 10k–100k**, once the small-account wave shows replies.
3. **Later: 300k+** (profiles like Coupon Cutie), possibly a call first.

## Score

v1 (brochure) 6/10 → v2 8.5/10 → **v3 9/10**: "Paid partnership" subject (the words creators scan for), the guarantee
and the first-month proof make the creator's audience an easy sell. Estimate, not a measurement: reply rate 10–20 %
with a real personal line; 3–8 % of creators contacted become partners. Small accounts usually reply more.

---

## v4 · Email 1, English (draft, 2026-12-07)

**Subject:** Paid partnership: PriceBack × {{handle}}

Hi {{first_name}},

{{personal_line}}. That's exactly why I'm writing.

Grocery prices in Canada are up nearly 30 % in five years (+29 % since 2021, Statistics Canada). Your followers feel it
every week, and when a price drops after they buy, most of them never get the difference back.

I'm Maxim, founder of **PriceBack**, a fast-growing app made right here in Canada 🇨🇦 that gets it back for them. They
scan their receipt, we watch the prices, and we tell them when one drops so they can claim it. **3 in 4 people who
scan their receipts get a price drop.** Every annual subscriber so far got at least one in their first month, and on
small grocery receipts alone they average close to $30–40 in price drops a month. There is no cap: an item can come
back **up to 50 % cheaper** (a $99.97 Ninja at Costco: $50 back), a whole Costco receipt **up to 29 %**, and one
shopper got **$851 back on a TV** at Best Buy. One shopper on the $4.99 monthly plan has claimed $58.50 so far, nearly
12 times what they paid. It even adds to Costco's Executive reward (2 %, capped at $1,250 a year).

**Try it first, it's on us.** Your personal code **{{test_code}}** gives you PriceBack Unlimited for a year:

1. Download the app: https://priceback.ca/app
2. Sign in, and when you create your account, enter the code under "Got a code from a friend or a creator?"
3. Scan a recent Costco receipt. We watch its prices for 30 days.

The 3-minute guide: https://priceback.ca/partners/guide (Already using PriceBack? Reply and I'll add it to your
account.)

**The partnership:** like an affiliate link, but for an app that puts money back in your audience's pocket. You share
your link and your code, and earn **6 % of every purchase** each of your followers makes in their first year with PriceBack, for as long as
you're a partner. Your followers get **15 bonus credits** (worth $1 in price drops) when they enter your code at sign-up, so
they have a reason to use it. No cap, no minimum, no exclusivity. Our rates are in the upper range of the market. Paid monthly by Interac, tracked live
in your partner portal. The first creators get
**founding-partner terms**. Everything is here: https://priceback.ca/partners

**Easy to recommend:** the annual plan comes with our **Price-Drop Guarantee**: no price drop in their first year,
and we add another year of Unlimited. Costco and Best Buy today, Home Depot and RONA+ next.

**Try it this week, and reply "yes" when you'd like your link.**

Maxim Lucas, Founder
marketing@priceback.ca

📱 https://priceback.ca/app · 🌐 Live prices: https://app.priceback.ca · Partners: https://priceback.ca/partners

<small>Partnership posts are labelled #ad. Guarantee conditions in the app. Inflation: Statistics Canada, Consumer
Price Index, food purchased from stores, August 2021 to August 2026. Costco Executive terms: costco.ca. PriceBack figures: our
shoppers' Costco receipts, December 2026. PriceBack is independent and not affiliated with Costco, Best Buy, The Home
Depot or RONA. PriceBack, 128 Crevasse Road, Orléans, ON K1W 0P9. Your business email is published on your
{{platform}} profile. Not interested? Reply "stop" and I won't email you again.</small>

## v4 · Courriel 1, français (brouillon, 2026-12-07)

**Objet :** Partenariat rémunéré : PriceBack × {{handle}}

Bonjour {{first_name}},

{{personal_line}}. C'est exactement pour ça que je vous écris.

Au Canada, l'épicerie coûte près de 30 % de plus qu'il y a cinq ans (+29 % depuis 2021, Statistique Canada). Vos abonnés
le sentent chaque semaine, et quand un prix baisse après leur achat, la plupart ne récupèrent jamais la différence.

Je suis Maxim, fondateur de **PriceBack**, une application faite ici, au Canada 🇨🇦, en pleine croissance, qui la
récupère pour eux. Ils numérisent leur reçu, nous surveillons les prix et nous les avisons quand un prix baisse pour
qu'ils puissent le réclamer. **3 personnes sur 4 qui numérisent leurs reçus obtiennent une baisse de prix.** Chaque
abonné annuel en a obtenu au moins une dès son premier mois, et rien qu'avec de petits reçus d'épicerie, la moyenne
frôle 30 à 40 $ de baisses de prix par mois. Sans plafond : un article peut revenir **jusqu'à 50 % moins cher** (un
Ninja à 99,97 $ chez Costco : 50 $ remis), un reçu Costco entier **jusqu'à 29 %**, et une personne a récupéré
**851 $ sur un téléviseur** chez Best Buy. Une personne au forfait mensuel de 4,99 $ a déjà réclamé 58,50 $, près de 12
fois ce qu'elle a payé. Ça s'ajoute même à la récompense Costco Exécutif (2 %, plafonnée à 1 250 $ par année).

**Essayez-la d'abord, c'est offert.** Votre code personnel **{{test_code}}** vous donne PriceBack Illimité pour un an :

1. Téléchargez l'application : https://priceback.ca/app
2. Connectez-vous et, à la création de votre compte, entrez le code dans « Un code d'un ami ou d'un créateur ? »
3. Numérisez un reçu Costco récent. Nous surveillons ses prix pendant 30 jours.

Le guide en 3 minutes : https://priceback.ca/partenaires/guide (Vous utilisez déjà PriceBack? Répondez-moi et je
l'ajoute à votre compte.)

**Le partenariat :** comme un lien d'affiliation, mais pour une application qui remet de l'argent dans les poches de
votre communauté. Vous partagez votre lien et votre code, et vous recevez **6 % de chaque achat** que chacun de vos abonnés fait pendant sa première année avec PriceBack,
tant que vous êtes partenaire. Vos abonnés reçoivent **15 crédits en prime** (l'équivalent de
1 $ en baisses de prix) en entrant votre code à l'inscription : ils ont une raison de l'utiliser. Sans plafond, sans minimum, sans exclusivité. Nos taux sont dans le haut de la
fourchette du marché. Payé chaque mois par virement Interac, suivi en direct dans votre portail partenaire. Les premiers créateurs obtiennent des **conditions de
partenaire fondateur**. Tous les détails : https://priceback.ca/partenaires

**Facile à recommander :** le forfait annuel inclut notre **Garantie baisse de prix** : aucune baisse de prix pendant
leur première année, et nous ajoutons une autre année d'Illimité. Costco et Best Buy aujourd'hui, Home Depot et RONA+
bientôt.

**Essayez-la cette semaine, et répondez « oui » quand vous voulez votre lien.**

Maxim Lucas, fondateur
marketing@priceback.ca

📱 https://priceback.ca/app · 🌐 Prix en direct : https://app.priceback.ca · Partenaires : https://priceback.ca/partenaires

<small>Les publications de partenariat sont identifiées #pub / #commandité. Conditions de la garantie dans
l'application. Inflation : Statistique Canada, Indice des prix à la consommation, aliments achetés en magasin,
août 2021 à août 2026. Conditions Costco Exécutif : costco.ca. Chiffres PriceBack : reçus Costco de nos utilisateurs, décembre
2026. PriceBack est indépendante et n'est pas affiliée à Costco, Best Buy, Home Depot ou RONA. PriceBack, 128 Crevasse
Road, Orléans (Ontario) K1W 0P9. Votre adresse professionnelle est publiée sur votre profil {{platform}}. Pas
intéressé ? Répondez « stop » et je ne vous écrirai plus.</small>

## v4 · Instagram DM (no published email only; Instagram caps message requests at ~600 characters)

Sent as a "prioritized" partnership message from @priceback.ca (first used 2026-12-09, Maxim approved).

EN: Hi {{first_name}}! Maxim, founder of PriceBack (made in Canada). {{personal_line, one clause}}: shoppers scan their
Costco receipt, we tell them when a price drops so they can claim the adjustment. 3 in 4 who scan get a price drop.
⏎⏎ Paid partnership, founding terms: 6 % of every purchase your followers make in their first year, for as long as
you're a partner. No cap, no exclusivity, paid monthly by Interac. Plus a free year of Unlimited to try it first:
priceback.ca/partners ⏎⏎ Reply "yes" and I'll send your code and link. Posts are labelled #ad. Not interested? Tell me
and I won't write again.

FR : Bonjour! Ici Maxim, fondateur de PriceBack (app faite au Canada). {{ligne personnelle}} : on numérise son reçu
Costco, et on est avisé quand un prix baisse pour réclamer la différence. 3 personnes sur 4 qui numérisent obtiennent
une baisse de prix. ⏎⏎ Partenariat rémunéré, conditions fondateur : 6 % de chaque achat de vos abonnés pendant leur
première année, tant que vous êtes partenaire. Sans plafond, sans exclusivité, payé chaque mois par Interac. Et une
année d'Illimité offerte pour l'essayer d'abord : priceback.ca/partenaires ⏎⏎ Répondez « oui » et je vous envoie
votre code et votre lien. Publications identifiées #pub. Pas intéressé(e)? Dites-le-moi et je ne vous écrirai plus.

Before a DM to someone already messaged in Nov 2026: unsend the old DM first (Maxim, 2026-12-09).

## v4 · Follow-up / relance (4 days, same thread, only without a reply)

EN: Hi {{first_name}}, quick follow-up. Your code **{{test_code}}** is still waiting for you: one receipt is enough to
see a price drop come in. Costco prices drop after people buy all the time, and most of your followers never claim
the difference. Everything about the partnership: https://priceback.ca/partners. Want your link? — Maxim

FR : Bonjour {{first_name}}, un petit suivi. Votre code **{{test_code}}** vous attend toujours : un seul reçu suffit
pour voir arriver une baisse de prix. Chez Costco, les prix baissent souvent après l'achat, et la plupart de vos
abonnés ne réclament jamais la différence. Tout sur le partenariat : https://priceback.ca/partenaires. Voulez-vous
votre lien? — Maxim

(Both end with the address and "stop" line of v3.1's Email 2.)

## v4 · UGC creators (a different proposal: their rates and reach first)

UGC creators have their own pages, kept off the partner page (Maxim, 2026-12-08): `priceback.ca/ugc` (EN) and
`priceback.ca/createurs-ugc` (FR), `noindex`, not linked from the partner page.

For a creator whose bio sells UGC or content by the piece, or who answers that they don't work on commission alone.
Never skipped (Maxim, 2026-12-07): we ask their rates and their average reach, then Maxim decides go or no go. The
email promises nothing and names no budget. Their reply goes in `creator_outreach` (kind `reply`, the rates and reach
in `reply_summary`), and the decision in 19a.

What we ask, so Maxim can compare: average views per reel/video over the last 10 posts (a screenshot of their
insights), the share of their audience in Canada and in Quebec, their rate card (one video, one story set, usage
rights for our ads and for how long), and whether they also take the 6 % partnership on top.

**Subject:** PriceBack × {{handle}}: your rates for a video?

Hi {{first_name}},

{{personal_line}}. I'm Maxim, founder of PriceBack, an app made in Canada 🇨🇦 that gets shoppers their money back when a
price drops after they buy (Costco and Best Buy today). 3 in 4 people who scan their receipts get a price drop.

I'd like to see if a video makes sense for us. Could you send me:

1. your average views per reel over your last 10 posts (a screenshot of your insights is perfect),
2. how much of your audience is in Canada, and in Quebec,
3. your rates: one video, a set of stories, and the right for us to use the video in our ads (and for how long).

Your personal code **{{test_code}}** gives you {{demo_credits}} credits on PriceBack, so you can try it before anything
else (https://priceback.ca/partners/guide). We also run an affiliate partnership (you choose how you earn, for example
6 % of every purchase your followers make in their first year, for as long as you're a partner), which can come on top. Everything for UGC creators:
https://priceback.ca/ugc

Maxim Lucas, Founder · marketing@priceback.ca

(footer as Email 1)

**Objet :** PriceBack × {{handle}} : vos tarifs pour une vidéo?

Bonjour {{first_name}},

{{personal_line}}. Je suis Maxim, fondateur de PriceBack, une application faite au Canada 🇨🇦 qui fait récupérer leur
argent aux gens quand un prix baisse après l'achat (Costco et Best Buy aujourd'hui). 3 personnes sur 4 qui numérisent
leurs reçus obtiennent une baisse de prix.

J'aimerais voir si une vidéo a du sens pour nous. Pourriez-vous m'envoyer :

1. votre moyenne de vues par reel sur vos 10 dernières publications (une capture de vos statistiques est parfaite),
2. la part de votre communauté au Canada, et au Québec,
3. vos tarifs : une vidéo, une série de stories, et le droit d'utiliser la vidéo dans nos publicités (et pour combien
   de temps).

Votre code personnel **{{test_code}}** vous donne {{demo_credits}} crédits sur PriceBack, pour l'essayer avant tout
(https://priceback.ca/partenaires/guide). Nous offrons aussi un partenariat d'affiliation (vous choisissez comment vous
gagnez, par exemple 6 % de chaque achat de vos abonnés pendant leur première année, tant que vous êtes partenaire), qui peut s'ajouter. Tout pour les créateurs UGC :
https://priceback.ca/createurs-ugc

Maxim Lucas, fondateur · marketing@priceback.ca

(pied de page comme le Courriel 1)

**How Maxim decides (go / no go):** cost per 1,000 average views (rate ÷ average views × 1,000) against what our own
posts bring (`22-partner-commission-model.md`, "Our latest results"), the Canadian / Quebec share, and the ad-usage
rights (a video we can run as an ad is worth more than one post).

## v4 checklist before the first send

- [ ] Maxim approves v4 (6 % founding in the email; a standard partner's email says 4 % and 1 month of Unlimited)
- [ ] The creator's earning code carries 15 referee credits (trigger: sign-up)
- [ ] Partner page and guide live on priceback.ca (EN + FR), links above answer 200
- [ ] NO partner record and NO test code before the creator says yes (Maxim, 2026-12-09: see "The test code")
- [ ] Bio address checked against the creator's name and handle (the 12-07 bounce)
- [ ] Bio sells UGC by the piece? Then send the UGC proposal below instead, never skip
- [ ] Followers 3k+ (8k+ preferred: every reply so far came from 12k–22k)

---

## Email 1, English (v3.1, in use until v4 is approved)

**Subject:** Paid partnership: PriceBack × {{handle}}

Hi {{first_name}},

{{personal_line}}. That's exactly why I'm writing.

I'm Maxim, founder of **PriceBack**, a fast-growing app made right here in Canada 🇨🇦, and the only one built for Canadian shoppers that gets
their money back when prices drop after they buy. **3 in 4 people who scan their receipts get a price drop.** Every
annual subscriber so far got at least one in their first month, and on small grocery receipts alone they average close
to $30–40 in price drops a month. Not one subscriber has cancelled. Your followers would use it, and you'd earn from it.

**The idea:** think of it like an affiliate link (Amazon-style), but for an app that actually puts money back in your
audience's pocket. You share your link, and you earn on every sale it brings, month after month, for as long as you're
a partner. No one-off fee, no cap.

**What your followers get**

1. **Receipt scanner:** money back when a price drops after they buy (mobile app)
2. **Deals:** every current saving at their own warehouse
3. **Warehouse prices:** the official price before they buy
4. **Live stock nearby:** which warehouses around them have it
5. Price history, a savings tracker, alerts, in English and French

**Easy to recommend:** the annual plan comes with our **Price-Drop Guarantee**. No price drop in their first year, and
we add another year of Unlimited. Your followers have nothing to lose.

**Made in Canada 🇨🇦:** built here, for Canadian stores and Canadian prices, with clear pricing and no surprises.
Canadians love backing a homegrown app, and your followers will too.

**Stores:** Costco and Best Buy today. **Home Depot and RONA+ are coming next**, with more on the way.

**What you get**

- PriceBack Unlimited Annual on your own account, for as long as you're an active partner
- Earnings on every sale, tracked live in your partner portal, paid monthly
- **Founding-partner terms**, for the first creators who join

We're building the next Flipp for Canada: the app for everything that happens after the purchase. We'd love a small
group of trusted Canadian creators to grow it with us. As long as you post, you earn, and it pays far more than a
one-off reel over time.

**Can I send you your link and the details?**

Maxim Lucas, Founder
marketing@priceback.ca

📱 iPhone: https://apps.apple.com/ca/app/priceback/id6795860374 ·
Android: https://play.google.com/store/apps/details?id=com.priceback ·
🌐 Live prices: https://app.priceback.ca · https://priceback.ca ·
Partner portal: https://partners.priceback.ca

<small>Partnership posts are labelled #ad. Guarantee conditions in the app. PriceBack is independent and not affiliated
with Costco, Best Buy, The Home Depot or RONA. PriceBack, 128 Crevasse Road, Orléans, ON K1W 0P9. Your business email
is published on your {{platform}} profile. Not interested? Reply "stop" and I won't email you again.</small>

## Email 2, English: follow-up (4 days later, same thread, only if no reply)

**Subject:** Re: Paid partnership: PriceBack × {{handle}}

Hi {{first_name}}, quick follow-up. Costco prices drop after people buy all the time, and most of your followers never
claim the difference. PriceBack does it for them, and your link earns on every sale, for as long as you're a partner.
PriceBack is growing fast in Canada, and not one subscriber has cancelled so far.

We're keeping founding-partner spots for a small group of Canadian creators. Want me to send yours?

Maxim

<small>PriceBack, 128 Crevasse Road, Orléans, ON K1W 0P9. Not interested? Reply "stop" and I won't email you
again.</small>

---

## Courriel 1, français (Québec) (v3.1, en usage jusqu'à l'approbation de la v4)

**Objet :** Partenariat rémunéré : PriceBack × {{handle}}

Bonjour {{first_name}},

{{personal_line}}. C'est exactement pour ça que je vous écris.

Je suis Maxim, fondateur de **PriceBack**, une application faite ici, au Canada 🇨🇦, en pleine croissance, et la seule conçue pour les
consommateurs d'ici qui leur fait récupérer leur argent quand un prix baisse après l'achat. **3 personnes sur 4 qui
numérisent leurs reçus obtiennent une baisse de prix.** Chaque abonné annuel en a obtenu au moins une dès son premier
mois, et rien qu'avec de petits reçus d'épicerie, la moyenne frôle 30 à 40 $ de baisses de prix par mois. Aucun
abonné n'a annulé. Vos abonnés l'utiliseraient, et vous en tireriez un revenu.

**L'idée :** pensez à un lien d'affiliation (comme Amazon), mais pour une application qui remet vraiment de l'argent
dans les poches de votre communauté. Vous partagez votre lien, et vous touchez un revenu sur chaque vente qu'il
apporte, mois après mois, tant que vous êtes partenaire. Pas de cachet unique, pas de plafond.

**Ce que vos abonnés obtiennent**

1. **Numérisation des reçus :** de l'argent remis quand un prix baisse après l'achat (application mobile)
2. **Aubaines :** tous les rabais en cours dans leur propre entrepôt
3. **Prix en entrepôt :** le prix officiel avant d'acheter
4. **Stock à proximité :** quels entrepôts autour d'eux ont l'article
5. Historique des prix, suivi des économies, alertes, en français et en anglais

**Facile à recommander :** le forfait annuel inclut notre **Garantie baisse de prix**. Aucune baisse de prix pendant
leur première année ? Nous ajoutons une autre année d'Illimité. Vos abonnés n'ont rien à perdre.

**Fait au Canada 🇨🇦 :** conçue ici, pour les magasins et les prix canadiens, avec des prix clairs et sans surprise.
Les Canadiens aiment encourager une application d'ici, et vos abonnés aussi.

**Magasins :** Costco et Best Buy aujourd'hui. **Home Depot et RONA+ arrivent bientôt**, et d'autres suivront.

**Ce que vous obtenez**

- PriceBack Illimité annuel sur votre propre compte, tant que vous êtes un partenaire actif
- Un revenu sur chaque vente, suivi en direct dans votre portail partenaire, payé chaque mois
- **Des conditions de partenaire fondateur**, pour les premiers créateurs qui se joignent à nous

Nous bâtissons le prochain Flipp du Canada : l'application de tout ce qui se passe après l'achat. Nous aimerions
qu'un petit groupe de créateurs canadiens de confiance la fasse grandir avec nous. Tant que vous publiez, vous gagnez,
et avec le temps, ça rapporte bien plus qu'un reel payé une seule fois.

**Est-ce que je peux vous envoyer votre lien et les détails ?**

Maxim Lucas, fondateur
marketing@priceback.ca

📱 iPhone : https://apps.apple.com/ca/app/priceback/id6795860374 ·
Android : https://play.google.com/store/apps/details?id=com.priceback ·
🌐 Prix en direct : https://app.priceback.ca · https://priceback.ca ·
Portail partenaire : https://partners.priceback.ca

<small>Les publications de partenariat sont identifiées #pub / #commandité. Conditions de la garantie dans
l'application. PriceBack est indépendante et n'est pas affiliée à Costco, Best Buy, Home Depot ou RONA. PriceBack, 128
Crevasse Road, Orléans (Ontario) K1W 0P9. Votre adresse professionnelle est publiée sur votre profil {{platform}}. Pas
intéressé ? Répondez « stop » et je ne vous écrirai plus.</small>

## Courriel 2, français : relance (4 jours plus tard, même fil, seulement sans réponse)

**Objet :** Re : Partenariat rémunéré : PriceBack × {{handle}}

Bonjour {{first_name}}, un petit suivi. Chez Costco, les prix baissent souvent après l'achat, et la plupart de vos
abonnés ne réclament jamais la différence. PriceBack le fait pour eux, et votre lien vous rapporte sur chaque vente,
tant que vous êtes partenaire. PriceBack grandit vite au Canada, et aucun abonné n'a annulé jusqu'ici.

Nous gardons quelques places de partenaire fondateur pour un petit groupe de créateurs canadiens. Voulez-vous que je
vous envoie la vôtre ?

Maxim

<small>PriceBack, 128 Crevasse Road, Orléans (Ontario) K1W 0P9. Pas intéressé ? Répondez « stop » et je ne vous
écrirai plus.</small>

---

## Sending rules

- One email per creator, personalized: `{{personal_line}}` names one real post or video of theirs. Never a generic
  compliment. No bulk BCC.
- Only an address the creator published as a business/contact email (CASL "conspicuous publication": the message
  relates to their business as a creator). Never a guessed address, never a personal address found elsewhere.
- Quebec creators (French content or a Quebec address) get the French emails; everyone else English.
- Skip creators whose audience is mostly outside Canada.
- Follow-up once, 4 days later, in the same thread, only without a reply. Never a third email.
- Log each send in `19a-influencer-outreach-log.md`, and honour every "stop" at once.
- About 30 a day from marketing@priceback.ca, so the mailbox doesn't land in spam.
- Replies are checked every morning (Toronto time).

## Kickstarter promoters (2026-12-06)

Fourteen inbound pitches (algorithm surges, backer outreach, "grant funding", mentorship, a 4M-follower travel creator)
got one answer, sent from support@priceback.ca: open to a partnership, **paid only on results, never upfront, for any
project**, send a proposal and two or three past campaigns with numbers. `admin@klckstarters.com` writes as
"KICK STARTER" from a look-alike domain (k-l-c-k): it is not Kickstarter; never click its links or pay it.
