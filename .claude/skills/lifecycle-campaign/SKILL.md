---
name: lifecycle-campaign
description: Design, review or measure PriceBack push and email lifecycle messages (activation, drop alerts, expiring claims, digests, win-back) with a holdout, CASL consent checks and EN/FR copy. Use for "send a push", "email campaign", "reminders", "notification cadence", or the Friday CRM review.
---

# Lifecycle campaign (director-comms-crm)

## Review mode (weekly)
1. Sends by type in 7/30 days (`notification_history`, `price_drop_reminder_emails`; check the columns first), the
   effect on the target action (scan, open, claim) vs a holdout where one exists. Plan F7: high push volume with no
   lift → propose cuts.
2. Report: `| type | sends | users | target action rate | holdout rate | unsub | verdict |`.

## Design mode (a new message or a change)
1. Goal and trigger, audience (and exclusions), timing (morning hold window, user time zone), frequency cap.
2. Copy: FR-CA first for Quebec users, EN; value first (real amounts only); the labels go in `i18n.js` if they ship
   in the app.
3. **CASL**: marketing email only to users with valid consent (`consent_events`); unsubscribe and suppression
   working; sender identified. Transactional vs marketing: when unsure, treat it as marketing.
4. Measurement: a holdout (e.g. 10%), success metric, stop rule.
5. Capacity: Resend 100/day (plan E6), push budget.
6. `compliance-check`, then `hq-decision-request` for broadcasts, new types or cadence changes. Engineering
   implements through `safe-fix-pr`.
