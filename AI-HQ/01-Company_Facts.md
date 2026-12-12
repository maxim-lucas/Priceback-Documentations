# Company facts (verified)

Only facts with a source go here. Each line says where it was checked and when. If you need a fact that is not here,
**find it and add it with its source**. Never fill the gap with a guess. Numbers go stale: re-measure before quoting
any figure older than 7 days in public or in a decision.

## What PriceBack is

| Fact | Source |
|---|---|
| **PriceBack** (never "PriceBack Canada" in user-visible text) is a Canadian app for warehouse prices, deals and price drops. A shopper browses Costco prices, scans a receipt, and gets alerted when a purchased item drops in price so they can claim the price adjustment. | `Roadmap/Growth_Stability_Agents_Plan_2026-12.md` F2–F3; app name rule |
| It is **not a cashback or affiliate-rate app.** Never write "cashback rates" or promise an amount back. Price adjustments depend on the store's own policy. | doc 03 guardrails; `price-drop-commission-and-policy-status` |
| Positioning since Dec 2026: **prices first, scanning second.** Activation = browsing prices or watching an item. | Maxim 2026-12-12 (plan F2) |
| Live store in production: **Costco** only. Best Buy and Sport Chek are lab-lane (dev only). | plan "Hot pending"; `store-availability` memories |
| Store availability: **Canada and Egypt** only. The app is free to download. | Play/App Store config, 2026-08-17 |
| Languages: **English and French** (every label in both, `src/services/i18n.js`). | i18n rule |
| Domain and site: `priceback.ca` (separate `Priceback-Website` repo, EN pages plus `-fr` pages). Public prices at `app.priceback.ca`. | website repo |
| Role mailboxes `support@`, `privacy@`, `security@priceback.ca` are live via **Namecheap email forwarding** (forwarded to a personal inbox, not a shared helpdesk). | `Priceback/src/constants/contact.js` |
| Company: the Apple developer account is **Prosoft Inc** (Team 5D2TR5UWGM). The Meta ad account is "Prosoft Inc" (CAD) under the business "Priceback". | ASC; Meta Ads MCP 2026-12-12 |

## Money

| Fact | Source |
|---|---|
| **Unlimited**: $4.99/month or $49.99/year. Credit packs and top-ups also exist (free/Pro/top-up model). | doc 15 §3 (Maxim 2026-12-04) |
| Subscriptions and purchases go through **RevenueCat** (App Store + Google Play). **The stores and RevenueCat are the source of truth for money**, not app analytics. | `react-native-purchases` in app; HQ brief §5 |
| Never write "free month(s)", "FREE", or a free-period promise in subscription copy (Apple 3.1.2(c) rejected 2.8.20 for it). Annual = a discount, derived from the live store price. | memory `subscription-copy-no-free-period` |

## Numbers (production, read-only)

| Metric | Value | Measured |
|---|---|---|
| Accounts | 955 | 2026-12-12 |
| Sign-ups, last 7 days / 30 days | 204 (a record) / 508 | 2026-12-12 |
| WAU / DAU | 391 / 124 | 2026-12-12 |
| Ever scanned a receipt | 28% (267/955) | 2026-12-12 |
| Active subscriptions | 13 | 2026-12-12 |
| Paid at least once (all time) | 24 initial purchases + 8 credit packs | 2026-12-12 |
| Drop alerts sent / claimed by the shopper / expired | 564 / 87 / 240 | 2026-12-12 |
| Referred accounts | 11 (1.2%) | 2026-12-12 |

Re-measure with [`sql/kpi_pack.sql`](sql/kpi_pack.sql). Province split (Quebec share) is query K7. It was not
measured on 2026-12-12: run it before quoting a Quebec number.

## Technical stack (checked in the repos on 2026-12-12)

| Layer | What | Where |
|---|---|---|
| Mobile app | Expo / React Native, iOS and Android, EAS builds | `Priceback/` (`expo`, `react-native`) |
| Purchases | RevenueCat (`react-native-purchases`) | app |
| Crash reporting | Sentry (`@sentry/react-native`), mobile only, PII-scrubbed | app; read with the `sntryu_` user token |
| Push | Expo notifications. FCM V1 + APNs credentials. **Firebase is used only for FCM push**: there is no Firebase Analytics or Google Analytics SDK in the app or the website. | `expo-notifications`; `google-services.json` |
| Product analytics | In-house `app_usage_events` table (screen events after sign-in). No third-party analytics SDK. | `backend/repos/usageEventsRepo.js` |
| Backend | Node / Express, Drizzle ORM, `pg`, on **Railway** (prod + dev). | `Priceback/backend/` |
| Database | **Supabase Postgres**, schema `priceback`. Prod `xjfrlzwonyaorwktnkpj`, dev `gnedluuylimjwdmtvswl`. Neon is retired: never use it. | memory `db-provider` |
| Email | Transactional email through Resend (100/day limit on the current plan) and nodemailer. | plan E6 |
| Web | Cloudflare (Workers/Pages): `Priceback-Website`, `Priceback-Admin`, `Priceback-Prices`, `Priceback-Partners`. Deployed on merge. | `wrangler.jsonc` in each |
| Social | `social-media-manager` repo: content packs, copy gate, GitHub Actions publishers to Instagram + Facebook through the Meta Graph API, Next.js dashboard. | that repo's README |
| Source control | GitHub, one repo per surface; PR + squash-merge; CI runs on `main` only, on request. | `Operations/Branch_And_PR_Policy_All_Repos.md` |

## Repos (workspace `D:\Workspace\Repository\Priceback`)

`Priceback` (app + backend) · `Priceback-Admin` · `Priceback-Prices` · `Priceback-Partners` · `Priceback-Website` ·
`Priceback-Documentations` (this knowledge base) · `social-media-manager`.
