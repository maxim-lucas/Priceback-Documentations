---
name: growth-funnel-report
description: PriceBack acquisition and activation funnel report by week, province and source: sign-ups, activation, scan, claim, paid, plus channel and creator performance. Use for "how is growth going", "which channel works", "funnel", or the Wednesday growth run.
---

# Growth funnel report (director-marketing-growth)

1. Run K1, K3, K4, K5 from `AI-HQ/sql/kpi_pack.sql` on prod (SELECT only).
2. Sources: sign-ups by `?s=` source if the attribution exists (check `partner_attributions` and the website
   worker's click data; say so if it is not measurable). Meta campaigns: read-only insights on account
   `1116794840684638`.
3. Build:

```
| week | sign-ups | QC % | activated 7d % | scanned 7d % | subscribed (now) |
| source/channel | clicks | sign-ups | activated | paid | cost | cost per sign-up |
```

4. Findings: biggest change, its likely cause (labelled hypothesis unless proven), the bottleneck step.
5. Recommendations: 1–3 actions with owner and the KPI each one moves. Spend → decision request.
6. Save to `AI-HQ/records/Reports/YYYY-MM-DD_growth.md`.

Caveats to repeat when relevant: screen events exist only after sign-in and from ~2026-11-30. Meta cannot count
Android installs. Sign-ups ≠ installs.
