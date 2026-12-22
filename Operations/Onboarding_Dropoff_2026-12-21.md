# Where sign-ups stop (2026-12-21)

Asked by Maxim on 2026-12-21: *"if possible to try to send these accounts to complete their account creation, find when
they drop, maybe we have a problem that needs to be fixed or it is boring for users to continue the onboarding"*.

Production, read-only. The accounts are those created from 2026-11-01 to the day before, not deleted. "Never finished"
means no postal code. The setup screen writes the postal code and the province together and requires both. Since #973
the one rule is `backend/lib/unfinishedSignup.js`: no postal code and no province.

## The numbers

| Platform | Accounts | Finished | Never finished | Share |
| --- | ---: | ---: | ---: | ---: |
| Android | 304 | 263 | 41 | 13.5 % |
| iOS | 562 | 522 | 40 | 7.1 % |

## Where they stop

The account row is created at sign-in, before the setup screen. Every unfinished account has no province, no consent,
no receipt and no activity (see the same day's postal-code finding in `Operations/Task_Log.md`). So they stop at the
setup screen, and most stop at once: 63 of the 81 were last seen within 2 minutes of signing in, median 1 second.
Another 18 came back later and still did not finish.

| Platform | Notifications | Accounts | Left within 2 min | Came back later |
| --- | --- | ---: | ---: | ---: |
| Android | refused | 36 | 30 | 6 |
| Android | allowed | 5 | 4 | 1 |
| iOS | refused | 8 | 8 | 0 |
| iOS | allowed | 16 | 12 | 4 |
| iOS | never answered | 16 | 9 | 7 |

On iOS the system prompt fires at Create account. "Never answered" means they left before tapping it.

## The Android notification gate was the biggest single block

Since build 70 (2026-11-28) Android kept **Create account** disabled until notifications were allowed
(`Technical/Store_Spaces_v2_Design.md` §16 Q1). iOS allowed a refusal (guideline 4.5.4).

| Platform | Accounts made | Accounts | Never finished | Refused notifications | Refused and never finished |
| --- | --- | ---: | ---: | ---: | ---: |
| Android | before 11-28 | 175 | 27 (15.4 %) | 27 | 16 |
| Android | since 11-30 | 195 | 25 (12.8 %) | 22 | **20** |
| iOS | before 11-28 | 355 | 25 (7.0 %) | 34 | 1 |
| iOS | since 11-30 | 362 | 23 (6.4 %) | 117 | 8 |

Before 11-28, 47 Android and 64 iOS accounts have no recorded notification answer, because older builds did not report
it.

Since the gate, 20 of 22 Android sign-ups that refused notifications never finished (91 %). On iOS it was 8 of 117
(7 %). **Priceback #974** removes the gate on every platform. While alerts are off, the account step says
*"Without notifications you won't get price-drop alerts."* Android still asks three times: Turn on, the permissions
screen right after, and every receipt scan. The change ships with the next store build (no OTA).

## Pushes they could not act on (#973)

From 12-05 to 12-21, 20 unfinished accounts were sent 60 onboarding pushes: the past-receipts tip 24, scan day 1 19,
scan day 3 17. They cannot scan before setup, and the push opens setup. **Priceback #973** stops the three reminders for
them.

## Open (Maxim's call)

- A "finish your account" push. 17 unfinished accounts have a token (16 iOS, 1 Android). Copy and cadence to approve.
- An email to the 64 without a token. They never reached the consent step, so it needs a CASL review first.
- Hide unfinished sign-ups from the Accounts list, or keep them.
- `scripts/purge-stale-signups.js` stays a manual tool (dry run by default). Open question: are the
  `credit_ledger_reversals` rows deleted with a purged sign-up, or kept?

## How it was measured

```sql
-- per platform and notification answer; finished = a postal code
select app_platform, coalesce(postal_code,'') <> '' as finished, coalesce(push_permission::text,'(none)') as push_permission,
       count(*) as accounts, count(*) filter (where push_token is not null) as with_token
  from priceback.users
 where created_at >= '2026-11-01' and created_at < now() - interval '1 day' and deletion_requested_at is null
 group by 1, 2, 3;
-- "left within 2 min": app_seen_at - created_at < interval '2 minutes'
```
