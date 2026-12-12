# Operating cadence

Times are America/Toronto. "Scheduled" means a Claude Code cloud scheduled task (`/schedule`) exists. Every
scheduled run writes one line to [`records/Agent_Run_Log.md`](records/Agent_Run_Log.md). **Nothing is scheduled
until Maxim approves this table** (it uses plan run quota and touches external systems).

| When | Who | Skill | Output | Scheduled? |
|---|---|---|---|---|
| Daily 07:00 | Engineering & SRE | `sre-daily-check` | Health line plus fixes as PRs; budget tripwires at 70/90% | Proposed |
| Daily 07:15 | Customer Support | `support-inbox-triage` | Classified inbox, reply drafts EN/FR, escalations | Blocked (mailbox) |
| Daily 07:30 | COO | `hq-daily-brief` | 10-line brief: what broke, what is waiting on Maxim, today's priorities | Proposed |
| Mon 08:00 | Finance & BI | `kpi-pack` | KPI table vs last week, QC split | Proposed |
| Mon 08:30 | COO | `hq-weekly-report` | Weekly report (HQ brief §9 format) plus the Decision Inbox | Proposed |
| Mon | Marketing & Growth | `quebec-growth-campaign` | Week's FR-first content plan and drafts into the packs | Proposed |
| Wed | Marketing & Growth | `growth-funnel-report` | Source/channel performance, creator pipeline | Proposed |
| Thu | Product & R&D | `demand-signals` | Zero-result searches, support themes, review themes → opportunities | Proposed |
| Fri | Comms & CRM | `lifecycle-campaign` (review mode) | Push/email performance vs holdout; next week's proposals | Proposed |
| Monthly, 1st | Finance & BI | `finance-reconciliation` | Revenue (stores/RevenueCat) vs DB, costs, margin | Proposed |
| Monthly, 1st | Security & Privacy | `compliance-check` (audit mode) | CASL, Law 25, Bill 96, secrets, advisors | Proposed |
| On event | SRE / Security | `incident-escalation` | Incident page plus immediate Maxim alert | — |
| On each release | Comms & CRM | `release-notes-bilingual` | EN/FR store notes and in-app copy | — |

Rollout (plan §4.3): **step 1** = SRE + COO for one week, dry-run (report only). **Step 2** adds Finance, Marketing and
Support. **Step 3** adds the rest. Each step is checked against "did it escalate correctly?" before the next one starts.
