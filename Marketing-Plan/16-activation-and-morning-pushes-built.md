# 16 · Activation changes built (2026-12-04)

Branch `feat/activation-reminders-and-morning-drop-pushes` (Priceback), plus `feat/waiting-to-send` (Priceback-Admin).
Source of the plan: `15-growth-and-conversion-plan.md` (phases 1 and 2). Everything is behind an ops setting.

## 1. Scans below zero (ops: `SCAN_BELOW_ZERO_ENABLED` on, `SCAN_BELOW_ZERO_DAILY_LIMIT` 10)
- A shopper whose balance cannot cover a scan keeps scanning **free**: no credit is taken, the balance does not move, one
  zero-amount `scan_consume` ledger row records it ("scan below zero (free)"). Cap: 10 per rolling 24 h, then the usual 402.
- One definition: `backend/lib/scanBelowZero.js`. The receipt route passes it to `creditsRepo.consumeScanCreditOnce`;
  `GET /api/me/credits` adds the additive field `scanBelowZeroLeft`.
- Phone: `purchaseService.canAddReceipt` follows the server's word (`allowed` and `belowZero`); an older server that sends no
  field behaves exactly as before. Scan screen shows `scan.belowZeroHint` (EN/FR) and never a negative count.
- Subscribers are untouched (unlimited, never flagged). Old builds still block client-side, so they are unaffected.
- **Since 2026-12-30:** no free scan below zero for an account an admin blocked. It stays for everyone else (`Technical/Admin_Block_And_Drop_Locks.md`).

## 2. Onboarding pushes (ops: `ONBOARDING_SCAN_REMINDERS_ENABLED`, `PAST_RECEIPTS_TIP_REPEAT_DAYS` 14, `PAST_RECEIPTS_TIP_MAX_SENDS` 6)
- Job `backend/jobs/onboardingPushes.js`, every 15 minutes, only inside the shopper's 09:00-21:00 local window.
- **Day 0:** the "export your past Costco receipts" tip, about 2 h after sign-up (moved from the old daily 23:00 UTC cron).
  **Then every 14 days** while the shopper has fewer than 4 receipts, at most 6 times.
- **Day 1** and **day 3** "scan your last receipt" reminders, only for shoppers with no receipt yet. At most one onboarding push
  per local day. Table `onboarding_pushes` (migration 0079) is the log; the legacy `job:pastReceiptsTip:sent` ledger counts as a tip sent.
- No blast on go-live: accounts older than go-live are anchored at go-live and join the 14-day rhythm, they do not all get a push at once.

## 3. Drop pushes go out in the shopper's morning (ops: `DROP_PUSH_MORNING_HOLD_ENABLED` on, window 9-21)
- An approved drop leaves the admin queue as before. If it is **outside 09:00-21:00 in the shopper's own province zone**, it is
  **held** until the next 09:00 (`held_until`, DST-safe), then sent by the normal drain: charged once, pushed once.
- "Approve without charge" and "Send as a bonus" are held too and **stay free / bonus** (`send_mode`).
- A shopper's own refresh is never held. A rejected drop clears the hold. A held-drop drain runs every 15 minutes.
- One definition of the window: `backend/lib/sendWindow.js` (also used by the onboarding job).
- **Admin:** new status **Waiting to send** (tab between Approved and Sent) on the app desk and on admin.priceback.ca, showing
  the send time on the Toronto clock, "9:00 their time" for the shopper, and free/bonus. Route `GET /api/admin/price-drop-queue/waiting`;
  the main list adds `waitingCount`. "Approved" no longer counts held drops. Held drops have no decision buttons (they go by themselves).

## 4. Database
Migration `0079_morning_hold_and_onboarding_pushes`: `price_drop_review_queue.held_until`, `.send_mode` (+ CHECK, partial index),
table `onboarding_pushes` (+ RLS). Additive and idempotent; applied to dev and, by hand with its ledger row, to production
before the merge.

## 5. Not done / owed
- Phase 0 measurement is a process, not code: use `priceback.ca/app?s=<source>` on every link and read weekly numbers.
- Charge on first drop reveal: pricing/backend decision, still open.
- The "$80/month" help text in the app (`profile.helpFaq6A`, `catalog.tier.unlimited.bestFor`) was left as is (not asked).
