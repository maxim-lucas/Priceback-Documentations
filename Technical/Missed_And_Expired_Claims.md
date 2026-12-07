# Missed and expired claims: the four outcomes of a drop

**Status:** built 2026-12-07 (Priceback #887). The server side ships with the next backend
deploy, with no migration. The app side ships with the next build (3.6.9+).

## The rules (Maxim, 2026-12-07)

> *Missed claim: a claim that missed the saving window while its receipt is still in the policy window (30 days for
> Costco and Best Buy). It can still go on sale again and be re-notified.*
>
> *Expired claim: a missed claim whose receipt has expired. It can never be claimed again and is no longer watched.*

Every drop PriceBack tells a shopper about ends in exactly one of four outcomes:

| Outcome (code) | When | Watched? | Counted as |
| --- | --- | --- | --- |
| **To claim** (`to_claim`) | the saving runs and the receipt's window is open | yes | still to claim |
| **Claimed** (`claimed`) | the shopper tapped Claim **while it could be claimed** | no, final | claimed money |
| **Missed** (`missed`) | the saving ended before the shopper claimed it; the receipt is still in its window | yes: a saving that comes back re-notifies (the re-drop, `Missed_Savings_And_Redrops.md`) | missed |
| **Expired** (`expired`) | a missed drop whose receipt's window has closed | no, final | missed |

A line with no drop is *watching* inside its window and *closed* after it.

**A claim made too late is not claimed money.** "In time" is the drop's own deadline (`Claim_Deadline_Per_Item.md`):
before the day after the saving the shopper was told ended, and before the receipt's window closed (purchase + N,
exclusive), on the owner's province day. A later tap is a missed or expired drop.

**Claim is offered only on a drop to claim.** A missed drop has no Claim button until its saving comes back. An
expired drop never has one.

**Every told drop is in the savings total, said apart.** The hero's *Savings found* is claimed + still to claim +
missed (expired included) + the official savings that ended before PriceBack could tell the shopper
(`missedDropsRepo`). Each part has its own line. The missed part is in small red text, so the total is never read as
money claimed.

## Why (the Sherry case, 2026-12-07)

Sherry bought at Costco on Nov 5 (the window closes on Dec 5). Two drops:

- **$6, line 6331.** Told a saving that ended **Nov 18**. She tapped Claim on **Dec 3**: the button was still there,
  because the phone keeps `priceDrop.detected` on a line it stops checking. Costco refused the refund, and the app
  said *Claimed*.
- **$7, line 6342.** Never claimed. On **Dec 5** the server's sweep (`autoClaimExpiredDrops`, Maxim 2026-10-17: *"a
  claimed price drop and expired price drop should be flagged claimed so the hero card shows it as saved"*) marked
  it claimed, `claim_source = 'expired'`. Every app build showed *Claimed +$7*.

Both were counted in her savings as claimed money ($13). She told support that the app said claimed and she never
got the money.

### How big it was (production, 2026-12-07, read-only)

| Claimed lines | Count | Amount | Shoppers |
| --- | --- | --- | --- |
| All `claimed_at` set | 309 | $2,399.18 | |
| Written by the sweep (`claim_source = 'expired'`) | **234** | **$1,181.96** | 90 |
| Tapped by the shopper | 72 | $1,210.22 | 40 |
| No source (pre-0027) | 3 | $7.00 | 1 |
| Tapped after the told saving ended | 145 | $641.00 | 71 |

Of the 145 taps after the saving ended, 140 came after the receipt's window had closed too. Three in four "claimed"
lines were money nobody had claimed.

## What changed

### One rule

- **`shared/claimOutcome.js` → `claimedInTime({ claimedDay, purchaseDate, adjustmentDays, savingEnds, source })`**.
  It runs `shared/claimDeadline` on the claim's day. The sweep's source `expired` is never in time. Anything that
  cannot prove a claim late counts it in time: no claim day, no purchase date, or a told end before the purchase
  (treated as unknown, like the deadline does). Mirrored into `backend/shared`.
- **SQL twin: `backend/lib/claimOutcomeSql.js` → `claimedInTimeSql`**, pinned to the JS rule case by case by
  `backend/tests/claimOutcomeSql.test.js`. The claim's day is `claimed_at` on the owner's province zone
  (`receiptsRepo._ownerZoneSql`).
- **The phone: `src/services/productStatus.js`**
  - `lineOutcome(receipt, item)`: the four outcomes, plus watching and closed.
  - `isClaimedInTime(receipt, item)`: the phone's call of the shared rule, using the told end (`toldSavingEnds`,
    else the phone's own record) and the claim source.
  - `savingsByOutcome(receipts, year)`: every told drop summed once by outcome, plus the late-claimed part.
  - `productChip`, `isMissedLine` and `missedSavingsInYear` are built on these. The chips did not change: a late claim
    now sits under *Missed or expired*, not *Claimed*.

### Server (additive, safe for every installed build)

- `GET /api/me/bootstrap` → `savings` gains `claimedInTime`, `claimedInTimeCount`, `claimedLate` and
  `claimedLateCount` (`receiptsRepo.savingsSummary`). `totalClaimed` and `claimedCount` keep their meaning (every
  claimed line) for the builds that read them.
- Every receipt line gains `claimSource` (`shopper` | `expired` | null). Older builds ignore it.
- **The sweep is retired.** `autoClaimExpiredDrops`, its ops flag `AUTO_CLAIM_EXPIRED_DROPS` and its test are gone.
  The receipt-status job returns `dropsClaimed: 0` for the admin screens that read it. No row is rewritten: the 234
  existing sweep rows stay in the database and new builds read them as expired.
- The admin's shopper preview passes the same two figures, so the preview's hero reads like the shopper's.

### App (3.6.9+)

- **Claim only on a drop to claim.** On the Detail screen, *Mark claimed* and the item's *Claim +$x* show only for
  `isActiveDropLine`, and both handlers refuse otherwise. *How to claim* stays.
- **A late claim reads Missed or Expired.** The *Refund claimed* banner and the *Claimed +$x* chip are for claims made
  in time. A claim after the saving ended keeps its chip *Expired · saving ended {date}*. Any other late claim (after
  the window, or the sweep's) reads *Missed $x · not claimed in time* or *Expired $x · not claimed in time*.
- **Purchases:** the badge says *Missed $x* (can come back) or *Expired $x* (never), with the told amount
  (`toldSavings`). Late claims are listed in the Missed drops view.
- **Totals:** `getStatsAndReceipts().totalSavings` and `getTotalSavings` sum claims made in time only. The server's
  `claimedInTime` wins when it is higher (a fresh device). `lateSavings` is the late part (phone or server, the
  higher).
- **The hero's second page (Savings found)** now uses the *To claim* page's design: the lime caps, the 42 pt amount
  with the lime `$` and cents, then one line per part with its icon (*$x claimed · +$y this month*, *$z still to
  claim*), the missed drops in small red text (`#fca5a5`, a tap opens the Missed drops view), and *Spent in {year}* on
  the card's foot. The first page's missed line uses the same red text.

### Labels (EN / FR)

| Key | EN | FR |
| --- | --- | --- |
| `home.heroClaimedLine` | ${amount} claimed | {amount} $ réclamés |
| `home.heroClaimedMonth` | +${amount} this month | +{amount} $ ce mois-ci |
| `home.heroPendingLine` | ${amount} still to claim | {amount} $ encore à réclamer |
| `home.heroMissedLine` | ${missed} missed · not claimed in time | {missed} $ manqués · non réclamés à temps |
| `badge.expiredAmount` | Expired ${amount} | Expirée {amount} $ |
| `detail.missedNotClaimed` | Missed ${amount} · not claimed in time | Manquée {amount} $ · non réclamée à temps |
| `detail.expiredNotClaimed` | Expired ${amount} · not claimed in time | Expirée {amount} $ · non réclamée à temps |

Removed (no longer used): `home.foundIncludesBoth`, `home.foundIncludesPending`, `home.foundIncludesMissed`,
`home.savedThisMonth`, `home.heroMissed`.

## Old builds

| Build | What it shows after the backend deploy |
| --- | --- |
| 3.6.8 and older | No change for existing rows: `totalClaimed` and `claimed_at` are untouched, so a swept line still reads *Claimed*. No new swept lines appear: an expired drop stays unclaimed, and builds since 2026-11-17 count it in the hero as missed. |
| 3.6.9+ | The rules above, for old rows and new. |

No route, field or status code changed meaning. The claim route still accepts a late tap from an old build; the new
figures count it as late.

## Not in this change (open)

1. **The claims export** (`exportService.collectClaimsForRange`) still lists every claimed line, late ones included.
   Its test fixtures claim months after the purchase, so it needs its own change.
2. **A late claim in its window is not re-watched.** A claim ends the watch, and the server treats a claimed line as
   final, so an old build's late tap cannot be re-notified. New builds cannot make such a tap.
3. **The receipt lifecycle** (`receiptsRepo.lifecycleCodeSql`, `recomputeOverduePolicyStatuses`) still files a closed
   receipt with a surviving claimed line under *claimed*, swept lines included. The admin desk's receipt filter reads
   it.
4. **Un-claiming the 234 swept rows in the database** (clearing `claimed_at` where `claim_source = 'expired'`) would
   fix old builds too. It is a production data change, so it waits for Maxim.

## Files

`shared/claimOutcome.js`, `backend/lib/claimOutcomeSql.js`, `backend/repos/receiptsRepo.js` (`savingsSummary`,
`_ownerZoneSql`, the item's `claimSource`; `autoClaimExpiredDrops` removed), `backend/server.js`
(`_runReceiptStatusUpkeep`), `backend/config/defaults.js`, `backend/lib/shopperPreview.js`,
`src/services/productStatus.js`, `src/services/storageService.js`, `src/services/syncService.js`,
`src/services/adminShopperPreview.js`, `src/screens/HomeScreen.js`, `src/screens/DetailScreen.js`,
`src/screens/ReceiptsScreen.js`, `src/components/index.js` (`StatusBadge` `expiredDrop`), `src/services/i18n.js`.

Tests: `__tests__/productStatus.test.js` (the four outcomes, both of Sherry's lines), `__tests__/homeHeroToClaim.test.js`
(the parts, the red line, a late and a swept claim), `__tests__/storageService.test.js`,
`backend/tests/claimOutcomeSql.test.js` (JS ⇔ SQL), `backend/tests/savingsSummaryDb.test.js` (a late claim),
`backend/tests/adminPriceJobsRoutesDb.test.js`.
