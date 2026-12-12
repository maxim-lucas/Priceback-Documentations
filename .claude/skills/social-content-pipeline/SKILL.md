---
name: social-content-pipeline
description: PriceBack's end-to-end social post pipeline: idea → FR/EN copy → real-asset visual → copy gate → compliance → approval → publish through social-media-manager (Meta Graph via GitHub Actions) → measure. Use for any single post, carousel, reel or story for Instagram, Facebook, TikTok or YouTube.
---

# Social content pipeline

Source of truth for rules: `social-media-manager/RULES-README.md` (it wins). This skill is the order of operations.

1. **Brief**: goal (awareness / install / activation / conversion), audience (QC FR by default), format, CTA link
   `priceback.ca/app?s=<source>`.
2. **Facts check**: every claim must be in `AI-HQ/01-Company_Facts.md` or verified in the product today. Costco items
   and prices: from real drop data only.
3. **Copy**: FR-CA first, EN companion; hook in the first line; no "cashback rates", no guaranteed amount, no
   free-period words. Run `ig-human` to remove the AI tone.
4. **Visual (free route)**: real app screenshots (`Marketing-Plan/app-store-screenshots`, `app-renders-*`), HTML/SVG
   template → PNG, brand emerald + mint, `BrandMark`. AI video/image (Higgsfield) only after a 💲 decision.
5. **Place it** in its pack (found via `sm-content/packs.json`). Run `node scripts/lib/packs.js check` and
   `node scripts/check-copy.js`.
6. **`compliance-check`**.
7. **Publish path:**
   - an approved scheduled pack → it goes out through the `social-publish` / `weekly-publish` Actions;
   - a new public post → `hq-decision-request` [📣], then add it to a schedule after approval;
   - TikTok: no audited connector. Prepare the file + caption for manual upload.
8. **Measure** after 48 h and 7 d: reach, saves, shares, link clicks, and **sign-ups from its `?s=`** (K-pack by
   source). Log the result in the weekly marketing report.
