# Price-drop reminder emails (automatic) and running jobs by hand

**Asked (Maxim, 2026-11-07):** *"send an email for all users having awaiting price drops that they didn't receive push notifications or that they didn't open the app since or for a while (more than 3 days), add this process as automated process. this reminder should be sent once only for a price drop before the end date … if new price drops arrived for the same users, they should be notified … a recap not a detailed email with the number of price drops, the total savings, the earliest end date … invite the users to open the app … to claim … ask them to update the app … and to allow the notifications (at the end of the email as a request or PS) … professional format … the same language as the preferred language of the user, if no language selected … English … don't send this before my approval … all the emails will be sent using zoho."* Then: *"every 3 days as a start with a possible and easy reconfiguration. also add a way to force start this process and the harvest jobs too"*, and *"also add in the email the total of missed price drops (window ended)"*.

It is the automatic counterpart of the one-off campaign in `Unreachable_Shopper_Drop_Emails.md` (detailed email, no-token shoppers only, run by hand). That script still exists and is unchanged.

Code (Priceback, branch `hotfix/drop-reminder-emails`):

| Piece | File |
|---|---|
| Who, what, which language (pure) | `backend/lib/dropReminderEmails.js` |
| When, hold, send, ledger | `backend/jobs/dropReminderEmails.js` |
| The query and the once-only ledger | `backend/repos/dropReminderEmailRepo.js` |
| Ledger table | migration `0047_price_drop_reminder_emails.sql` (`priceback.price_drop_reminder_emails`) |
| Schedule, admin endpoints | `backend/server.js` (search `runDropReminderEmails`, `/api/admin/jobs/:name/run`) |
| Run from a terminal | `backend/scripts/runJobNow.js` |
| Settings | `backend/config/defaults.js`, `DROP_REMINDER_EMAILS_*` |
| Tests | `backend/tests/dropReminderEmails.test.js` (no DB), `backend/tests/dropReminderEmailRepoDb.test.js` (dev DB, needs 0047) |

## Who gets an email

**Since 2026-12-12: everyone with a drop waiting, every send day** (Maxim: *"everyone with drops waiting"*, and *"i need the reminder to show them the full waiting to claim amount as in the hero card, not since the last reminder"*). A live account (`status = true`, no deletion requested) with an email address and **at least one drop still claimable today**, named in an earlier email or not. Until 2026-12-12 a shopper was emailed only when a drop was new since their last email. **Push-reachable, recently active shoppers are included too** (Maxim, 2026-11-08: *"they should always be included"*): the email is a recap on top of the push, not a substitute. The reasons below are recorded on each shopper in the preview as information; they no longer gate the email:

| Reason | Meaning |
|---|---|
| `no_token` | `users.push_token IS NULL`: no drop push ever left. Expo's delivery receipts clear the token of a phone Apple/Google report gone, so a failed push lands here too. |
| `push_denied` | `users.push_permission = 'denied'`: the phone reported notifications as turned off. |
| `inactive` | the app has not been opened for **more than** `DROP_REMINDER_EMAILS_INACTIVE_DAYS` (3). "Opened" = the later of `users.app_seen_at` (every bootstrap) and the newest `devices.last_seen` the shopper owns. Never seen = inactive. |

A **drop** is a `price_drop_notifications` row on a receipt line that is unclaimed, still watched and not deleted (the same filters as the push reminder). It is **waiting** when it can still be claimed today on the shopper's provincial day (`shared/claimDeadline`: the earlier of the store window and the saving's last day). It is **fresh** when, besides, the line has no row in `price_drop_reminder_emails`.

**The amount is the hero card's.** The email names every drop waiting: the amount, the count and the earliest deadline (and so the "last day" banner) cover every open drop, fresh or already named (`plan()` → `recap.total` / `count` / `earliestEnd`), the same (paid − lowest) × quantity per line as the app's "To claim" (`src/services/dropTotals.js`, server twin `lib/pendingClaims.summarize`). `price_drop_reminder_emails` (UNIQUE on `receipt_item_id`) keeps the first email that named each line: history and the owner recap's "new" part (`recap.freshTotal` / `freshCount`), never a gate.

A drop whose window has closed is never a reason to email. It only counts in the missed total.

## What the email says

One language: the saved app language (`user_preferences.language`) when it is `en` or `fr`, **English otherwise** (no Quebec guess, no bilingual email).

| Part | Content |
|---|---|
| Subject | **The amount first**, no count: *"$18.00 in price drops waiting for you"* / *"18,00 $ en baisses de prix vous attendent"*. On the earliest deadline's last day it starts *"Final reminder: "* / *"Dernier rappel : "* and the amount follows it directly. |
| Header | The real app icon (`backend/assets/email-logo.png`, `assets/icon.png` at 144 px, sent as an inline `cid:` attachment because mail clients block remote and data images) next to the wordmark "Price**Back**" (the website's green). |
| Final reminder | When `earliestDaysLeft <= 1` (claimDeadline counts today as 1, so this is the last day itself): a red banner at the top, and the deadline reads *"last day today"* / *"dernier jour aujourd'hui"* instead of "1 day left". |
| Amount | A highlighted green box with the total in 36 px. **Vague on purpose:** no count of drops, never "an item" or "1 price drop"; the details are in the app. |
| Recap | Earliest claim deadline (date and days left), over ALL waiting drops (2026-11-25). |
| Missed | When any unclaimed drop's window has ended (emailed before or not): *"Already missed: $X in price drops that were not claimed in time. Don't let the next one slip away."* |
| Call to action | One sentence: open PriceBack for the details and to claim, **update the app and allow notifications** (this replaced the separate P.S.). Button to the **Canadian** App Store page (`apps.apple.com/ca/app/priceback/id6795860374`, the website's Get app link: the app is on the Canadian storefront only, the region-less link fails for some readers) / Google Play. Both when the platform is unknown. It cannot open the app directly: builds only register `priceback://`, which mail clients strip, and there are no universal links. |
| Signature | *Kind regards, The PriceBack Team*, support@priceback.ca, priceback.ca |
| Footer | Service message, not marketing. |

Sent from support@priceback.ca through Zoho (`lib/supportMailer`), Reply-To support, **normal importance**. "High" stays for the hand-run support campaign.

## A locked shopper never reads the date

Since 2026-12-26 (Maxim, #989): an account whose drops are locked (balance below zero, no plan) reads *"Time left to claim:
Hurry, only a few days left"*, with no date, no day count and no "final reminder". The account is read at the moment of
sending (`backend/lib/lockedAccounts.js`); one that cannot be read gets no date either. A drop an admin unlocked keeps its
date in its own push and in the app: this email adds up every drop, so it says none.

Since 2026-12-30 a blocked account gets no reminder email, and a drop an admin locked is not counted in one (`Technical/Admin_Block_And_Drop_Locks.md`).

## When it runs

**Monday and Friday at 19:00 on each shopper's own clock, in hourly packages, since 2026-12-26** (Maxim: *"2 times a week instead including friday"*). Monday, Wednesday and Friday from 2026-12-12 to then (Maxim: *"the reminders should always be sent friday night i think most of families go to costco in the weekend"*, *"we can do monday, wednesday, friday instead"*, then for the cap: *"send one per timezone one hour later continue the same timezone if still missing then go for the timezone to the west of canada to respect the timezone timing always and no limit per evening, check zoho limitations so you can do the best without getting blocked"*). `server.js` calls the job every hour at :05, plus once 8 minutes after boot. A scheduled run goes ahead only when:

1. `DROP_REMINDER_EMAILS_ENABLED` is not off;
2. at least one Canadian time zone is at its send time: a send day **on that zone's clock** (`DROP_REMINDER_EMAILS_DAYS` or `DROP_REMINDER_EMAILS_EXTRA_DATES`), from `DROP_REMINDER_EMAILS_HOUR` (19:00) to 22:59 there (`zonesDue`), never later at night;
3. this process won that UTC hour (`kv_state` `job:dropReminderEmails:sendSlot`), so two processes during a deploy never both send a package.

**One package an hour, every zone together.** A shopper's zone is their province's (`shared/trackingTime.timeZoneForProvince`; no province = Toronto). Each hourly run sends at most `DROP_REMINDER_EMAILS_MAX_PER_RUN` (100) emails, 3 s apart, to the shoppers whose zone is at its send time and who were not emailed yet on their own day (`kv_state` `job:dropReminderEmails:lastSentBySub`, one ISO time per shopper, pruned past 60 days). The order: the eastern zone first (St. John's, Atlantic, Eastern, Central, Mountain, Pacific), so a zone still missing shoppers is finished the next hour before the zone to its west starts; inside a zone, whoever was emailed longest ago first (never emailed = first), then the largest total waiting. No limit per evening: each zone gets one package per hour of its 4-hour window, so up to 400 per zone per send day at 100 a package.

**Why 100, not 200 (Zoho, read 2026-12-12 at zoho.com/mail/help/adminconsole/rates-and-limits.html, "Last updated: November 2, 2026"):** outside sending is *"50-500 emails/hour"*, a *"Dynamic limit based on sender reputation, recipient engagement, and contact quality"*, on a *rolling hour*; bulk sending is *"Not supported"*; going over means the mailbox *"cannot send new messages for up to 1 hour"*, which would also block support replies from support@. 59 in one run went through on 2026-12-12; 200 an hour is not guaranteed. A refusal that says the mailbox hit its limit (`isMailboxLimit`: "sending limit", "quota exceeded", "unusual sending", "outgoing blocked", …) stops the package (`stopped: mailbox_limit`); the rest go in the next hour. Raise the cap only after a few send days with no `mailbox_limit` stop, or move bulk mail off the support mailbox.

A run that sent nothing it had to send (query failed, no mailbox, every email refused) gives its hour back (`<hour>:failed`), so a check later in that hour (a boot) may retry; the next hour is a new package anyway.

## Settings (Admin › Config, category *notifications*; no deploy)

| Key | Default | Meaning |
|---|---|---|
| `DROP_REMINDER_EMAILS_ENABLED` | `true` | Kill switch for the schedule. A manual run still works. |
| `DROP_REMINDER_EMAILS_SEND` | **`false`** | **HOLD.** While false, every run (scheduled or manual) only prepares the list and the recap and sends nothing. Turn it on only after approving the list. |
| `DROP_REMINDER_EMAILS_DAYS` | `["mon","fri"]` | Send days, on each shopper's own clock. Weekday names; none valid falls back to Monday, Friday. |
| `DROP_REMINDER_EMAILS_HOUR` | `19` | Send hour on each shopper's own clock (0 to 23). A zone's packages go until 3 hours after it there. |
| `DROP_REMINDER_EMAILS_EXTRA_DATES` | `[]` | One-off send days (`"YYYY-MM-DD"`, on each shopper's own clock), e.g. before a holiday. A past date does nothing; leave it or empty it. 2026-12-12 was the first. |
| `DROP_REMINDER_EMAILS_INTERVAL_DAYS` | `3` | **Not read since 2026-12-12** (it was the days between runs). |
| `DROP_REMINDER_EMAILS_INACTIVE_DAYS` | `3` | "Not opened for more than N days". |
| `DROP_REMINDER_EMAILS_MAX_PER_RUN` | `100` | The size of one hourly package, all zones together (Zoho: 50-500 an hour, reputation-based). |
| `DROP_REMINDER_RECAP_TO` | `maxim.lucas@viacesi.fr` | Where the owner's recap goes after every real send run. Blank or not an address = no recap. |

Remember `app_config` outranks `defaults.js`: once a row exists, changing the code default does nothing. Change the row.

## The owner's recap after each run (2026-11-15)

Since 2026-12-12 (hourly packages): one recap per package that had someone to email, or a failure or a stop. "Nobody to email" (nobody waiting in any zone) goes once a Toronto day, never once an hour.

After every **real send run** (scheduled or forced; never a preview, a test or a skipped run) the job emails one recap to `DROP_REMINDER_RECAP_TO`, over the same transport the run used (Resend on the server).

- **Totals:** shoppers emailed of planned, failed, total to claim, average, largest, last-day count, pay-as-you-go vs subscribers, negative-credit count, shoppers not seen in the inactive window, held for the next run, why others were not emailed.
- **One line per shopper:** name, amount, days left, credits (pay-as-you-go) or plan and status, last seen (UTC).
- **An empty run still sends it.** Silence would mean the job did not run.
- **A run with a failure or a stop** is subject-prefixed `CHECK:` and lists the errors.
- **No mail transport = no recap** (the ops alert covers that case).
- **Best effort:** if the recap cannot be sent, the run and the ledger are unaffected and `result.recap = {sent:false, error}`.

Code: `lib/dropReminderRecap.js` (pure), `sendRecap` in `jobs/dropReminderEmails.js`, `recapProfiles` in `repos/dropReminderEmailRepo.js`. Pinned in `backend/tests/dropReminderEmails.test.js`.

## Approve, then send (the first run)

1. **Preview the list** (nothing is sent):
   - `GET /api/admin/drop-reminder-emails/preview` (admin token): every shopper with their address, language, reasons, count, total, earliest end, missed total, and the shoppers *not* emailed with why (`already_emailed`, `nothing_open`, `no_email`).
   - One shopper's email as it will look: `GET /api/admin/drop-reminder-emails/preview?sub=<sub>&format=html`.
   - Or from a terminal: `railway run -e production node scripts/runJobNow.js dropReminderEmails` prints the list and writes every email as `.html` / `.txt` + `manifest.json` into `backend/data/support-emails/drop-reminders-<date>/` (gitignored).
2. **Test**: `POST /api/admin/jobs/dropReminderEmails/run {"testTo":"you@…"}` or `runJobNow.js dropReminderEmails --test-to you@…`. Every email goes to that address, subject `[TEST → shopper]`. Nothing is recorded.
3. **Approve**: set `DROP_REMINDER_EMAILS_SEND = true` in Admin › Config. From then on every run sends: the next scheduled one, or now with `POST /api/admin/jobs/dropReminderEmails/run {}` (202, runs in the background; the outcome is in `GET /api/admin/drop-reminder-emails/last`).

The terminal `--send` is refused while the switch is off, unless `--i-approved` is passed too.

## Running jobs by hand

| What | Admin API (admin token) | Terminal (`railway run -e <env>` from `backend/`) |
|---|---|---|
| Reminder email, preview | `POST /api/admin/jobs/dropReminderEmails/run {"dryRun":true}` | `node scripts/runJobNow.js dropReminderEmails` |
| Reminder email, test | `… {"testTo":"you@…"}` | `… dropReminderEmails --test-to you@…` |
| Reminder email, send now | `… {}` (honours the hold) | `… dropReminderEmails --send` |
| One shopper | `… {"only":["<sub>"]}` | `… --only <sub>` |
| Savings harvest, all enabled sources | `POST /api/admin/jobs/harvestSavings/run` | `node scripts/runJobNow.js harvestSavings` |
| Catalogue harvest, all enabled sources | `POST /api/admin/jobs/harvestCatalog/run` | `node scripts/runJobNow.js harvestCatalog` |
| One harvest source | `POST /api/admin/savings/sources/<code>/run`, `POST /api/admin/catalog/sources/<code>/run` (existing) | `… harvestSavings --source <code>` |

A forced reminder run skips the switch, the send days and hours and the slot, but **never the hold**, and never touches the day's slot. The harvest endpoints answer 202 at once with `started` and `running` (skipped because a run is in progress); the run rows are in the usual run history. The terminal harvest runs in that process and waits.

## SMTP on the server (one-time)

The server now sends mail, so `nodemailer` moved to `dependencies` and the Railway service needs the Zoho settings. They used to live only in `backend/.env`:

| Variable | Value |
|---|---|
| `SUPPORT_SMTP_PASS` | **Required.** The Zoho app-specific password for support@priceback.ca. |
| `SUPPORT_SMTP_HOST` | `smtp.zohocloud.ca` if the account is in Zoho's Canadian data centre (whatever Zoho Mail › Settings › Mail Accounts › SMTP shows). Default `smtp.zoho.com`. |
| `SUPPORT_SMTP_PORT`, `SUPPORT_SMTP_USER`, `SUPPORT_FROM_NAME` | Optional; defaults 465, support@priceback.ca, "PriceBack Support". |

Without the password a sending run fails with `SMTP_NOT_CONFIGURED`, sends nothing and records nothing. A preview needs no SMTP.

**Apple private relay** (`…@privaterelay.appleid.com`): delivered because support@priceback.ca is registered for *Sign in with Apple for Email Communication* on the Prosoft Inc team. The preview marks these `appleRelay`.

## Deploying it (backend hotfix)

1. Apply `0047_price_drop_reminder_emails.sql` to **prod by hand**, then insert its drizzle ledger row (prod's ledger is hand-maintained). New table only, additive, idempotent. No live build reads it.
2. Set `SUPPORT_SMTP_PASS` (and the host) on the production Railway service.
3. Deploy. `DROP_REMINDER_EMAILS_SEND` is false, so the first runs only preview.
4. Preview → test → approve → send, as above.

**Old app builds:** unaffected. No existing route, request or response changes. The new routes are admin-only, and the email is sent by the server.


## Running it from a PC with Avast (2026-11-08)

Avast's mail shield intercepts SMTP, so port 465 fails with `unable to verify the first certificate`. Port 587 re-signs with the Avast root, which Windows trusts: `SUPPORT_SMTP_PORT=587 NODE_OPTIONS=--use-system-ca railway run -e production node scripts/runJobNow.js …`. Verification stays on. From Railway itself none of this applies. A connection can also drop mid-batch ("Connection closed unexpectedly"): that one is not recorded, so re-running picks it up.

## First send (2026-11-08)

17 shoppers, $147.50, sent by hand from `runJobNow.js --send --i-approved` (switch still off) with the vague copy. All 17 accepted by Zoho and recorded in `price_drop_reminder_emails`; a re-preview showed `already_emailed 17`. The 10 push-reachable shoppers were then added to the rule (see Who gets an email).


## 🔴 The production server cannot send (found 2026-11-08)

The first run through the production pipeline (`POST /api/admin/jobs/dropReminderEmails/run {}`, switch on, `SUPPORT_SMTP_PASS` set) listed the right 10 shoppers and then failed on the mail step: **`[DropReminderEmails] manual run failed: Connection timeout`**. Nothing was sent or recorded (a re-preview still showed the 10). The same code and password send fine from a PC (port 587), so it is the server's route to Zoho. **Cause not yet verified**; the likely one is that Railway blocks outbound SMTP on this plan (Railway documents SMTP as blocked below the Pro plan). Check that before anything else.

Consequence: the **automatic job cannot deliver by itself yet**. With `DROP_REMINDER_EMAILS_SEND = true` (turned on 2026-11-08) its next scheduled run (~Nov 11) would try, fail, send nothing, record nothing and log the error. Until fixed, send by hand from a PC: `SUPPORT_SMTP_PASS` is in `backend/.env`, so `node scripts/runJobNow.js dropReminderEmails --send` (add `SUPPORT_SMTP_PORT=587 NODE_OPTIONS=--use-system-ca` behind Avast). Fix options: Railway Pro (SMTP allowed), or send through an HTTP mail API (the server already has Resend for other mail; Zoho also has an HTTP API).

## Second send (2026-11-08)

After #552 (push-reachable shoppers always included) the 10 shoppers who had been skipped were sent by hand: 10 sent, 0 failed, $66.50. Ledger: 27 emailed in all. `DROP_REMINDER_EMAILS_SEND` was left **on** by Maxim's choice (it is the `app_config` row, not an env var, so Admin › Config still controls it).

## The failed run of 2026-12-12 and the new schedule

The 14:00 Toronto run failed: *column l.product_id does not exist*. #902 (2026-12-10) gave the saving-end join's observed-end subquery the alias `l`, which shadowed the caller's `l` (`FROM lines l`) in `dropReminderEmailRepo.candidateRows`, `priceDropRepo.pendingClaimRows` and `unreachableDropRows`. The same error was swallowed by `priceDropNotifier._waitingBySub`, so every drop push from 2026-12-10 to the fix went out without its "N more claims waiting". Fixed in Priceback #917 (every name the shared fragments declare starts with `se_`; `savingEndsJoinAliases.test.js` needs no database and fails on a name a caller could use). The same PR moved the email to Monday, Wednesday and Friday at 19:00 Toronto, everyone with a drop waiting, and sent 2026-12-12's reminders that evening through `DROP_REMINDER_EMAILS_EXTRA_DATES = ["2026-12-12"]`. **Sent 19:05–19:08 Toronto: 59 planned, 59 sent, 0 failed** (the hourly check, 180 s; Railway log `[DropReminderEmails] send: 59 planned, 59 sent, 0 failed`), owner recap sent. The ledger gained 41 drops never emailed before, for 16 of them: the other shoppers were reminded of drops named in an earlier email, the new rule. Bugs_Common_Fixes: *A shared SQL fragment's alias shadowed its caller's*.
