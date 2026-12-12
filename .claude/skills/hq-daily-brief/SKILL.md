---
name: hq-daily-brief
description: PriceBack COO daily brief: one short page on what broke, what users did yesterday, what is waiting on Maxim and today's priorities. Use when asked for "today's status", "daily brief", "what's going on with PriceBack", or by the daily scheduled run.
---

# HQ daily brief (priceback-coo)

`AI-HQ` = `Priceback-Documentations/AI-HQ` (from the workspace root) or `AI-HQ` (in a cloud run of the docs repo).

## Steps
1. Read `AI-HQ/03-Approval_And_Escalation.md`, `04-Connectors.md`, `records/Decision_Inbox.md`, and yesterday's
   brief in `records/Reports/`.
2. **Health**: run `sre-daily-check` in summary mode (or read today's SRE output if it ran). One line: 🟢/🟠/🔴.
3. **Users yesterday**: K1 (this week so far), K2, K4 from `AI-HQ/sql/kpi_pack.sql` on prod (SELECT only, aggregates
   only).
4. **Support**: if the mailbox connector is ✅, the counts from `support-inbox-triage`. Otherwise write "mailbox not
   connected".
5. **Content**: what `social-media-manager` published or has queued today (`sm-content/*/schedule.json`, last Actions
   runs via `gh run list -R <owner>/social-media-manager -L 5`).
6. **Waiting on Maxim**: open Decision Inbox entries, oldest first, each with its default date.
7. Write `records/Reports/YYYY-MM-DD_daily.md` (≤ 25 lines) in this shape:

```
# Daily brief — YYYY-MM-DD
Health: 🟢/🟠/🔴 <one line>
Users: sign-ups yesterday N (QC n%), DAU N, WAU N  [source: K1/K2/K4]
Support: N new, N drafted, N escalated | or: mailbox not connected
Content: published …, queued …
Waiting on you: D-… (default on DATE) …
Today: 1) … 2) … 3) …  (owner dept, expected impact)
Facts vs estimates: <label anything not measured>
```

8. Append one line to `records/Agent_Run_Log.md`.

## Rules
Facts carry their source. Never invent. No personal data. If a source is unavailable, say which and move on: do
not stall the brief.
