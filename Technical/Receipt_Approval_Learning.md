# The app's approval of a receipt, and what it learns from the desk

Code: `backend/lib/receiptAutoApproval.js` (the approval, the sweep), `backend/lib/receiptApprovalLearning.js` (what it learns).
Switch: `RECEIPT_LEARNED_APPROVAL` (Admin · Receipt desk).

## Three tiers

| Tier | When | On the desk |
| --- | --- | --- |
| full | every check of the reading confidence passed (a PDF: its totals close; a Costco app screenshot: its lines make the printed SUBTOTAL) | App-approved |
| learned | the lines are proven, and every check left open is one the desk accepts | App-approved · lower confidence. Its price drops wait for a person |
| none | anything else | waits for a person |

"The lines are proven" (`provenLines`): they add up to the total, the figure rules hold, a printed SUBTOTAL or TOTAL says so (or the total is printed
elsewhere on the paper more often than a line carries it), every database fill is sure, and nothing is left open but **soft** checks: the item count,
an unread date, total, tax, subtotal or item number, the photo.

A soft check is accepted when people accepted it **at least 10 times over 60 days, 9 times in 10**. An unread date is always accepted: the shopper
confirms it in the app.

## What each decision teaches (since 2026-12-30, RC-110, Priceback #1012)

| Decision | Teaches |
| --- | --- |
| A person approves a receipt | every soft check it leaves open was accepted |
| A person rejects a receipt, or labels it Bad | against a soft check **only when nothing else explains the refusal**: its lines were proven and only soft checks were left |
| The app approves by the history, and nobody refuses it | stands in for a person's approval, **up to the 10 needed and no further** |

- The refusal is read from the judgement kept on the receipt (`receipts.auto_review`). Rejecting deletes the lines, so the receipt itself no longer
  tells why.
- The app's own approvals keep a check accepted once nobody is asked about it any more. They never outweigh people: with no recent approval of theirs,
  a second refusal brings the check back to them.

## A person always wins

- A receipt a person reviewed is never judged over them.
- A receipt a person labelled **Bad** is never approved by the app. It keeps waiting, with the judgement that person saw. Clear the label and the app
  judges it again.
- A decision made while the app is judging stands: nothing of the app's is written.

## When a waiting receipt is judged again

The sweep (at start, then every hour) judges again: a receipt never judged; one judged under older rules (`RULES_VERSION`, a day: bump it when a rule can
approve more); one held only by the history, once a newer history was learned (every 12 hours at most); one a new parser reads differently
(`receiptServerParse`, once per parser build, and once more when the known prices are switched on or off).

**What the second reading may change** (`receiptServerParse`, Costco photos and screenshots, never over a person's review or the shopper's own correction):
- **The lines,** when the stored ones are not settled and the new ones are. *Settled* = the printed totals block proves them, or they make the amount paid
  (`provenLines`, the approval's own rule) and the printed article count (since 2026-12-30, Priceback #1015).
  A stored reading that adds up on a tax no province charges is not settled either (RC-118).
- **A misread price,** when no reading is settled: the one we already know for that item (RC-119). Switched off, on trial: tried, and noted on the
  receipt.
- **The purchase date,** when the register's stamps say another day than the stored one (RC-117). Written without a review mark, so the app still judges
  the receipt.

**Never approve the queue by hand to empty it** (Maxim, 2026-12-30: *"all receipts should be auto approved by the parser not by you once the
optimization done"*). A good receipt that waits is a root cause to find.

## Watch it

Railway's log: `[auto-approve] learned from … decided receipt(s): items_sold:unverified A/D +B by the app`: accepted / decided by people, then the
app's own approvals. A rate close to 90 % on a check people keep accepting is the sign RC-110 is back.
