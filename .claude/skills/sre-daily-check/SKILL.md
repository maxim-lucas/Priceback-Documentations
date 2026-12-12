---
name: sre-daily-check
description: PriceBack production health check: backend /health, 5xx and latency on hot routes, DB pool, job_runs failures, Supabase advisors and size, Sentry new issues, and budget tripwires (OCR, Resend, Railway, DB). Use for "is the app OK", "health check", "anything broken", or the daily SRE run.
---

# SRE daily check (director-engineering-sre)

Read-only unless a fix follows through `safe-fix-pr`. Use only connectors that are ✅ in `AI-HQ/04-Connectors.md`.
For a missing one, write "blind: <source>".

1. **/health**: GET the prod backend `/health` (URL from `Priceback/` config or the docs). Report db/auth/ocr/llm/email.
   Remember the conjunction rule: say whether the feature WORKS.
2. **Jobs**: on prod,
   `select job_name, ok, count(*), max(duration_ms) from priceback.job_runs where started_at > now() - interval '24 hours' group by 1,2 order by 1;`
   (columns verified 2026-12-12: `job_name, ok, started_at, duration_ms, error`). Failed (`ok=false`) or missing
   jobs = 🟠. Aggregate `error` text; never paste personal data from it.
3. **DB**: size (`pg_database_size`), cache hit, the top 5 `pg_stat_statements` by total time, and Supabase advisors
   (security + performance) compared with last week's.
4. **Sentry** (if the token is ✅): new or regressed issues in 24 h, crash-free rate by platform. Read `attemptMs` first
   on sign-in issues.
5. **Railway logs** (if ✅): 5xx count, p95 of `/api/me/warehouse-prices` and `/api/me/bootstrap`, pool waits.
6. **Budgets**: OCR units this month vs the soft/hard caps, Resend sends vs 100/day, DB size vs plan, Railway usage.
   ≥70% = 🟠, ≥90% = 🔴 → a decision request if money is needed.
7. Output one line plus details: `Health 🟢/🟠/🔴 — <worst thing>`, then a table. Save it in the daily brief or in
   `AI-HQ/records/Reports/YYYY-MM-DD_sre.md`.
8. A real defect → `safe-fix-pr`. An incident (outage, data loss, security) → `incident-escalation`.

Do not: retry failing prod actions in loops, dispatch CI, or "fix" the known-benign items listed in the memory recap.
