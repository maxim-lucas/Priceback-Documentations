---
name: hq-weekly-report
description: PriceBack COO weekly report in the HQ format (summary, findings, evidence, risks, actions, priority, owner decisions) with KPIs vs last week and the Decision Inbox. Use on Mondays, or when asked for a weekly report, board-style update or "how did the week go".
---

# HQ weekly report (priceback-coo)

## Steps
1. Run `kpi-pack` (or read this week's Finance output). Compare with last week's report and with the baseline in
   `AI-HQ/05-KPIs_And_Sources.md`.
2. Collect each department's latest report in `AI-HQ/records/Reports/`. If one is missing, write "no report" for it.
   Do not fill the gap.
3. Read `records/Decision_Inbox.md` and `Decision_Log.md`. Read the plan menu status in
   `Roadmap/Growth_Stability_Agents_Plan_2026-12.md`.
4. Write `records/Reports/YYYY-MM-DD_weekly.md`:

```
# Weekly report — week of YYYY-MM-DD
## 1. Executive summary (5 lines max)
## 2. KPIs                       | this week | last week | Δ | source |
   sign-ups (QC %), activation 7d, WAU, drop alerts, $ claimed, new subs, active subs, credit packs, referrals,
   p95 prices API, 5xx, support tickets
## 3. Important findings (each: fact + source, or labelled estimate/assumption)
## 4. Risks and opportunities
## 5. Recommended actions (owner dept, deadline, KPI it moves)
## 6. Priority and expected impact
## 7. Decisions needed from Maxim (link the Decision Inbox entries; add new ones via hq-decision-request)
```

5. Log the run in `records/Agent_Run_Log.md`.

## Rules
Installs ≠ sign-ups ≠ paying ≠ revenue. Money figures come from RevenueCat/the stores, otherwise they are labelled
"DB estimate". No personal data.
