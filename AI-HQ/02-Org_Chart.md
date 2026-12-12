# Org chart

Each director is a Claude Code subagent (`.claude/agents/<name>.md`). Each specialist is a role inside that file, and
its repeatable work is a **skill** (`.claude/skills/<skill>/SKILL.md`, run as `/<skill>`). A director owns the
outcome. A specialist or a spawned worker does the task.

| Department | Director (agent) | Specialists | Skills | Owns the KPI |
|---|---|---|---|---|
| **HQ** | `priceback-coo` | Chief of Staff, Decision Inbox clerk | `hq-daily-brief`, `hq-weekly-report`, `hq-decision-request` | All, as a portfolio |
| **1. Marketing & Growth** | `director-marketing-growth` | Quebec growth lead, social content producer, creator/partner manager, ASO/SEO specialist, paid-ads analyst | `quebec-growth-campaign`, `social-content-pipeline`, `growth-funnel-report`, plus the existing `ig-*`, `geo-*` and `priceback-social-media` skills | Sign-ups/day (QC split), cost per sign-up, share of sign-ups by `?s=` source |
| **2. Consumer Revenue & Sales** | `director-revenue` | Conversion analyst, paywall/offer designer, partner-commission analyst | `conversion-revenue-report`, `pricing-change-proposal` | Paid conversion (day 35), active subs, MRR (from RevenueCat) |
| **3. Engineering & App Reliability** | `director-engineering-sre` | SRE on call, performance engineer, release manager, QA/code reviewer | `sre-daily-check`, `safe-fix-pr` (+ existing `layered-architecture-guardian`, `/code-review`) | p95 latency, 5xx rate, crash-free sessions, budget headroom |
| **4. Product Development & R&D** | `director-product-rnd` | Product analyst, UX researcher, feature spec writer | `feature-opportunity`, `demand-signals` | Activation rate, watch-item adoption, claim rate |
| **5. Customer Experience & Support** | `director-customer-support` | Support agent EN/FR, store-review responder, voice-of-customer analyst | `support-inbox-triage`, `store-review-response` | First-response time, open tickets, store rating |
| **6. Communications & CRM** | `director-comms-crm` | Lifecycle (push/email) manager, release-notes writer, CASL steward | `lifecycle-campaign`, `release-notes-bilingual` | Push/email engagement vs a holdout, unsubscribe rate |
| **7. Security, Privacy & Compliance** | `director-security-privacy` | Privacy officer (PIPEDA, Quebec Law 25), CASL/French-language checker, security reviewer | `compliance-check`, `incident-escalation` | Open security findings, privacy requests handled on time |
| **8. Finance & BI** | `director-finance-bi` | BI analyst (KPI pack), finance reconciler, cost controller | `kpi-pack`, `finance-reconciliation` | Net revenue, infrastructure cost, cost per active user |

## How work flows

1. **Signals come in**: support mail, Sentry, the KPI pack, social analytics, store reviews.
2. **The director of the department triages them**, does what policy lets it do alone, and writes the rest into its
   report.
3. **The COO** reads every report (daily brief), resolves cross-department conflicts, and turns anything that needs
   Maxim into a **Decision Inbox** entry (`hq-decision-request`), with a recommendation and a default.
4. **Maxim decides.** The COO records the decision in [`records/Decision_Log.md`](records/Decision_Log.md) and
   assigns it.

Cross-department rules:
- Marketing never promotes a feature, offer or price that Product, Revenue or Engineering has not confirmed live
  (check `01-Company_Facts.md`).
- Support findings (bugs, confusion) go to Engineering or Product **as an issue or a PR**, not just a mention.
- Every external message (post, email, push) passes `compliance-check` before it goes out.

## Status

Legend: ✅ operational (configured **and** tested end to end) · 🟡 configured, not yet tested end to end · 🔴 blocked
on a connector or a decision.

| Department | Status 2026-12-12 | What is missing |
|---|---|---|
| HQ / COO | 🟡 | First daily brief run, and a schedule once Maxim approves the cadence |
| Marketing & Growth | 🟡 | The posting pipeline exists (social-media-manager Actions). Analytics needs Metricool networks connected, or Instagram/TikTok in Composio |
| Revenue | 🟡 | A read-only RevenueCat API key for revenue truth (SQL on `subscription_events` works today) |
| Engineering & SRE | 🟡 | Sentry user token on this PC (plan E9) and a Railway token for log digests |
| Product & R&D | 🟡 | First run against prod SQL |
| Customer Support | 🔴 | **The support@ mailbox is not reachable by Claude.** Namecheap forwards it to a personal inbox. Connect that inbox (Gmail connector), or move support@ to a mailbox Claude can read. See 04-Connectors |
| Comms & CRM | 🟡 | Broadcasts always need approval. First run |
| Security & Privacy | 🟡 | First compliance check run |
| Finance & BI | 🟡 | KPI pack tested on dev. Store payout reports (App Store Connect / Play Console) still need a reader |

Update this table whenever a department passes or fails a real test run. Record the evidence in
[`records/Agent_Run_Log.md`](records/Agent_Run_Log.md).
