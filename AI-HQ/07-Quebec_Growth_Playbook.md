# Quebec growth playbook

Owner: `director-marketing-growth` (Quebec growth lead), with Revenue, Comms & CRM and Security & Privacy.

## 1. Where we stand (prod, 2026-12-12)

- **Quebec is already the core market:** 372 of 505 sign-ups in the last 30 days (**73.7%**).
- Quebec funnel, last 30 days: 372 sign-ups → 78 scanned a receipt → **2 subscribed now**.
- So the Quebec plan has two goals, in this order: **(1) convert and keep the Quebec shoppers we already get**, and
  **(2) grow daily Quebec sign-ups** through channels that cost nothing or are paid per result.

Re-measure weekly with K4 and K5 in [`sql/kpi_pack.sql`](sql/kpi_pack.sql).

## 2. Language rules (non-negotiable)

- **French first for Quebec.** Every Quebec post, ad, email and push is written in Quebec French first (not
  translated from English after the fact). EN is the companion version.
- **Charter of the French Language (as amended by Bill 96).** Commercial advertising aimed at Quebec must be in
  French. Another language may accompany it, but not in a more prominent way. Software and app content offered in
  Quebec must be available in French. `compliance-check` verifies every Quebec item. This is a checklist, not legal
  advice: escalate any doubt.
- Quebec vocabulary: "épicerie", "ajustement de prix", "reçu", "aubaines", "économies". Prices are written `12,99 $`
  (comma, then a space, then $). Use "vous" in support replies. "tu" is allowed in casual social posts if the pack's
  style guide says so.
- Only verified facts from [01-Company_Facts.md](01-Company_Facts.md). Never promise an amount back. A price
  adjustment is the store's policy, not ours.

## 3. Levers, in priority order

| # | Lever | Cost | Owner | Notes |
|---|---|---|---|---|
| Q1 | **Conversion moments for QC shoppers**: the claim celebration with a share card (V1), a value-framed paywall with real numbers (M2), deadline reminders "X $ expire dimanche" (C2) | dev time | Product + Revenue | Biggest lever: the leak is after sign-up |
| Q2 | **Referral worth sharing** (V3): today's 15 credits ≈ $1 are too small to share | 🟡 business rule | Revenue | Recommendation goes to the Decision Inbox |
| Q3 | **Weekly Quebec "baisses de prix Costco" content** from real drop data (the existing `price-drops` pack, FR first) | free | Marketing | Already automated; make QC warehouses and FR the default |
| Q4 | **Quebec creators and community admins, paid per result** (docs 18, 23, 24): Costco-finds, épargne and famille creators; each gets its own `?s=` link | commission only | Marketing (creator manager) | Outreach drafts need approval before sending |
| Q5 | **Quebec communities**: Facebook groups and subreddits (r/Quebec, r/montreal, local Costco groups). Value-first posts, follow each group's rules, never spam | free | Marketing | Keep the list of groups and their rules in `records/Quebec_Channels.md`. Every post is approved before it goes out |
| Q6 | **ASO in French**: the FR store listing targets "Costco", "ajustement de prix", "baisse de prix" (doc 08) | free | Marketing (ASO) | Store listing changes need approval |
| Q7 | **Tutorial series in French** ("Comment obtenir un ajustement de prix chez Costco"), short videos filmed on the real app | free | Marketing | Pattern taken from KeeperPlus's EN/FR "Academy" (see §5) |
| Q8 | Paid micro-tests (Meta Quebec, FR creative) with a cap and a stop rule | 💲 ask | Marketing (paid ads) | Only after Q1 lifts conversion; account `1116794840684638` only |

## 4. Weekly loop (`quebec-growth-campaign`)

1. Pull K4/K5 and last week's post performance (Meta insights through the dashboard; Metricool once connected).
2. Pick 3–5 pieces for the week: 1 real drop roundup, 1 tutorial, 1 community or value post, and optional
   reel/story variants. FR first, EN companion.
3. Draft into the right pack in `social-media-manager`, then run `node scripts/check-copy.js`.
4. Run `compliance-check` (Bill 96, CASL, facts).
5. New posts → Decision Inbox for approval. Packs on the approved schedule publish through Actions.
6. Next Monday: report what worked (by `?s=` source sign-ups, not likes).

## 5. Reference: KeeperPlus (Maxim's cousin, a different product)

Reviewed 2026-12-12 (keeperplusapp.com: home, /comptables, /bookkeepers, /academy). It is a tax-document app for
self-employed Canadians, not a price-drop app. Patterns worth learning from, **not copying** (no brand, wording or
visuals):

- **Fully Canadian French and Quebec-specific value** ("Québec ready": GST and QST tracked separately, TP-80 and
  relevés worksheets). Lesson: show Quebec-specific value (QC warehouses, FR receipts, `12,99 $`).
- **One plan, plain pricing, short trial**, demo video with no sign-up, a free EN/FR lesson library ("Academy").
  PriceBack note: Apple rejected our "FREE months" wording (3.1.2(c)), so never copy trial wording into our
  subscription copy.
- **Trust lines**: "A real person replies, never a bot", "usually the founder". Honest limits ("KeeperPlus never
  files anything"). Lesson: PriceBack support replies should feel human and say what we do not do.
- Its site links to **no social accounts**. Its "fully AI-managed social media" cannot be checked from the site.
  Ask Maxim for its handles if we want to benchmark posting cadence and formats.
