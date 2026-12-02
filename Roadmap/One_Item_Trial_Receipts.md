# One-item receipts on the free trial: recharge to see the drop

**Status:** roadmap, not built. Maxim, 2026-12-01.

> *"remove users with 1 time receipt on 1 item only (these arent serious users, they just want to get big money one time
> and i want to develop something special for them in the roadmap to avoid this behavior, one item receipt for a user with
> no history and free trial (credits only) should recharge his account to get the price drop notification and to cover
> the potential price drop, the 75 free credits covers the first 5$ only)."*

## The behaviour to stop

A shopper signs up, scans one receipt with one expensive item (a TV, AirPods), and waits for a big drop paid for by the
free credits. The 75 free credits (`FREE_TRIAL_CREDITS`) cover $5 of drops at 15 credits a dollar; the commission on a
$75 drop is 1,125 credits.

Production, 2026-12-01: 4 such shoppers of 208 who scanned; 1 was told a $75 drop; none paid. The dashboard's
"One receipt, one item" panel tracks the number (`insightsRepo` `segments.oneShot*`).

## Proposed rule (to confirm)

A drop found for a shopper who, at that moment:
1. has no paid history (never subscribed, never bought credits: the trial only), and
2. has one live receipt in total, and it has one item,

is **told as locked until the balance covers it**: the push says a drop of $X was found and asks for a top-up; the free
75 credits pay the first $5 only; no top-up from the auto-approval's free credits (rule 8d) and no bonus send (rule 11).
Once the shopper scans a second receipt (or a receipt of 2+ items), the ordinary rules apply again.

One definition to add when built: the server's `isOneShot` (today in `insightsRepo`) moves to a shared rule read by the
sweep, the auto-approval plan and the push copy; the phone follows the server's verdict.

## Open questions for Maxim

1. Is the lock decided at the drop (as above), or at the scan (ask for a top-up before watching a one-item receipt)?
2. Does a subscriber trial week (`trial_choice = 'week'`) count as "free trial" here?
3. Push and paywall copy (EN + FR) for "a $X drop is waiting: top up to see it".
4. Does the rule-8d top-up to the cheapest $3+ drop still apply to them, or never?
