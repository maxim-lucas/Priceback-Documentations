# Decision Inbox

Open decisions for Maxim. Newest on top. Each entry is written by `hq-decision-request`. When Maxim answers, the COO
moves the entry to [Decision_Log.md](Decision_Log.md) with his words and the date. (Plan §4.3 also allows a GitHub
issue labelled `decision-needed`; this file is the default because it needs no new labels.)

Format:

```
## D-YYYYMMDD-NN — <title>            [dept] [💲 cost | 🟡 rule | 📱 release | 🔐 access | 📣 publish]
Context: …  Options: A / B / C  Recommendation: …  Cost: …  Risk: …
Default if no answer by <date>: <usually "do nothing">
```

---

## D-20261212-01 — Approve the operating cadence (scheduled runs)        [HQ] [🔐]
Context: [06-Operating_Cadence.md](../06-Operating_Cadence.md) proposes daily SRE + brief and weekly KPI/report runs
as cloud scheduled tasks. Step 1 of the rollout = SRE + COO in dry-run (report only) for one week.
Options: A) approve step 1 · B) approve everything · C) keep it manual (`/hq-daily-brief` on demand).
Recommendation: **A**. Cost: within the current plan (free-tools-first). Risk: low (read-only).
Default if no answer by 2026-12-19: C (manual only).

## D-20261212-02 — Make the support mailbox readable        [Support] [🔐]
Context: support@ is a Namecheap forward to a personal inbox. Claude cannot read it, so Customer Support is 🔴.
Options: A) authenticate the built-in Gmail connector on the receiving inbox (free) · B) create a dedicated support
inbox (for example Gmail/Workspace) and point the forward there, then connect it · C) keep it manual.
Recommendation: **B** if a personal inbox is the target (keeps personal mail out of reach). Otherwise **A**.
Cost: free (B costs money if Workspace is used). Risk: access scope. Grant read + draft, not send, at first.
Default if no answer by 2026-12-19: C.

## D-20261212-03 — Connect social analytics        [Marketing] [🔐]
Context: Metricool (free plan) has no networks connected. Without analytics, the growth loop cannot learn.
Options: A) connect IG + FB (+ TikTok) in Metricool · B) Meta Graph insights only, through the dashboard.
Recommendation: **A** (free, covers TikTok too). Default if no answer by 2026-12-19: B.

## D-20261212-04 — Quebec conversion focus        [Growth/Revenue] [🟡]
Context: QC = 73.7% of 30-day sign-ups, but only 2 current subscribers from 372 QC sign-ups. Plan items V1 (share
card), V2 (review prompt), C1/C2 (claim pack, deadline reminders), M2 (value paywall) target exactly this gap.
Options: A) put V1, V2, C2, M2 in the next app release · B) keep the current order.
Recommendation: **A**. Cost: dev time plus one app release (EAS budget). Default if no answer by 2026-12-19: B.
