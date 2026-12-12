---
name: incident-escalation
description: Handle a PriceBack incident (outage, data exposure or possible breach, security report, fraud, payment dispute, legal threat): contain safely, record facts, alert Maxim immediately, and track to closure. Use the moment any agent sees one of these, day or night.
---

# Incident escalation (director-security-privacy, with director-engineering-sre)

1. **Classify**: SEV1 (app down, data exposed, money taken wrongly, active attack) · SEV2 (major feature broken,
   suspected exposure, legal/fraud notice) · SEV3 (degraded, contained).
2. **Alert Maxim now**, in the current conversation, plus a push/notification if a tool for it is available. Say:
   what, since when, who/how many are affected (counts only), what you have done, and what you need from him.
3. **Contain only with safe, reversible steps** already allowed (03 §1). Anything else (disabling features in prod,
   rotating keys, contacting users or authorities, changing access) waits for Maxim's go.
4. **Record** in `Operations/incident-response.md` style: timeline (UTC + Toronto), facts vs assumptions, evidence
   links. No personal data in the record beyond what is strictly needed.
5. **Privacy incidents**: note that Quebec Law 25 and PIPEDA may require an incident register entry and
   notification when there is a risk of serious injury. That assessment and any notice are **Maxim's** call. Prepare
   the facts.
6. **Close**: root cause, fix PR(s), a `Bugs_Common_Fixes.md` entry, and a follow-up line in the weekly report.

Never: delete evidence, contact the reporter or the public on PriceBack's behalf, or pay anyone without Maxim.
