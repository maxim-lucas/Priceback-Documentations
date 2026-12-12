---
name: kpi-pack
description: Run PriceBack's read-only KPI pack on production (sign-ups, province/Quebec split, active users, activation, Quebec funnel, drops and claims, subscriptions, credit packs, referrals, demand, screens) and produce the weekly KPI table vs last week and the baseline. Use for any "numbers", "KPIs", "metrics", "how many users" request.
---

# KPI pack (director-finance-bi)

1. Open `AI-HQ/sql/kpi_pack.sql`. Run K1–K10 on prod (`xjfrlzwonyaorwktnkpj`) through the Supabase MCP
   `execute_sql`, SELECT only. (Several can be combined with `union all … json_agg` to save calls.)
2. If a query errors, fix the query in `kpi_pack.sql` (columns move), note it, and re-run. Never estimate a number a
   failed query should have given.
3. Build the table: `| KPI | this week | last week | Δ | baseline 2026-12-12 | source |`. Take last week's values
   from the previous `records/Reports/*_kpi.md`.
4. Labels: sign-ups ≠ installs; subs from the DB = a cross-check (truth = RevenueCat/stores); activation caveat
   (screen events only after sign-in, from ~2026-11-30).
5. 3 observations max, each one a fact with its number. Hypotheses are labelled as such.
6. Save to `AI-HQ/records/Reports/YYYY-MM-DD_kpi.md`. Aggregates only, never a customer identifier. Log the run.
