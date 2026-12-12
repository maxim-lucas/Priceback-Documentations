---
name: conversion-revenue-report
description: PriceBack paid-conversion and subscription report: conversion by cohort and province, new/renewed/cancelled subs, credit packs, referrals, and where the paywall leaks. Use for "conversion rate", "how many subscribers", "why don't users pay", or the weekly revenue run.
---

# Conversion & revenue report (director-revenue)

1. Run K5, K7, K8 from `AI-HQ/sql/kpi_pack.sql`. If a RevenueCat key is ✅ in `04-Connectors.md`, pull active subs and
   MRR from RevenueCat and compare. A difference > 1 sub must be explained.
2. Conversion by sign-up cohort (day-35 paid %), QC vs the rest. Locked-balance accounts vs the others (doc 15: locked
   accounts pay at ~17%).
3. Paywall entry points: only if attribution exists (plan A6/M1). Otherwise list it as a measurement gap.
4. Output:

```
| metric | value | Δ vs last week | source (RevenueCat / store / DB) |
active subs, initial purchases, renewals, cancels/expiries, credit packs, referrals, day-35 conversion (QC / rest)
```

5. Findings and 1–3 recommendations. Price, offer, reward or trial changes → `pricing-change-proposal`.
6. Save to `AI-HQ/records/Reports/YYYY-MM-DD_revenue.md`.

Never call an install, sign-up or trial a sale. Never use free-period wording in any proposed copy.
