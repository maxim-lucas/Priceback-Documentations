# KPIs and sources of truth

Keep these apart (HQ brief §5): **install ≠ registration ≠ active user ≠ paying subscriber ≠ revenue.** An
install or sign-up is never a sale.

| KPI | Definition | Source of truth | Query |
|---|---|---|---|
| Installs | Store installs | App Store Connect / Play Console (not yet read by an agent) | — |
| Sign-ups | New real accounts (not flagged, no deletion requested) | Supabase `users` | K1 |
| Sign-ups by province | Share by `users.province_id`. **QC is the priority market** | Supabase | K4 |
| Active users | DAU (yesterday) / WAU / MAU, any app event | `app_usage_events` (signed-in only, so it undercounts) | K2 |
| Activation (7 d) | Browsed prices/deals **or** scanned a receipt within 7 days of sign-up (prices-first, Maxim 2026-12-12) | Supabase | K3 |
| Quebec funnel | Sign-ups → scanned → subscribed, QC vs the rest | Supabase | K5 |
| Value delivered | Drop alerts sent, items claimed, $ claimed | Supabase | K6 |
| Paying subscribers | Active subs | **RevenueCat / stores**; the DB copy (K7) is a cross-check | K7 |
| Gross / net revenue, refunds | Money in, after store fees and refunds | **App Store Connect + Play Console payouts, RevenueCat**. Never from analytics | `finance-reconciliation` |
| Credit packs, referrals | Non-sandbox top-ups, new referrals | Supabase | K8 |
| Unserved demand | Zero-result searches | `app_usage_events` | K9 |
| Feature usage | Screen views and users | `app_usage_events` | K10 |
| Reliability | p95 latency of `/api/me/warehouse-prices`, 5xx rate, crash-free sessions, job failures | Railway logs, Sentry, `job_runs` | `sre-daily-check` |
| Support | Tickets received, first response time, open > 48 h | Support mailbox (once connected) | `support-inbox-triage` |
| Costs | Railway, Supabase, Resend, EAS, OCR (Vision), tools | Vendor invoices | `finance-reconciliation` |

## Baseline (prod, 2026-12-12)

| Metric | Value |
|---|---|
| Sign-ups per week (last 8) | 122 · 50 · 38 · 161 · 59 · 46 · 129 · **225** (week of 12-07, so far) |
| Sign-ups last 30 d by province | **QC 372 (73.7%)** · ON 66 (13.1%) · unknown 48 · BC 12 · AB 4 · NB 2 · NL 1 |
| QC last 30 d: sign-ups → scanned → subscribed now | 372 → 78 → **2** (rest of Canada: 133 → 25 → 1) |
| DAU (yesterday) / WAU / MAU | 104 / 363 / 396 |
| Activation 7 d, cohorts 11-30 / 12-07 | 64.3% / 72.9% (scan-only: 17.1% / 14.2%) |
| Last 30 d: drop alerts / items claimed / $ claimed | 402 / 230 / $2,050.74 |
| Active subs (DB) / initial purchases 30 d | 13 / 19 |
| Credit packs 30 d / referrals 30 d | 7 / 4 |
| Distinct zero-result search terms, 30 d | 580 |

**What this baseline says:** acquisition is already Quebec-led and accelerating. Activation under the
prices-first definition is high. **The gap is conversion to paid and retention:** 2 current subscribers out of 372
Quebec sign-ups in 30 days. Growth work should put conversion, the claim/share loop and referral (plan items A2, C1,
C2, V1–V3, M1–M2) on an equal footing with more installs.
