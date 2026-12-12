---
name: quebec-growth-campaign
description: Plan and draft PriceBack's weekly Quebec-first growth campaign: FR-CA posts from real price-drop data, tutorials, community and creator actions, measured by sign-ups per source. Use for "this week's content", "Quebec campaign", "grow users in Quebec", or the Monday marketing run.
---

# Quebec growth campaign (director-marketing-growth)

## Read
`AI-HQ/07-Quebec_Growth_Playbook.md`, `01-Company_Facts.md`, `social-media-manager/RULES-README.md`,
`social-media-manager/CLAUDE.md` (find packs through `sm-content/packs.json`, never by folder name).

## Steps
1. **Measure**: K4 + K5 (`AI-HQ/sql/kpi_pack.sql`), sign-ups by `?s=` source if available, last week's post results
   (Meta insights via the dashboard; Metricool if ✅ in `04-Connectors.md`).
2. **Pick the week (3–5 pieces):** 1 real Costco drop roundup for Quebec warehouses (from the `price-drops` pack data,
   verified), 1 tutorial ("comment réclamer un ajustement de prix"), 1 value or community post, plus reel/story
   variants. Each piece states its goal and its `priceback.ca/app?s=<source>` link.
3. **Write FR-CA first**, EN companion. Prices as `12,99 $`. Real screenshots only, brand emerald/mint. Use
   `ig-caption`, `ig-carousel`, `ig-reel` and `ig-story` for format craft, and `ig-human` to strip AI tone.
4. **Place drafts** in the right pack (new pack: register it in `packs.json`). Run:
   `node scripts/lib/packs.js check` and `node scripts/check-copy.js`.
5. **Run `compliance-check`** on every piece (Bill 96 French, facts, no free-period wording, no guaranteed amount).
6. **Approval**: pieces outside an approved schedule → one `hq-decision-request` [📣 publish] listing them. Open a PR
   in `social-media-manager` with the drafts (PR + merge per the repo rules only after approval for new public posts).
7. **Creators/communities**: list 3 Quebec creator or community targets with the reason and a draft message. Sending
   needs approval.
8. Write `AI-HQ/records/Reports/YYYY-MM-DD_marketing.md`: last week's results by source, this week's plan, approvals
   needed.

## Never
Invent screens, offers, savings or testimonials. Post or DM without approval. Spend (ads, Higgsfield) without approval.
