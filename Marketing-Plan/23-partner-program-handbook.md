# 23 · Partner program handbook (influencers, UGC creators, agencies)

The one page to start from. Every rule Maxim set on 2026-12-06/07, where each thing lives, and the procedure from the
first email to the first payment. Details are in the linked docs; when a rule changes, change it here and there.

## The documents

| Doc | What it holds |
|---|---|
| `19-influencer-partnership-proposal-email.md` | The proposal emails (v3.1 in use, **v4** with the test code, the inflation paragraph, real results), the follow-up, the UGC email, the sending rules, the internal context |
| `19a-influencer-outreach-log.md` | Who was contacted, when, the replies, follow-ups due, who was skipped and why |
| `19b-outreach-review-2026-12-07.md` | What worked and what didn't after 16 emails, the claims measured in production, real examples, reply drafts (Mel, Majorie, Trycia, Vithusha & Vinoshan) |
| `20-partner-terms.md` | The Partner Terms (the contract), EN + FR, version 2026-12-08 |
| `21-partner-tutorials.md` | The partner guide source (try the app, the portal, posting), EN + FR |
| `22-partner-commission-model.md` | The rates, the three options, the market comparison, the math on our own results |
| `10-creator-and-agency-partner-program.md`, `18-…-pay-per-result-plan.md` | The earlier program design |
| `Website/Partners_Page_Draft.md` | Source of priceback.ca/partners (published; the site's HTML is now the source) |
| `Technical/Partner_Program.md` | How the program works in the code (codes, deals, earnings, payouts, migration 0086) |
| `Technical/Partner_Click_Tracking.md` | The partner link priceback.ca/p/<CODE>, clicks, Android pre-fill, iOS paste |

Live pages: priceback.ca/partners · /partenaires · /partners/guide · /partenaires/guide. Portal: partners.priceback.ca.
Desk: admin.priceback.ca → Partners.

## The rules (Maxim)

**Money and rates**
- **Results only.** No upfront fee in the first email, ever. A creator **under 5k followers** who asks for money gets a
  short, polite no; **5k and over**: pros and cons, Maxim decides (2026-12-07).
- **Three options, the partner picks** (in the portal until their code's first sign-up; negotiable):
  6 % founding / 4 % standard of every purchase in each shopper's first year only · 10 % of the first purchase ·
  a fixed amount per purchase type. Values in the database (`app_config PARTNER_DEAL_OPTIONS`).
- **Store fees are always counted at 30 %** (worst case), never the 15 % small-business rate.
- **Founding partners**: Unlimited 12 months (renewed while active) and the higher rates. **Standard**: 1 month of
  Unlimited and the lower rates.
- **Never a reference in a sent proposal**: no program, company or benchmark named. Say only "our rates are in the upper
  range of the market" / "nos taux sont dans le haut de la fourchette du marché".

**UGC creators**
- **Never skipped.** They get the UGC email: we ask their average views per reel (last 10 posts, a screenshot), the
  share of their audience in Canada and Quebec, and their rates (video, stories, ad usage rights). Maxim decides
  go / no go on cost per 1,000 views against what our own posts bring.
- **Never Unlimited Annual**: their test code carries **450 credits, $30 in price drops**.

**What we say in public** (emails, pages, posts, the guide)
- Credits are said in price-drop dollars: "15 bonus credits (worth $1 in price drops)". **Never what credits buy in
  scans** (the scan credit may be removed).
- Claims kept as in v3 (Maxim): "3 in 4 people who scan get a price drop", "close to $30–40 a month on small grocery
  receipts". Added, measured: up to 50 % on one item, up to 29 % of a Costco receipt, the $851 TV, 11.7× on a monthly plan.
  Rerun the queries (19b) before quoting a figure again; real examples are shown without names.
- Inflation: food from stores +29 % in five years (Statistics Canada, Aug 2021 → Aug 2026). Costco Executive: we **add**
  to its 2 % (capped at $1,250), never "beat" it. A competitor is never named or criticised.
- Every partner post is labelled #ad / #pub / #commandité. Never "free", never a promised saving.

**Codes**
- A new partner gets two codes at once (admin desk → Partners → New partner): the **earning code** (readable, from the
  handle, 15 bonus credits for followers) and the **test code** (`<NAME>TEST`, one use, 60 days; it links the partner's
  own account).
- A partner can **make their own code** in the portal: 4–16 letters and digits, one dash at most, at least 3 letters of
  their name, no space / accent / sign, no store name, "PriceBack" or promise word; at most 3 active codes.
- Followers must **type the code when they create their account** (Android fills it in from the partner link with the
  next app build; iPhone has "Paste my code"). Advise (optional) the link and code in the bio, posts, reels, stories.

**Targeting and sending**
- Quebec first (French), then Ontario; 3k followers minimum (under 3k skipped); every reply so far came from 12k–22k.
- One email per creator, to the business address they published; a real personal line; one follow-up after 4 days;
  "stop" honoured at once; log everything in `creator_outreach` and 19a. Check the address against the name (bounce of
  12-07).

## The procedure, first email to first payment

1. **Find** the creator (TikTok / Instagram / Meta Creator Hub), check followers, audience, published business email.
   UGC seller? → UGC email path.
2. **Create the partner** on the desk (type, tier, starting option). Note the two codes it shows.
3. **Send v4** (FR or EN) with the test code; log it (`creator_outreach`, 19a).
4. **Reply** with the drafts in 19b; partner says yes → **Send portal invite** (desk). They accept the terms, pick how
   they earn, add Interac details, copy their link (`priceback.ca/p/<CODE>`) or make their own code.
5. **They post**; the portal shows clicks, sign-ups, sales, earnings live.
6. **Pay monthly** by Interac from $25 payable; record each payout on the desk.

## Open items

- Phase 2 of the partner link (Android pre-fill, "Paste my code", the partner card in the app) ships in the next app build.
- Partners must accept terms version 2026-12-08 at their next portal sign-in.
- Vithusha & Vinoshan: follower count not on file (decides the fee answer).
