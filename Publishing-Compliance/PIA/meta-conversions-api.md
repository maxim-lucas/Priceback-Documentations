# Privacy Impact Assessment (draft): Meta Conversions API

**Project:** server-side app events sent to Meta (`backend/jobs/metaConversions.js`, Priceback #965)
**Date:** 2026-12-26 · **Status:** ON HOLD (Maxim, 2026-12-26), draft not signed. The
feature is OFF and has never sent anything. It stays off until every step of §8 is done; the privacy policy and the
website are not changed for it meanwhile.

## 1. Data sent
Per event: its name (sign up, first scan, first price drop found, paywall view), its time, an event id, the platform
(iPhone or Android), the app id, and a SHA-256 of the account id. The event id must be hashed too before go-live: today
it contains the raw account id (§8). Never a name, a receipt, an item or an amount. A SHA-256 of the email is sent only
if `META_CAPI_SEND_EMAIL` is turned on; it stays off. A hash that singles out one account is still personal information.

## 2. Purpose
To know which Meta ads bring shoppers who use the app. It is advertising measurement, not needed to deliver the service.

## 3. Consent
The privacy policy says optional collection has its own switch in Profile, that defaults protect privacy, and that a new
purpose gets an in-app notice and, where the law requires, renewed consent. So: a Profile switch, off by default, and
events only for accounts that turned it on.

## 4. Recipient and transfer outside Quebec
Meta Platforms, whose servers are outside Quebec, including in the United States. To complete: Meta's data processing
terms, what Meta may do with the events for itself, and the protection where they are kept (Law 25, s. 17 assessment).

## 5. Retention and erasure
PriceBack keeps only the time of the last run. To complete: how long Meta keeps events, and how an erasure request is
passed on to Meta when an account is deleted.

## 6. Security
HTTPS only. The token lives in Railway's environment, never in the database or the code. Admins and accounts waiting for
deletion are excluded.

## 7. Risk
Moderate until §3 to §5 are complete: advertising data tied to an account and shared with an ad network.

## 8. Before turning it on
1. The Profile switch, stored on the server and read by the job (next store build).
2. Hash the account id inside `event_id`.
3. The privacy policy names Meta, in English and French, and the store privacy labels are checked.
4. Sections 4 and 5 completed, and this assessment signed.
5. A Meta dataset and its token (none exists in the business account on 2026-12-26), then a pass in Meta's Test Events.
