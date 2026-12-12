---
name: hq-decision-request
description: Write a PriceBack owner decision request into the Decision Inbox, with options, recommendation, cost, risk and a safe default. Use whenever an action needs Maxim's approval under AI-HQ/03-Approval_And_Escalation.md §2 (money, publishing, business rules, refunds, releases, prod data, access, legal), and to record his answer in the Decision Log.
---

# Decision request

## To open a request
1. Check `AI-HQ/03-Approval_And_Escalation.md` §2. If the action is in §1 or an approved workflow (§5), do not ask:
   act and report.
2. Check `records/Decision_Log.md`: has Maxim already decided this? If so, apply that decision.
3. Add an entry at the top of `AI-HQ/records/Decision_Inbox.md`:

```
## D-YYYYMMDD-NN — <short title>        [dept] [💲 cost | 🟡 rule | 📱 release | 🔐 access | 📣 publish]
Context: <2–4 lines, facts with sources>
Options: A) … B) … C) …
Recommendation: <one option, and why, in one line>
Cost: <$ or "free">  Risk: <what could go wrong>
Default if no answer by <date, normally +7 days>: <"do nothing" for money, publishing and data deletion>
```

4. Mention it in the next daily brief. If it is urgent (incident, legal, money at risk), tell Maxim in the current
   conversation right away.

## To record an answer
Move the entry to `records/Decision_Log.md` as one table row: date | decision | Maxim's exact words | applies to.
Then create the follow-up task for the owning department. If the decision changes a standing rule, also update the
relevant AI-HQ file (and memory, if it is a durable preference).
