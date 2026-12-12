# Connector registry

**Rule:** an agent may act only through a connector marked ✅ here. ❌ means it does not exist or does not work. Say
so, and do not pretend. Re-test a connector before relying on it if its "tested" date is older than 30 days. Free
routes first ([03 §4](03-Approval_And_Escalation.md#4-free-tools-first-maxim-2026-12-12)).

| Connector | Used by | Status | Tested | Notes / next step |
|---|---|---|---|---|
| **Supabase MCP** (prod `xjfrlzwonyaorwktnkpj`, dev `gnedluuylimjwdmtvswl`) | Finance/BI, Product, SRE, Revenue | ✅ read | 2026-12-12: the KPI pack ran on prod | SELECT only in reports. Writes follow the migration rules |
| **GitHub** (`gh` CLI, local) | Engineering, all doc writers | ✅ | 2026-12-12 | PR + squash-merge flow. CI only on `main`, on request |
| **social-media-manager Actions → Meta Graph API** | Marketing | ✅ (free) | in use before 2026-12-12 | The approved publishing path for IG + FB. `META_*` secrets live in the repo's Actions secrets |
| **Meta Ads MCP** | Marketing (paid-ads analyst), Finance | ✅ read · write = spend, so ask | 2026-12-12 | Account "Prosoft Inc" `1116794840684638` (CAD, active). Old account `18057049` is **DISABLED** (flagged by Meta): never use it |
| **Composio** | Marketing, Support | 🟡 partial | 2026-12-12 | Facebook connected. **Gmail, Instagram, TikTok: not connected.** Wallet-billed tools cost money (03 §4) |
| **Metricool MCP** (brand 7106442) | Marketing analytics | ❌ | 2026-12-12 | "No social network connected". Maxim: connect IG/FB/TikTok at app.metricool.com/brands/connections (free plan) |
| **Built-in Gmail connector** | Support | ❌ not authenticated | 2026-12-12 | Free route for the support mailbox. Needs Maxim to authenticate the inbox that **receives** support@ (Namecheap forward target) |
| **Sentry API** (`sntryu_` user token) | SRE | ❌ on this PC | 2026-12-12 | Token missing after the move to `D:\` (plan E9). Maxim: put `SENTRY_API_TOKEN` in the app repo `.env` |
| **Railway CLI / logs** | SRE | 🟡 | not tested by HQ | `railway up` is blocked by policy. Logs are read-only use. Needs a token for cloud runs |
| **RevenueCat API** | Revenue, Finance | ❌ | — | Needs a read-only v2 secret key. Until then: `subscription_events` (fed by RevenueCat webhooks) |
| **App Store Connect / Play Console** | Revenue, Finance, Support (reviews) | 🟡 | — | ASC API key exists for EAS (memory `ios-eas-apple-credentials`). Reviews and payouts are not yet read by any agent |
| **Higgsfield** | Marketing (video) | ✅ but paid | — | Credits cost money: every run needs approval (03 §4) |
| **Claude in Chrome** | Any (browser tasks) | ✅ | — | For consoles without an API. Never type credentials. Stop after 2–3 failures |
| **Google Drive / Calendar** | COO | 🟡 | — | Plugins present, not used yet |
| **TikTok** | Marketing | ❌ | — | No connector. Unaudited TikTok apps can post only `SELF_ONLY`. Plan: manual upload of the prepared video, or Composio after Maxim connects it |

## The one-time actions that unblock the most (Maxim)

1. **Support mailbox**: authenticate the Gmail connector on the inbox that receives support@ (or say which inbox
   it is). This unblocks the whole Customer Support department.
2. **Metricool**: connect Instagram + Facebook (+ TikTok) on the free plan. This unblocks the social analytics loop.
3. **Sentry token** in `Priceback/.env`. This unblocks the SRE crash read.
4. **RevenueCat read-only key**. This unblocks revenue truth for Finance and Revenue.
