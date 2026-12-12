---
name: store-review-response
description: Read new PriceBack App Store and Google Play reviews, classify them, draft short public replies in the reviewer's language, and feed themes to Product and Engineering. Use for "check reviews", "reply to reviews", or a ratings drop.
---

# Store review response (director-customer-support)

1. **Access**: App Store Connect / Play Console must be ✅ in `AI-HQ/04-Connectors.md` (API, or Claude in Chrome on a
   signed-in console as a fallback; never type credentials). If neither is available, say so and stop.
2. Fetch reviews since the last run: rating, language, text, app version.
3. Classify each like support (BUG/SCAN/DROP/BILL/FEAT/praise/other) and note the version.
4. Draft replies: ≤ 350 characters, in the reviewer's language (FR-CA for French), thank them, address the specific
   point, offer `support@priceback.ca` for account issues. Never argue, never promise refunds, credits, dates or
   features, never ask for personal data in public.
5. **Posting public replies is publishing**: `hq-decision-request` [📣], unless Maxim has approved a review-reply
   workflow (03 §5).
6. Report: average rating trend, count by category, themes → `demand-signals`, bugs → Engineering. Save in the
   support report.
