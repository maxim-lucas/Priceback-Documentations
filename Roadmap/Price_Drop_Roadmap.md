# Price-Drop Mechanism — Security, Coverage & Optimization Roadmap

The price-drop mechanism (verified-drop detection → credit commission at
detection → push notification → claim) is PriceBack's revenue engine: real
credits move automatically, so every gap is a financial-integrity risk. This
doc records what was hardened, and what remains — split by priority so the app
can go live on the **go-live set alone**.

Companion: recurring-bug details in `docs/Bugs_Common_Fixes.md` #87–#89.

---

## ✅ Go-live blockers — FIXED in this branch (`test/price-drop-hardening-and-coverage`)

| # | Issue | Severity | Fix | Proof |
|---|-------|----------|-----|-------|
| H1 | Top-up minted credits from an unverified `transactionId` | High | Verify against RevenueCat before crediting (Bugs #88) | `creditTopupSecurity.test.js` |
| H2 | Rule-of-N Sybil bypass (self-farm + credit-drain) | High | Count distinct device **owners**, anon collapses to one (Bugs #87) | `sybilVerificationDb.test.js` |
| M1 | No rate limiting on credit endpoints | Medium | `checkCreditRateLimit` on 6 routes (Bugs #89) | `creditRateLimit.test.js` |

Regression net added alongside: HTTP claim route (`claimRouteDb.test.js`),
push-failure billing isolation + `check-drops` + verified-stickiness
(`dropSweepResilienceDb.test.js`), mobile notification tap-routing +
tag-scans-ready (`notificationTapRouting.test.js`), claim-assistant logic
(`claimAssistantScreen.test.js`).

### Audit follow-up (2026-07-12, Bugs #90/#91) — residual holes in H1/M1 closed

A post-merge audit of the three fixes found and closed:

| # | Issue | Fix |
|---|-------|-----|
| H1a | One store transaction credited MANY accounts (RC restore/transfer re-homes the receipt; dedupe was per-user) | `recordTopupOnce` dedupe + advisory lock now GLOBAL on the transaction ref |
| H1b | Sandbox ($0 license-tester) purchases passed the REST check the webhook refuses | topup 402s on `is_sandbox`; `/subscription/sync` tier mapper skips sandbox-backed entitlements; `RC_ALLOW_SANDBOX=1` opts dev back in |
| M1a | `CREDIT_RATE_LIMITS` never swept → unauthenticated key-minting = slow OOM | enrolled in `sweepInMemoryState()` |
| M1b | obs-tag budget keyed on client-chosen `deviceId` → rotation minted fresh budgets | secondary per-IP budget (5× per-device max, rightmost XFF hop) |
| H2a | Latent: `'ref:'` contributor fallback made every NULL-`device_hash` row a distinct shopper (schema is nullable; only app-enforced) | all unattributable rows now collapse to `'anon'` in all three rule-of-N queries |

---

## 🟡 Should-fix soon — NOT go-live blocking

### 1. No drop-charge refund path
Deleting/soft-deleting a receipt item **after** a `price_drop_charge` strands the
debit — there is no compensating ledger entry, so the user keeps paying for a
drop they no longer hold. `creditsRepo` has `revokePriceTagCredit` for tag
rewards but nothing reverses a `price_drop_charge`.
**Direction:** add a `price_drop_refund` event type; on item soft-delete, if a
`price_drop_charge` exists for that item and the window hasn't lapsed, append a
compensating credit (idempotent on the same `drop:item:cents` ref).

### 2. No Expo receipt/ticket polling — dead tokens never reaped

> **Done on `main-test-features` (Priceback #458, merged 2026-10-20; production once
> that branch is promoted to `main`), except the chunk retry.** Both send sites read
> Expo's tickets (`lib/pushTickets`): only an accepted push counts as sent, and a
> `DeviceNotRegistered` ticket clears the token at once. A `*/15` cron
> (`lib/pushReceipts`) fetches the receipts of pushes at least 15 minutes old and clears
> the tokens they report dead. Saving a token also takes it off every other account.
> Still open: the one-shot retry of a failed chunk.

`priceDropNotifier` sends pushes but never polls Expo **receipts**, so
`DeviceNotRegistered` / invalid-token tickets are silently dropped and stale
`users.push_token` values accumulate (wasted sends, skewed "N shoppers" nothing
but noise). Failed send **chunks** are also not retried.
**Direction:** a post-send receipt-poll job that nulls `push_token` on
`DeviceNotRegistered`; optional one-shot retry of a failed chunk.

### 3. CI blind spot — every DB-backed drop test skips without `DATABASE_URL`
All drop/commission/claim/Sybil tests are `skip: !HAS_DB`. A CI runner without a
database reports **green while running none of them** — only the pure-math legs
actually execute. This is how a real regression could slip through.
**Direction:** either provision a test DB in CI (point `DATABASE_URL` at the DEV
Supabase / a disposable branch), or add an explicit guard test that **fails** CI
when the DB leg didn't run (asserts `HAS_DB` in the CI environment).

---

## 🟢 Future / nice-to-have

### Recheck Costco Canada's price adjustment policy — next by 2027-03-16 (quarterly)

Fresh food and prices that drop without a saving are not in Costco's written policy; the desks adjust a published
saving and refuse a fresh shelf price that simply went down. What we know, the shopper FAQ it backs (website + app),
the open question (milk, eggs, meat, bakery) and the recheck steps: [`Costco_Price_Adjustment_Policy_Recheck.md`](Costco_Price_Adjustment_Policy_Recheck.md).

- **Bind crowd ingest to authenticated / attested devices.** The anon-collapse
  in #87 neutralizes Sybil *consensus*, but `/api/observations/tag` + `/api/watch`
  still accept anonymous writes into the price pool. Binding ingest to an
  authenticated `sub` (or an attested device) would let anonymous contributions
  count toward N again *safely*, and close price-pool poisoning entirely.
  Related accepted residual: the shared `anon` bucket COUNTS as one contributor,
  so consensus really needs N−1 real accounts + any anonymous sighting — the
  bucket keeps signed-out shoppers' contributions useful, and the marginal cost
  reduction for an attacker is one Google account.
- **True concurrent-transaction test of the `recordNotified` election.** The
  single-sender billing race is proven only sequentially (the "second sweep"
  cases). A real two-connection concurrent test (as `creditLedgerAccuracy` does
  for tag credits) would lock in the advisory-lock guarantee.
- **Further coverage opportunities (lower leverage):**
  - Backend: `runDailyDigest` / `recentDropCountsByUser` soft-delete filtering;
    `unit_price`-null → `line_total/quantity` fallback (`priceDropRepo.js`).
  - Mobile: `registerBackgroundTask` body (SKU→name match, stale `priceDrop:null`
    clearing, `BackgroundFetchResult` mapping); claim-from-Detail/Home
    (`markItemClaimed` confirm → claimed banner); `getPrefs` merge for older
    installs missing granular keys; offline `checkPrice` synthetic-result path.

---

## ✅ Savings-only price drops ("Solution B") — BUILT 2026-10-26 (Monica confirmed twice)

> **Confirmed twice on 2026-10-26** (the request to check each receipt for the saving
> at its own warehouse — "if the receipt has not applied this saving as a TPD, flag it
> as a price drop" — and the explicit confirmation in the follow-up question), **with
> every resulting drop held for admin approval** (`SAVING_DROP_REVIEW_REQUIRED`, on by
> default even while `PRICE_DROP_REVIEW_REQUIRED` is off). How it works:
> `Technical/Savings-Harvest.md` § Savings-based price drops. The text below is the
> original design note, kept for the reasoning.
>
> Original rule: do not start this without two separate, explicit confirmations from
> Monica (2026-10-20). It changes how every price-drop amount, commission and claim is computed.

**Problem.** Some sources print only a *saving*, not a shelf price. The Québec Same-Day (sameday.costco.ca) weekly savings are the main case. Same-Day prices run above the warehouse shelf, so storing the Same-Day sale price as a price point gives wrong drop amounts. The detector today compares what the shopper paid (`receipt_items` unit price) with a stored price (`price_points.current_unit_price`, `priceDropRepo.findNotifiable`). It has no way to say "$200 off whatever you paid".

**What runs today (Solution A, Priceback #471).** A Same-Day saving becomes a warehouse price: the item's known warehouse regular minus the saving. The regular comes from the same province in the DB, else the upload's warehouse rows, else any province. A saving with no known regular waits in `pending_price_savings` (migration 0031) and is checked by hand. The weakness: the result is only as right as the regular we pick, and a regional regular that differs from the one used gives a slightly wrong amount.

**Solution B.** Store the saving itself and let detection apply it to each purchase:

- A saving row (a new table, or a price-point kind) holds the product, province, saving amount, and valid_from / valid_until. It holds no price.
- Detection: for a watched line bought **before** `valid_from` at the regular price, with the saving active and inside the line's claim window, `new_price = unit_paid - saving` and `drop = saving`. A line bought during the sale (already discounted, `unit_paid <= regular - saving`, or the receipt shows the TPD) is not a drop.
- Needs a reliable "bought at regular" test per line. Candidates: no instant-savings line on the receipt for that SKU, or `unit_paid >=` the province's known regular.
- Touches the money path: drop amount → commission at detection → push copy → claim assistant → Price-Drop Guarantee. Each needs tests, and the Rule-of-N / verified logic must treat a saving row as a verified source.
- Backward compatibility: old app builds read `newPrice` / `savings` from the drop payload. Keep those fields' meaning: `newPrice = unit_paid - saving`.

**When it is worth it.** When `pending_price_savings` keeps a large open backlog, or Solution A's derived prices disagree with scans often enough to matter.

---

## Landed on `main-test-features`, 2026-10-20 (production once that branch is promoted to `main`)

- **Unlimited's "Priority price checking (every 2 h)" runs** (Priceback #457). The plan
  sold it, but nothing read `priority_price_check`, so every buyer's drops waited for
  the daily sweep. A second scheduler now runs the user-scoped sweep every 2 hours for
  each shopper whose plan in force carries the key
  (`PRIORITY_PRICE_CHECK_INTERVAL_MINUTES`, kill switch `PRIORITY_PRICE_CHECK_ENABLED`).
  Review, the push switch and the charge rules are the daily sweep's own.
- **A trigger that lands mid-sweep is no longer lost** (Priceback #466, Bugs #336). A
  province or all-provinces trigger that the in-flight guard blocks makes the running
  sweep take another pass, up to three, then a follow-up run. A flyer import that lands
  behind an observation sweep no longer waits for the next trigger or the daily sweep.
- **Dead push tokens are cleared** (Priceback #458): see §2.

---

## Operational note (unchanged, tracked elsewhere)
Prod owes migrations per [[db-redesign-v2]] / [[db-provider-neon-test-supabase-prod]];
`REVENUECAT_SECRET_KEY` must stay set on prod for the #88 top-up verification to
credit (it currently is — see the recent prod-confirm commits). Empty
`ADMIN_USER_SUBS` = deny-all (verified), so the admin bypass is inert until
Maxim's sub is added.
