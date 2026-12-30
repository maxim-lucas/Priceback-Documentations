# Admin drop unlock — design

Date: 2026-12-19 · Owner decisions: Maxim (this session) · Status: approved 2026-12-19

> **Since 2026-12-30** the table, the routes and the buttons are the ones of `Admin_Block_And_Drop_Locks.md`: the table `drop_unlocks` below is gone, one
> press unlocks and notifies, a shopper can have several unlocked drops at a time, and any drop can be locked. The intent, the suggestion rule and the message
> below still hold.

## Intent

A free shopper whose balance went below zero has their charged drops LOCKED: the app hides them until a
payment brings the balance back to zero or more (`priceDropQueueRepo.releasedForUser` →
`chargedIntoNegative`). Some of these shoppers have never paid, so they have never seen PriceBack work.

The admin hand-picks ONE locked drop and unlocks it as a special treatment. The shopper sees that drop,
claims it at the store, and the money they get back can pay for their first purchase in the app. Every
other drop stays locked until they pay. This is a conversion tool used by hand, not an automatic rule.

## Goals

- From an account, on both the web admin (Priceback-Admin, Accounts) and the mobile admin desk
  (`AdminAccountDetailScreen`): list the shopper's locked drops, suggest the best one to gift, unlock it.
- After unlocking, show a notification draft (EN or FR-CA, the shopper's language). The admin can edit
  it and must press Send. Nothing reaches the shopper until then.
- ~~One unlocked drop per shopper AT A TIME~~ (until 2026-12-30, then several, Maxim): a new unlock is allowed only once the previous one
  is claimed, past its claim window or saving end, or re-locked by an admin.

## Non-goals

- No change to the balance, the ledger or the commission. The shopper keeps the negative balance and
  the charge stands (Maxim: "he still keeps the negative balance always, just one drop is bypassed").
- No automatic or bulk unlocking. No app build: installed builds already show any line the server
  sends with `chargedIntoNegative: false`.

## Anti-goals (a failure even if it works)

- Unlocking more than the admin chose: another line, more units, or every drop (as a credit grant would).
- A shopper hearing about an unlock the admin never approved, or getting the push twice.
- Copy that reads as a "free trial" (App Store 3.1.2(c), memory `subscription-copy-no-free-period`;
  HQ rule: monthly price only, no trial wording).

## Approaches (Maxim picked A)

- **A. New table `priceback.drop_unlocks` (picked).** One row per unlocked line. The lock check adds
  "and this line has no live unlock". The ledger is never touched. Gives an audit trail, makes the
  one-at-a-time rule simple, and is undone by marking the row revoked.
- B. An `unlocked_at` column on `receipt_items`. Less code, but it mixes an admin gift into receipt
  data, and records neither who did it nor whether the shopper was told.
- C. A zero-credit marker row in `credit_ledger`. No migration, but it puts a non-money event in the
  money ledger, which reconciliation and the shopper's history would have to filter out.

## Design

### Data (one migration, its file + journal entry; the deploy schema stays frozen)

`priceback.drop_unlocks`:
`id`, `user_sub` (FK users), `receipt_item_id` (FK receipt_items), `unlocked_by` (admin sub),
`created_at`, `revoked_at`, `revoked_by`, `notified_at`, `notification_title`, `notification_body`
(the text actually sent). A partial unique index on `(user_sub) WHERE revoked_at IS NULL` is a
backstop. The one-at-a-time rule itself is enforced in the repo, because "previous one is finished"
depends on claim, window and saving end.

### Lock check

`releasedForUser`: `chargedIntoNegative` becomes `… AND NOT EXISTS (live unlock for ri.id)`. Nothing
else changes, so a missing table must fail toward LOCKED: the same query without the clause, with a
logged warning. The bootstrap stays fail-soft.

### Backend (admin-only, same auth as the other `/api/admin/users/:sub/*` routes)

- `GET  /api/admin/users/:sub/locked-drops`: locked lines (product, receipt date, qty, paid, drop
  price, saving, claim-by), the current unlock if any, `suggestedItemId`, and a `sameProductLines`
  count per line.
- `POST /api/admin/users/:sub/locked-drops/:itemId/unlock`: refused if a live unlock is still open,
  or if the line is not locked, is claimed, or is past its window or saving end. Returns the
  notification draft in the shopper's language.
- `POST /api/admin/users/:sub/drop-unlocks/:id/notify` `{ title, body }`: sends once (refused if
  `notified_at` is set) and stores the text sent.
- `POST /api/admin/users/:sub/drop-unlocks/:id/revoke`: re-locks, allowed until the line is claimed.

### Suggestion rule (admin can still pick any locked line)

Eligible only: an open line, inside its claim window, saving not ended. Order: quantity 1 first →
saving closest to $5 → latest saving end / newest receipt. A warning when other open lines of the
same product exist on the same receipt ("the desk agent may adjust all N").

### Notification

A push through the existing Expo sender. Data reuses the `verified_price_drop` shape (`receiptId`,
`position`), so every installed build opens the receipt on that line. New `pushI18n` keys EN + FR.
The default draft (editable):

- EN title: "🎁 We unlocked a price drop for you"
- EN body: "As a special thank-you, we unlocked your {product} drop: you can get {savings} back at
  Costco until {date}. Enough to cover your first month of PriceBack. Your other drops unlock when you
  subscribe."
- FR title: "🎁 On a débloqué une baisse de prix pour vous"
- FR body: "Pour vous remercier, on a débloqué votre baisse sur {product} : récupérez {savings} chez
  Costco d'ici le {date}. Assez pour couvrir votre premier mois de PriceBack. Vos autres baisses se
  débloquent avec l'abonnement."

**Copy decision (Maxim, 2026-12-19):** the text is kept as written. The push is sent by hand and
rarely, so it is not gated on marketing consent. If a rule forbids a word, reword it to say the same
thing in allowed words (no "trial", no "free" period).

### Admin UI

Web: a "Locked drops" panel on the account page, with the suggested row pinned and tagged. Unlock →
confirm → draft editor (title + body, EN/FR shown as the shopper will get it) → Send. Re-lock is on
the live row. Mobile desk: the same on `AdminAccountDetailScreen`. Every label is in EN and FR (i18n,
no missing keys).

### Also in this change: OCR quota shown separately (Maxim, 2026-12-19)

`OCR_MONTHLY_LIMIT` was raised to 5,000 on prod for December (it was 1,000, Google's free tier). New
setting `OCR_FREE_TIER` (1,000). Admin · Quotas on web and mobile shows the free reads used against
1,000, the paid reads past it with ≈ US$ cost, and the soft line and ceiling on their own line.

## Constraints

Full-coverage tests in the same commit, coverage at least the floor. The migration is applied to prod
and merged (standing rule), and the backend merge waits for `deploy.safe`. The admin web deploys to
Cloudflare on merge. No regression: the lock change is additive, so without an unlock every lock is
exactly as today (tested both ways).

## Left to the builder

Exact SQL for eligibility (reuse `isItemClaimable`, `savingEndsJoin`, `trackingWindow`), the component
layout, the migration number.

## First use

The first unlock is a test on one shopper's account, approved by Maxim step by step: the line, the
text, then the send. Account details stay out of this public repo.
