# Block an account, lock a price drop

Built 2026-12-30 (Priceback #1011, Priceback-Admin #65). It replaces the data part of `Admin_Drop_Unlock_Design.md` (2026-12-19).

Maxim:
- 2026-12-29: *"if the process to unlock drops can be optimized and the database concept simplified and integrate the same logic in the reverse, meaning
  locking any price drops for a user and also locking the receipt scan if below 0 credit for any user by a button"*
- 2026-12-30: *"the lock should be a button, so i can block anyone abusing the app"*; *"the concept behing letting users scans when below 0 is to let them
  convert on the long run not abuse the app"*

## The buttons (admin.priceback.ca, Accounts)

| Button | Where | What it does |
|---|---|---|
| **Block** / ✓ Blocked · unblock | The account's header, first action button | No free scan below 0, no price drop shown, none announced, none charged |
| **Lock** (one drop) | Drops tab, on the drop's line | The shopper no longer sees this drop, whatever their balance. Nothing is sent |
| **Unlock** (one drop) | Same place | The shopper sees this drop, whatever their balance. *Unlock and notify* sends the message in the same press |

Accounts has a **Blocked** filter, and the word on the account's line.

**To find accounts worth a look:** Accounts, filters *Below 0 credits* and *Never paid*, sorted by Receipts.

## What a blocked account still has

| | Blocked | Not blocked |
|---|---|---|
| Scan a receipt its credits pay for | yes | yes |
| Free scan below 0 | **no** | up to `SCAN_BELOW_ZERO_DAILY_LIMIT` in 24 h |
| Price drops in the app | **none** | the balance decides |
| Messages about price drops: alert, reminders, emails, daily digest, monthly recap | **none** | by its own switches |
| "Scan your receipt" reminders | **none** | by its own switches |
| Credits charged for a drop | **never** | once for each drop |
| Its account, receipts, price search, shopping list, friends' invites, price tags, restock alerts, new stores, update messages | yes | yes |

The free scans below 0 stay for everyone else: the block is a button on one account, not a new rule for all.

**What ends a block:** the same button, or a payment: credits bought, or any plan (a free trial or a partner's plan included). A payment also opens the
drops an admin had locked. Nothing else does: not credits given by an admin, not a referral or price-tag reward, not a purchase in a store's test mode.

**After it,** the next price search finds the drops of that time that can still be claimed. They follow the normal path: approval, charge, alert.

**Who cannot be blocked:** an account with a plan in force, the admin's own account, the account Apple and Google test the app with.

## One drop unlocked at a time

Unchanged since 2026-12-19. New: unlocking another drop locks the first one again, and the panel names it before the press. Before, the admin had to
re-lock it by hand.

A lock never changes a balance or the credit history. A drop already claimed cannot be locked. With a plan in force the shopper's drops cannot be locked.

## Where each rule lives

| Rule | Place |
|---|---|
| Is it blocked, and which messages are held | `backend/lib/accountBlock.js` (`isBlocked`, `HELD`) |
| May this message go to this account | `backend/lib/accountReach.js` `mayContact(row, purpose, { category })` |
| The admin's word on one line | `backend/lib/dropAccess.js`, `backend/repos/dropAccessRepo.js` |
| Drops found by a search, without the held ones | `dropAccessRepo.withoutWithheld` |
| A payment lifts the block | `dropAccessRepo.liftForPayment`, inside the write that records the payment |
| What the desk offers on a line | Priceback-Admin `src/lib/accountDrops.ts` (`actionOf`), `src/lib/dropAccess.ts` |

**When you add something:**
- A new query that finds drops to tell a shopper about passes its rows through `withoutWithheld`.
- A new message about price drops goes in `HELD`.
- A new place that records a payment calls `liftForPayment`.

## Data (migrations 0102 and 0103)

- `users.blocked_at`: when the account was blocked. Empty = not blocked.
- `drop_access`: one row for each receipt line an admin decided on. `locked` true = hidden, false = shown; no row = the balance decides. `notified_at`: when
  the unlock's message left. Who pressed the button is in the admin audit log.
- `drop_unlocks` (ten columns, one row for each press) is gone. Its live rows were copied first; the whole table is kept in
  `backup.drop_unlocks_20261230` on production.

## Routes (admin only)

| Route | Note |
|---|---|
| `POST /api/admin/users/:sub/block` `{ blocked }` | 409 `SUBSCRIBER` when a plan is in force |
| `GET /api/admin/users/:sub/locked-drops` | Each line says what hides it: `lock` = `account`, `admin`, `balance`, or empty when shown |
| `POST …/locked-drops/:itemId/lock` | 409 `CLAIMED`, `SUBSCRIBER` |
| `POST …/locked-drops/:itemId/unlock` | Optional `replace: true`, and `title` + `body` to notify in the same press. 409 `UNLOCK_ACTIVE`, `ACCOUNT_BLOCKED`, `NOT_LOCKED`, `NOT_ELIGIBLE` |
| `POST …/drop-unlocks/:id/notify`, `…/revoke` | Kept for the desk of installed builds. The id is the line's |

## On the phone

No new build is needed. A blocked shopper gets the refusal the app already shows when credits run out, before the photo is read, and an empty list of
drops. The app's own admin desk keeps its unlock screen. It has no Block button: the web desk does.

A hidden drop must not be readable in what the server sends either. The credit history sent to the phone no longer names the line or the product of a
drop's charge (Bugs #446).
