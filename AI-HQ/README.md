# PriceBack AI Headquarters

The operating system Claude uses to help run PriceBack. It covers the company knowledge base, the AI organisation
(one COO and 8 department directors), the approval rules, the connector registry, KPIs, the recurring schedule, and
the shared records.

> Built 2026-12-12 from Maxim's HQ brief, on top of the approved design in
> [`Roadmap/Growth_Stability_Agents_Plan_2026-12.md`](../Roadmap/Growth_Stability_Agents_Plan_2026-12.md) §4 (O1–O3).
> Where the two differ, this folder wins for structure and the plan wins for product priorities.

## Who is who

```
L0  Maxim, owner and human CEO: final say on everything in 03-Approval_And_Escalation.md
 │
L1  priceback-coo: AI CEO/COO / Chief of Staff (daily brief, weekly report, Decision Inbox)
 │
L2  8 department directors (Claude Code subagents, .claude/agents/)
 ├─ director-marketing-growth      Marketing & Growth (Quebec first)
 ├─ director-revenue               Consumer Revenue & Sales
 ├─ director-engineering-sre       Engineering & App Reliability
 ├─ director-product-rnd           Product Development & R&D
 ├─ director-customer-support      Customer Experience & Support (support@ mailbox)
 ├─ director-comms-crm             Communications & CRM (push, email, release notes)
 ├─ director-security-privacy      Security, Privacy & Compliance
 └─ director-finance-bi            Finance & Business Intelligence
 │
L3  Specialists: roles inside each director's file, run as a skill or as a spawned worker per task
```

Full chart with specialists and skills: [02-Org_Chart.md](02-Org_Chart.md).

## Read in this order

| # | File | What |
|---|---|---|
| 1 | [01-Company_Facts.md](01-Company_Facts.md) | **Verified facts only**: product, stack, prices, markets, numbers, each with its source |
| 2 | [02-Org_Chart.md](02-Org_Chart.md) | Departments, directors, specialists, skills, status |
| 3 | [03-Approval_And_Escalation.md](03-Approval_And_Escalation.md) | What agents do alone, what goes to Maxim, the hard stops |
| 4 | [04-Connectors.md](04-Connectors.md) | Each external tool: connected and tested, or not. **Never act through a connector marked ❌** |
| 5 | [05-KPIs_And_Sources.md](05-KPIs_And_Sources.md) | KPI definitions and the source of truth for each; SQL in [`sql/kpi_pack.sql`](sql/kpi_pack.sql) |
| 6 | [06-Operating_Cadence.md](06-Operating_Cadence.md) | Daily, weekly and monthly runs; which ones are scheduled |
| 7 | [07-Quebec_Growth_Playbook.md](07-Quebec_Growth_Playbook.md) | The Quebec-first growth plan and its language and legal rules |
| 8 | [support/](support/) | Support desk playbook and EN/FR-CA reply templates |
| 9 | [records/](records/) | Decision Inbox, run log, reports: the shared operating records |

## How to use it (Maxim)

From the workspace root (`D:\Workspace\Repository\Priceback`), in Claude Code:

| You want | Type |
|---|---|
| Today's status across the company | `/hq-daily-brief` |
| The weekly report with KPIs and decisions | `/hq-weekly-report` |
| Work the support mailbox | `/support-inbox-triage` |
| This week's Quebec content and campaign | `/quebec-growth-campaign` |
| Health of the app and backend | `/sre-daily-check` |
| A department to take a task | "ask the marketing director to …" (Claude delegates to the subagent) |

Agents and skills live in this repo's [`.claude/`](../.claude/) folder (so cloud scheduled tasks that clone this repo
get them) and are copied to the workspace root with [`claude/install.ps1`](claude/install.ps1).

## Status, honestly

A department is **operational** only when its instructions, tools and workflow are configured **and tested**. The
live status is in [02-Org_Chart.md](02-Org_Chart.md#status). On 2026-12-12 the organisation is **configured, not yet
operational**: the instructions and skills exist, and several connectors still need Maxim to connect them once
(see [04-Connectors.md](04-Connectors.md)).
