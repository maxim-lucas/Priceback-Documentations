# Trial choice screen (screen H): tried, measured, hidden

**Status: HIDDEN since 2026-12-03 (Maxim).** The screen is still in the app's code, unused. Every new account
gets the 75 free credits automatically again, as on 3.6.4.

> *"remove this screen from the onboarding and hide it for now, going back to the 75 free credit by default as of
> now, give everyone the 75 free credit that passed through this screen and was blocked. the screen should not be
> deleted but hidden for now to let the users try the app first before asking for money"* (Maxim, 2026-12-03)

## What was tried

Store Spaces v2 §7 (`Technical/Store_Spaces_v2_Design.md`, `Roadmap/Unlimited_Free_Trial.md`): right after
account creation, and again at every launch until the shopper chose, screen H asked them to choose **one** trial:
the 7-day free week of Unlimited (a store intro offer that renews into the monthly plan) **or** the 75 free
credits. Builds that showed it (4.0.0 to 4.0.4) sent `X-App-Caps: trial-choice`, and the server then gave
**no** automatic signup grant: the credits came only from the screen's choice.

| Build | What the screen did |
|---|---|
| 4.0.0 to 4.0.2 | Week pre-selected when the store could sell it; closing (X) granted nothing |
| 4.0.3 | Same; the credits were reframed but the X still granted nothing |
| 4.0.4 (#814, `4377d3a3`) | A third option, "Free tools only", **on top and pre-selected**: its big button ("Continue for free") granted nothing and recorded nothing. The X granted the credits |

## What it did (prod, measured 2026-12-03)

Accounts created 2026-11-12 to 12-03, by what they left the screen with. `app_version` is the build each account
was last seen on, so the 3.6.x / 4.0.x split is approximate.

| Left the screen with | Accounts | Scanned at least once | Opened the app again after day 1 (accounts > 1 day old) |
|---|---|---|---|
| Credits given automatically (3.6.x, no screen) | 143 (160 older than a day) | 35 (24%) | 81 of 160 (51%) |
| Chose the credits on the screen | 9 | 3 | 2 of 6 |
| **Nothing (no credits, no week)** | **12** | **0** | **0 of 4** |
| Chose the free week | **0** | | |

- **Nobody ever took the free week.** It brought no revenue and added a decision before the shopper reached the
  app.
- **Leaving with nothing meant never scanning.** 0 of 12. The free tools (Deals, Warehouse prices) did not keep
  a brand-new shopper: none of the 4 older no-credit accounts came back after the first day.
- **4.0.4 made it worse.** On 2026-12-03, 8 of 11 new accounts left with nothing, because the pre-selected
  "Continue for free" granted nothing. Every one of them had finished onboarding (postal code, membership, push
  answer, consents): they did not drop out, they followed the default.
- Small samples (12 and 6 accounts), but 0 against about 1 in 4 for scans, and 0 against about 1 in 2 for
  coming back, is the same pattern as the drop seen after the reward selector launched.

**Lesson:** let a new shopper try the app (scan a receipt, see it tracked, get a first drop) before asking for
money or a decision. A default that leaves the account empty costs the shopper.

## What changed on 2026-12-03

| Where | Change |
|---|---|
| Server (every build, at once) | `TRIAL_CHOICE_SCREEN_ENABLED` ops switch, **off** by default (`backend/config/defaults.js`). Off: `_defersTrialCredits` is false for every request, so a 4.0.x signup gets the 75 credits automatically, and `/api/me` sends no `trial`, so the 4.0.x screen H and Home strip never show. An account a 4.0.x build left empty gets the grant at its next opening |
| App 4.0.5 | `src/constants/trialChoice.js` `TRIAL_CHOICE_SCREEN_ENABLED = false`: the build no longer sends the `trial-choice` cap, never opens screen H (after account creation or at launch: `postAccountRoute` → "today", onboarding then Home), never shows the Home strip. The screen, route and service stay |
| Prod data | The 11 accounts the screen had left empty (created 2026-11-30 to 12-03, live, no subscription, email never used for a trial) got the 75 credits: `signup_grant` ledger rows, the standard signup note ("free trial credits on verified signup", shown as "Welcome credits" from 4.0.5) so the credit history reads the same as every signup. One more had deleted its account and was skipped |

Tests: `__tests__/trialChoiceHidden.test.js` (the shipped build), `backend/tests/trialChoiceHiddenDb.test.js`
(the server switch off). The screen's own suites run with the switch forced on, for the day it comes back.

## Bringing it back

Only with a new measurement plan. Both halves are needed:

1. In a build: `TRIAL_CHOICE_SCREEN_ENABLED = true` in `src/constants/trialChoice.js`.
2. On the server: turn `TRIAL_CHOICE_SCREEN_ENABLED` on (app_config). Until then the server grants the credits to
   every build, so a build with the screen sees it leave at once.

Never ship a default that grants nothing. If a "free tools only" choice comes back, the credits are still granted.
Measure with the screen counters (`Technical/App_Usage_Tracking.md`): who reaches Home, who scans in their first day.
