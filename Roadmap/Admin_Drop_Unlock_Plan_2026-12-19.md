# Admin drop unlock — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An admin unlocks one locked drop for a shopper (one at a time), then sends an approved push. Admin · Quotas shows Google's free OCR tier apart from the paid reads.

**Architecture:** A new `priceback.drop_unlocks` table. `priceDropQueueRepo.releasedForUser` treats a line with a live unlock as not `chargedIntoNegative`, so the bootstrap sends `locked: false` and installed apps show it. Four admin routes live in a new `backend/lib/dropUnlocks.js` service plus `backend/repos/dropUnlocksRepo.js`. The web desk (Priceback-Admin) and the mobile desk (`AdminAccountDetailScreen`) call them.

**Tech Stack:** Node/Express + drizzle (raw `sql`) on Supabase Postgres, `node --test`; React Native (Expo) jest; Priceback-Admin = Vite + React + TS, vitest, Cloudflare.

**Spec:** `Priceback-Documentations/Technical/Admin_Drop_Unlock_Design.md` (approved 2026-12-19)

Repos and branches: app `pb-unlock` worktree on `feat/admin-drop-unlock` (off `origin/main`). Admin web `Priceback-Admin` on a new
branch `feat/drop-unlock` (off `main`). Docs `docs-wt-unlock` on `docs/admin-drop-unlock`.

## Global Constraints

- Balance, `credit_ledger` and commissions are NEVER written by this feature.
- One live unlock per shopper. "Live" = `revoked_at IS NULL` AND the line is still unclaimed AND within its window AND its saving has not ended.
- Lock rule stays one definition: only `releasedForUser`'s `chargedIntoNegative` changes. If the unlocks table is missing, fail toward LOCKED.
- Additive backend only (old builds): no field removed or retyped. New response fields are optional.
- Migration `0097_drop_unlocks.sql` + journal entry. Re-check the number against `origin/main` before the PR (other sessions add migrations). Applied to prod before merge, with its drizzle ledger row. `backend/db/deploy/schema.sql` is never regenerated.
- Push: `data.type = "verified_price_drop"`, `receiptId`, `position`, `itemId`, `unlocked: true`, sent via `sendUserPush` (server.js). Sent only inside the shopper's sending hours (`priceDropNotifier` `_inWindow`/`_nextSend`, exported for this).
- Copy (Maxim): EN/FR text exactly as in the spec. Admin can edit before Send. No "trial" / "free" period words.
- Suggestion order: qty 1 first → |saving − 5.00| ascending → savingEnds latest (null last) → receipt newest.
- Admin times print on Toronto (`shared/displayTime` `adminDateTime`). Shopper dates in the push use `pushI18n.formatDay` on the shopper's language.
- Tests ship in the same commit; coverage ≥ floor; `npm run i18n:check` green.
- `OCR_FREE_TIER` default 1000 (`config/defaults.js`, category `rate_limits`).

## Review Focus

1. A second unlock while the first is still live → 409 `UNLOCK_ACTIVE`, naming the live one. Once the first is claimed, past its window or revoked → allowed. Tests are in Task 2.
2. Unlock on a line that is not locked (paid from a positive balance, claimed, another shopper's, expired) → 409/404, never a row. Test in Task 2.
3. Notify called twice (double-tap) → the second call is 409 `ALREADY_SENT`, one push only (conditional `UPDATE … WHERE notified_at IS NULL`). Test in Task 2.
4. The shopper subscribes or pays back to ≥ 0 after the unlock → everything is unlocked anyway, and the unlock row is harmless. Test in Task 1 (released list unchanged).
5. Outside the shopper's sending hours → 409 `OUTSIDE_SENDING_HOURS` with `nextSendAt`, and nothing sent. Test in Task 2.

---

### Task 0: Task log entry (no code)

- [ ] Read `Priceback-Documentations/Operations/Task_Log.md` and add the entry for this feature (standing rule), in `docs-wt-unlock`. Commit with the design.

### Task 1: Table + lock bypass

**Files:**
- Create: `backend/db/migrations/0097_drop_unlocks.sql`; Modify: `backend/db/migrations/meta/_journal.json` (idx 98, tag `0097_drop_unlocks`)
- Modify: `backend/db/schema.js` (export `dropUnlocks`)
- Modify: `backend/repos/priceDropQueueRepo.js` `releasedForUser`
- Test: `backend/tests/releasedDropsDb.test.js` (extend)

**Interfaces:**
- Produces: table `priceback.drop_unlocks(id bigserial pk, user_sub text not null references users(sub), receipt_item_id bigint not null references receipt_items(id), unlocked_by text not null, created_at timestamptz default now(), revoked_at timestamptz, revoked_by text, notified_at timestamptz, notification_title text, notification_body text)`, RLS enabled, index on `(receipt_item_id) WHERE revoked_at IS NULL`. No unique-per-user index: liveness depends on claim/window, so the repo enforces it under a per-user advisory lock.
- Produces: `releasedForUser` rows gain `purchaseDate` (ISO day) and `windowDays` (int). These are additive and used by Task 2's eligibility check.

- [ ] **Step 1: Failing tests** in `releasedDropsDb.test.js`:
  - `an unlocked line is not chargedIntoNegative while the others stay locked`: two lines charged into negative, one `drop_unlocks` row for line A → A `chargedIntoNegative === false`, B `=== true`, balance unchanged.
  - `a revoked unlock locks the line again`: set `revoked_at` → A `true`.
  - `rows carry purchaseDate and windowDays`.
- [ ] **Step 2:** `node --test tests/releasedDropsDb.test.js` → the new tests FAIL.
- [ ] **Step 3:** Write the migration (style of 0091: header comment, `IF NOT EXISTS`, statement breakpoints, RLS) and the `schema.js` table. In `releasedForUser`, add `AND NOT EXISTS (SELECT 1 FROM priceback.drop_unlocks du WHERE du.receipt_item_id = ri.id AND du.revoked_at IS NULL)` to the `chargedIntoNegative` EXISTS, and select `x.purchase_date`, `x.adj`. Wrap `run()`: on `42P01` naming `drop_unlocks`, log once and re-run the query without the clause (a module flag `_unlocksMissing`), so a missing table = locked as today.
- [ ] **Step 4:** Same command → PASS, plus `tests/lockedDropsDb.test.js` and `tests/shopperPreview*.test.js` still PASS.
- [ ] **Step 5:** Commit `feat(drops): drop_unlocks table; an unlocked line bypasses the lock (balance untouched)`.

### Task 2: Unlock service + admin routes

**Files:**
- Create: `backend/repos/dropUnlocksRepo.js`, `backend/lib/dropUnlocks.js`
- Modify: `backend/server.js` (4 routes beside `/api/admin/users/:sub/credits`), `backend/priceDropNotifier.js` (export `inSendWindow(now, provinceCode)` and `nextSendAt(now, provinceCode)` as thin wrappers over `_inWindow`/`_nextSend` with `_windowOpts()`), `backend/lib/pushI18n.js` (keys `dropUnlock.title`, `dropUnlock.body` in `en` and `fr`, text exactly as in the spec, vars `{product}`, `{savings}`, `{date}`)
- Test: `backend/tests/dropUnlocks.test.js` (pure), `backend/tests/dropUnlocksRoutesDb.test.js`

**Interfaces:**
- Consumes: `releasedForUser(sub)` (Task 1 fields), `priceDropRepo.isItemClaimable`, `sendUserPush`.
- Produces (`lib/dropUnlocks.js`):
  - `rankSuggestion(lines) -> number|null`. Pure: the itemId of the best eligible line, in the Global Constraints order.
  - `lockedDropsFor(sub, {now}) -> {lines: LockedLine[], active: Unlock|null, suggestedItemId}`. `LockedLine = {itemId, receiptId, position, product, sku, purchaseDate, quantity, paidUnit, dropPrice, saving, savingEnds, eligible, sameProductLines}`.
  - `unlock(sub, itemId, adminSub, {now}) -> {unlock, draft:{lang,title,body}}`. Throws `DropUnlockError(code)` with code ∈ `NOT_LOCKED | NOT_ELIGIBLE | UNLOCK_ACTIVE | NOT_FOUND`.
  - `notify(sub, unlockId, adminSub, {title, body, now}) -> {sent:boolean}`. Throws `ALREADY_SENT | REVOKED | OUTSIDE_SENDING_HOURS (with nextSendAt) | NO_DEVICE`.
  - `revoke(sub, unlockId, adminSub) -> {revoked:true}`. Throws `CLAIMED | NOT_FOUND`.
- Routes (admin check exactly as the credits route, plus `creditRateLimited(..., "admin-unlock", ...)`):
  `GET /api/admin/users/:sub/locked-drops`, `POST /api/admin/users/:sub/locked-drops/:itemId/unlock`,
  `POST /api/admin/users/:sub/drop-unlocks/:id/notify` `{title, body}` (strings, 1–120 / 1–500 chars), `POST /api/admin/users/:sub/drop-unlocks/:id/revoke`.
  Error → `{error, code}` with 404 for NOT_FOUND and 409 for the rest.

- [ ] **Step 1: Failing pure tests** `dropUnlocks.test.js`:
  - `rankSuggestion prefers qty 1`: [{qty 4, saving 5.00}, {qty 1, saving 4.00}] → the qty-1 id.
  - `then the saving closest to 5`: qty 1 with savings 4.00, 6.50, 5.20 → 5.20.
  - `then the latest saving end, null last; then the newest receipt`.
  - `ineligible lines are never suggested; none eligible → null`.
  - `draft fills EN and FR`: `pushI18n.t("dropUnlock.body","fr",{product:"Pepsi Cans",savings:"4,00 $",date:"26 déc."})` contains `Pepsi Cans` and `4,00 $`.
- [ ] **Step 2: Failing DB tests** `dropUnlocksRoutesDb.test.js` (fixtures as in `releasedDropsDb.test.js`, Expo mocked like `adminCreditsRoutesDb.test.js`):
  - `non-admin gets 403` on all four.
  - `GET lists locked lines only, suggestion + sameProductLines` (two identical Pepsi lines on one receipt → 2).
  - `unlock → 200, draft in the shopper's language, released list shows the line unlocked, ledger row count unchanged`.
  - `second unlock while live → 409 UNLOCK_ACTIVE`; `after the first is claimed → 200`; `after revoke → 200`.
  - `unlock a line paid from a positive balance → 409 NOT_LOCKED`; `another shopper's item → 404`; `past window → 409 NOT_ELIGIBLE`.
  - `notify sends once`: the first → push with `data.type "verified_price_drop"`, `unlocked true`, `itemId`; `notified_at` and the text stored; the second → 409 `ALREADY_SENT`, one Expo call total.
  - `notify outside the window → 409 OUTSIDE_SENDING_HOURS with nextSendAt, no push`.
  - `revoke after claim → 409 CLAIMED`.
- [ ] **Step 3:** Run both → FAIL.
- [ ] **Step 4:** Implement. `unlock` runs in a transaction with `pg_advisory_xact_lock(hashtext('drop_unlock:'||sub))`, re-reads `lockedDropsFor` inside, then inserts. An active unlock = the newest unrevoked row whose line is still in `lockedDropsFor` as eligible with `chargedIntoNegative` bypassed (unclaimed, in window, saving not ended). `notify` does `UPDATE … SET notified_at = now(), notification_title=…, notification_body=… WHERE id=… AND user_sub=… AND notified_at IS NULL AND revoked_at IS NULL RETURNING *` before sending. If `sendUserPush` returns false, clear `notified_at` back to NULL and throw `NO_DEVICE`. Log `[admin] drop unlock …` with the sub truncated like the credits route.
- [ ] **Step 5:** Both files + Task 1's tests → PASS.
- [ ] **Step 6:** Commit `feat(admin): unlock one locked drop per shopper at a time, with an approved push`.

### Task 3: OCR free tier shown apart

**Files:**
- Modify: `backend/config/defaults.js` (`OCR_FREE_TIER: { value: 1000, category: "rate_limits", description: "Google Vision's free monthly reads. Display only: Admin · Quotas shows the reads past it as paid. Never a limit." }`), `backend/server.js` `visionBudgetSnapshot` (add `freeTier`, `freeUsed = min(used, freeTier)`, `paidUsed = max(0, used − freeTier)`, `paidCostUsd = round2(paidUsed × 1.5 / 1000)`)
- Modify: `src/screens/AdminQuotasScreen.js` (three plain-English lines for `vision_ocr`: "Google free tier n / 1,000", "Paid reads n · ≈ US$x", "Soft line n · ceiling n")
- Test: `backend/tests/visionBudgetSnapshot.test.js` (or the existing quotas test file if one covers `visionBudgetSnapshot`), `__tests__/AdminQuotasScreen.test.js` (extend or create)

**Interfaces:** Produces `quotas.vision_ocr.{freeTier, freeUsed, paidUsed, paidCostUsd}`. Additive.

- [ ] **Step 1: Failing tests:** used 982, tier 1000 → free 982, paid 0, $0. Used 1500 → free 1000, paid 500, $0.75. Tier unreadable → 1000. Screen renders "Paid reads".
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(quotas): Google's free OCR tier shown apart from paid reads`.

### Task 4: Mobile desk panel

**Files:**
- Create: `src/services/adminDropUnlocks.js` (`fetchLockedDrops(sub)`, `unlockDrop(sub,itemId)`, `notifyUnlock(sub,id,{title,body})`, `revokeUnlock(sub,id)` over the existing admin fetch helper used by `AdminAccountDetailScreen`)
- Create: `src/components/admin/LockedDropsPanel.js`; Modify: `src/screens/AdminAccountDetailScreen.js` (render the panel under the credits section)
- Test: `__tests__/adminDropUnlocks.test.js`, `__tests__/LockedDropsPanel.test.js`

Behaviour: the list sorts the suggested line first, with a "Suggested" tag. Each row shows product, receipt day, qty, paid → drop price, saving, claim-by, and an amber line "N identical lines on this receipt: the desk agent may adjust all of them" when `sameProductLines > 1`. Unlock asks to confirm, then opens a draft editor (title + body, prefilled) → Send. The live unlock shows its status (Not sent / Sent at … Toronto) and Re-lock. 409 codes map to plain-English messages. Admin screens are exempt from i18n but use no raw codes.

- [ ] **Step 1:** Failing tests: the service calls the four routes with the right method/body. The panel puts the suggested row first, shows the identical-lines warning, shows the Send button only after unlock, and maps `UNLOCK_ACTIVE` to "This shopper already has an unlocked drop".
- [ ] **Step 2:** `npx jest __tests__/adminDropUnlocks.test.js __tests__/LockedDropsPanel.test.js` → FAIL. **Step 3:** Implement. **Step 4:** → PASS, full `npm test` green, `npm run i18n:check` green.
- [ ] **Step 5:** Commit `feat(admin-app): locked drops panel on the account desk`.

### Task 5: Web desk panel (Priceback-Admin)

**Files:**
- Create: `src/lib/dropUnlocks.ts` (the same four calls through the existing API client), `src/components/LockedDropsPanel.tsx`; Modify: `src/pages/Accounts.tsx` `AccountDetailPage` (panel after `LedgerPanel`), `src/pages/Ops.tsx` `QuotasPage` (the vision_ocr three lines, as in Task 3)
- Test: `src/lib/dropUnlocks.test.ts`, `src/components/LockedDropsPanel.test.tsx`

Same behaviour and messages as Task 4, using the existing `ask({...})` confirm and the toast pattern from `Accounts.tsx`.

- [ ] **Step 1:** Failing vitest cases mirroring Task 4. **Step 2:** `npx vitest run src/lib/dropUnlocks.test.ts src/components/LockedDropsPanel.test.tsx` → FAIL.
- [ ] **Step 3:** Implement. **Step 4:** → PASS; `npm run build` and `npm run check-shared` OK.
- [ ] **Step 5:** Commit `feat: locked drops panel + OCR free tier on Quotas`.

### Task 6: Ship (each step reported; the Kathy steps wait for Maxim)

- [ ] Verify locally: the backend files in the blast radius (`grep -rl "priceDropQueueRepo\|dropUnlocks" backend/tests`), the mobile `npm test`, and `i18n:check`.
- [ ] Old-builds audit in the PR (`releasedForUser` additive fields; `locked:false` is read by every build since 2026-10-15; older builds hide all drops while below zero, unchanged).
- [ ] Apply `0097` to prod (`xjfrlzwonyaorwktnkpj`) + the drizzle ledger row. Open the app PR → merge when `deploy.safe` is true. Then the web desk PR → merge → `npm run deploy`. Docs PR → merge.
- [ ] Docs: add `drop_unlocks` to the DB docs, and the feature to `Technical/Price_Drop_Lock_And_Notifications_2026-10-01.md`.
- [ ] **First use (each step approved by Maxim):** the caterer account. Open the locked list → show Maxim the suggestion → unlock on his yes → show the filled draft → send on his yes.
