# Bad-scan receipt repair — runbook

> **When:** a shopper's receipt photo was too distorted for the parser — taken at a steep
> angle, crumpled, folded, cut off — and the stored receipt is wrong (junk item names,
> the subtotal/tax/total stored as items, a total that does not match the paper).
>
> **Rule (Maxim, 2026-10-04):** fix the receipt's **data** for this one time; **do not touch
> the parser**. A parser bent to pass one unreadable photo gets worse on the readable ones.
> The receipt is flagged so it never becomes a parser fixture, and the shopper gets a
> friendly notice — **only after an admin approves it** on the console.

> **First try the admin button (since 2026-10-11).** For a READABLE receipt whose lines are wrong, Admin → Receipt
> review → the receipt → **Fix automatically** proposes the corrected lines (Gemini), proves them against the paper
> and applies them through the same engine — no session needed: `Receipt_Auto_Fix_Admin_Button.md`. This runbook stays
> the path for bad photos, lines with history (`keepItemIds`), and anything the button cannot prove. Either way, name
> the root cause in `Technical/Receipt_Parser_Root_Causes.md` (standing rule).

Code: `backend/lib/badScanRepair.js` (logic) · `backend/scripts/repairBadScanReceipt.js` (CLI) ·
specs in `backend/data/bad-scan-repairs/<receiptId>.json` · migration
`0019_receipt_review_flags_and_notification_approvals.sql`.

---

## 0. Is it a bad scan, or a parser bug?

| Signal | Bad scan → this runbook | Parser bug → fix the parser (with fixtures) |
|---|---|---|
| The photo | Steep angle, strong perspective, crease across the items, text drifting off the column | Flat, sharp, readable by eye |
| Raw OCR | Names and prices in scrambled order; header/footer words glued to items | Text in order, the parser mis-assigns it |
| Would a normal shopper's photo of the same print shape fail too? | No | Yes |

If in doubt, it is a parser bug: those go through the normal fixture workflow
(`scripts/exportOcrCaptures.js` → `receiptProdCaptures.test.js`).

### 0a. Too poor to repair? Reject it (added 2026-10-27)

When the photo can't be read even by eye (cut off, blurred, folded over the items)
or repairing it costs more than it's worth, don't repair it: on the admin desk's
receipt screen tap **Reject receipt and ask to rescan…**, then pick **why**
(`POST /api/admin/receipts/:id/reject`, `backend/lib/receiptRejection.js`, migration
0038). In one transaction it:

- soft-deletes the receipt as `admin_rejected`, stamped with you, and flags it
  `skip_parser_optimization`. The row stays as the record: the shopper's phone drops
  the receipt on its next sync;
- deletes its own `receipt_ocr` price points and this device's crowd copies of them
  that no other receipt of the day carries. A plain **Delete** keeps the prices; a
  reject does not, because the prices are the misread;
- deletes its lines outright, and with them their price-drop review rows still
  waiting. The desk then shows the rejected receipt with no lines; the photo stays
  until the usual 7-day prune;
- deletes every product and the warehouse **the receipt created** (made within 10
  minutes of its upload, or later by the line editor) that nothing else uses now: no
  other receipt line (deleted receipts included), price, catalogue entry, saving, tag
  scan or merge. A product with a barcode or an admin-saved name is always kept. A
  name the receipt *filled* on a product that already existed can't be told apart
  from a real one and is left as is;
- removes it from every watch registration. `/api/watch` then ignores its lines if
  the phone re-sends them before it syncs.

Then it sends the shopper the push straight away (type `receipt_rejected`, *Scan
results* switch, EN/FR). It doesn't go through the approval queue, because your
confirmed tap is the approval:

> **Receipt rejected: please rescan** — Your receipt photo was too poor to read, so we
> couldn't process it. Please scan it again, flat and straight, from the top down to the
> payment date and the number of items sold.

**Pick the reason that matches the photo** (added 2026-11-02, `shared/receiptRejectionReasons.js`).
Each one sends its own push (`backend/lib/pushI18n.js`, `receiptRejected.<code>.*`, EN + FR),
telling the shopper what was wrong and how to fix it. The code is sent in the push's
`data.reason`, so it shows in the account's notification history. It isn't stored on the receipt,
and the desk shows "Rejected by Admin". A request with no reason (an older desk build) gets
`unreadable`, the push above. An unknown reason is a 400 and nothing is written.

| Code | Desk label | When |
|---|---|---|
| `cropped` | Cropped: prices or totals cut off the photo | an edge of the paper is outside the frame, so digits are missing |
| `not_flat` | Not flat: folded, curled or tilted | lines are hidden under a fold, or bent out of reach |
| `blurry` | Blurry or out of focus | |
| `poor_lighting` | Too dark, faded or glare | |
| `missing_items` | Missing items: part of the receipt is not in the photo | the item block doesn't reach its totals |
| `wrong_store` | Wrong store: not a store PriceBack supports | |
| `store_not_supported_yet` | Store not supported yet: coming soon, we'll tell the shopper when it is | Push: the store is coming soon and we'll let them know when it's supported (EN + FR). Added 2026-11-07. |
| `wrong_date` | Wrong date: purchase date missing, unreadable or too old | |
| `duplicate` | Duplicate: this receipt was already scanned | keep the first copy, reject the second |
| `not_a_receipt` | Not a receipt | |
| `costco_gas` | Costco gas station receipt (not supported) | |
| `costco_refund` | Costco refund or return receipt (not supported) | |
| `costco_food_court` | Costco food court receipt (not supported) | |
| `costco_membership` | Costco membership fee only (nothing to track) | |
| `us_receipt` | US Costco receipt (not supported yet) | |
| `payment_only` | Payment slip only: no items on the photo | e.g. `0fs8x` (2026-10-28) |
| `unreadable` | Photo too poor to read (other) | none of the above; the original push |

**No scan-credit refund** (Maxim, 2026-10-27). A receipt with a claimed line or a
price drop already sent can't be rejected (409 `HAS_HISTORY`); delete or repair
it by hand. Planned next (roadmap): the app refuses poor scans live, so the shopper
retakes the photo before it reaches the desk.

### 0b. Reproduce with the exact live capture before deciding (added 2026-10-09)

The phone parses; the stored lines are what **that phone's binary** made of Vision's answer. Replay the same answer
through the current parser before calling anything a parser bug or a bad photo:

```powershell
cd C:\Workspace\Priceback\backend
$env:NODE_PATH = "C:/Workspace/Priceback/backend/node_modules"
railway run -e production node ../scripts/exportOcrCaptures.js --since <ISO time of the last check>   # read-only
```

Each capture lands in `__tests__/fixtures/receipts/prod-captures/` (`<receiptId>__c<id>.vision.json`, plus the
gitignored photo/PDF and envelope). Parse every one with the word geometry, then read the photo/PDF itself.

- **Several captures per receipt** are normal: the 1200px pass, the 2000px retry, and frames the shopper abandoned
  (`unlinked__c<id>`: sideways, cropped, blurred). Every capture needs a ground-truth entry in
  `receiptProdCaptures.test.js` (`ok`, `partial`, `pdf_truncated`, `faded`, `unreadable`, …) — the suite fails on
  any capture without one.
- **A PDF:** check how many pages Vision was asked for (`request.pages` in the `.envelope.json.gz`). Until PR #416
  (Bugs #315) the route asked `[1, 2]` only, so a 3-page receipt lost its last lines and its totals. To read the
  whole PDF again, re-OCR the local file through Vision with `pages: [1..5]` using the **Development** key
  (`railway run -e Development`) — never production's.
- The auto-mode classifier treats `railway run -e production` as a production read: it needs Maxim's explicit
  permission each session (or he runs the export himself with `! <command>`).
- To compare with the shopper's binary, run the tagged version's parser from a worktree (`git worktree add --detach
  ..\pb-v<ver> v<ver>`, then junction its `node_modules` to the main checkout's).

### 0c. One paper, several receipts? Merge them (added 2026-12-22)

A shopper sometimes scans one paper as several receipts: a long receipt in two photos, two Costco app screenshots, or
the pages of a PDF shot from the iPhone's print preview.
- **The automatic merges** handle the app screenshots (RC-66b) and the print-preview pages (RC-89), but only when the
  parts prove one receipt on the printed figures.
- **For anything else,** open the web desk's Receipt review, tick the receipts and press *Merge N receipts…*. The drawer
  previews the merge first, and nothing is written until you merge.

The receipt kept takes every photo, and the others are deleted as `merged`. A line already claimed, notified, unlocked
or reviewed refuses the whole merge: repair those by hand. How each merge decides: `Technical/Receipt_Merges.md`.

## 1. Pull the evidence (read-only)

```sql
-- prod (Supabase xjfrlzwonyaorwktnkpj)
select id, user_sub, total, tax, raw_ocr, header_ocr, image_object_key
  from priceback.receipts where id = '<receiptId>';
select i.position, i.line_total, i.original_price, p.sku, p.display_name
  from priceback.receipt_items i join priceback.products p on p.id = i.product_id
 where i.receipt_id = '<receiptId>' order by i.position;
-- other price points the same submission wrote (same device, same minute), e.g. flyer_user_scan:
select pp.id, pp.product_id, pp.current_unit_price, st.code, pp.source_ref, pp.device_hash, pp.created_at
  from priceback.price_points pp join priceback.price_source_types st on st.id = pp.source_type_id
 where pp.device_hash = (select device_hash from priceback.price_points where starts_with(source_ref, '<receiptId>:') limit 1)
   and pp.created_at between <receipt created_at> - interval '1 minute' and <receipt created_at> + interval '1 minute'
   and not starts_with(pp.source_ref, '<receiptId>:');
-- starts_with, never like '<receiptId>:%': the "_" in an id is LIKE's wildcard (Bugs_Common_Fixes #432).
```

Download the photo (one object, nothing printed, nothing written):

```powershell
cd C:\Workspace\Priceback\backend   # the checkout linked to Railway
railway run -e production node <scratch>\getimg.js "$((Resolve-Path storage/index.js).Path)" "<image_object_key>" "<scratch>\receipt.jpg"
```

(`getimg.js` = `require(storage).getObject(key)` → `fs.writeFileSync`.) Crop and zoom the item
block at full resolution — a phone-sized view hides digits.

## 2. Read the paper — and make it reconcile

Write the spec `backend/data/bad-scan-repairs/<receiptId>.json`:

```json
{
  "_note": "store, date, what was wrong, and how every uncertain line was decided",
  "receiptId": "r_…",
  "total": 224.55,
  "tax": 6.14,
  "items": [
    { "sku": "2051308", "name": "BAGUETTE LEV", "lineTotal": 5.99 },
    { "sku": "1787474", "name": "ELARA OLIVES", "lineTotal": 8.99, "originalPrice": 11.49 }
  ],
  "extraPricePointIds": [7964, 7965],
  "notifyShopper": true
}
```

- One entry per **item** line, in print order. Names exactly as printed (abbreviations and
  typos included — they are the product's identity across receipts). SKU = the printed item number.
- A coupon line (`00393628 /1787474  2,50-`) is **not** an item: fold it into the item it
  names — `lineTotal` = paid after the coupon, `originalPrice` = the pre-coupon price.
- `lineTotal` is the LINE total; set `quantity` for an `N @ unit` line.
- A **fee line** (`ECO FEE`, `ENVIRO FEE`, `DEPOSIT`, `*ECOFRAIS`, `CONSIGNE`) is part of the subtotal but not a
  product: add it with `"ignored": true` (its fee code as `sku`, or none). It gets no price point and is never watched
  — exactly what a live scan does. It cannot carry a coupon. (Added 2026-10-08.)
- **A READABLE receipt an older parser misread** (not a bad photo) takes `"markSkipParser": false`, so it stays a
  parser-fixture candidate, and usually `"notifyShopper": false` (draft a notice that fits the error instead —
  §5b). (2026-10-08.)
- **A line that already carries history** (a claim, a charged price-drop push, its review-queue row) makes the tool
  refuse the whole receipt — deleting that row would cascade its charge record away. If that line is already right,
  name its `receipt_items.id` in `"keepItemIds": [204]`: the spec line at the same position must be identical
  (product, quantity, price, coupon, fee flag), and the row, its charge record, its queue row and its price point are
  left exactly as they are while every other line is rewritten. (2026-10-08, first used on `r_1790808757051_f3ivl`.)
- **It must reconcile.** The script refuses unless Σ lineTotal + tax = total to the cent. Use
  every check the paper prints:
  - `SOUS-TOTAL` / `SUBTOTAL` = Σ lineTotal
  - `NOMBRE D'ARTICLES VENDUS` / items sold = Σ quantity
  - `TOTAL RABAIS` / instant savings = Σ (originalPrice − lineTotal)
  - Tax bases: Quebec Costco prints `F` = TPS (GST) only, `FP` = TPS + TVQ, `P` = TVQ only.
    TPS ÷ 5 % and TVQ ÷ 9.975 % give the taxable bases; the flagged prices must add up to them.
    This is how a smudged flag or a hidden price is pinned down.
- A price you genuinely cannot read: if the totals force its value (one unknown), use it; if two
  lines swap ambiguously, decide by print order and **write it in `_note`**. Never guess a value
  the arithmetic does not force — a misread here becomes every shopper's price.

Validate offline: `cd backend && node --test tests/badScanRepair.test.js` (every committed
spec must reconcile).

## 3. Dry run, then write

> ⚠️ **Run the code production runs, not `main`.** `main` can be ahead of prod's schema: on 2026-10-09 it carried
> #412's `products.display_name_fr` (migration 0022) before 0022 was applied to prod, and the tool refused on its
> first `products` insert. Compare `railway deployment list -e production` (the deploy time) with
> `git log origin/main`, then run the deployed commit from a worktree:
>
> ```powershell
> git -C C:\Workspace\Priceback worktree add --detach ..\pb-prod-<sha> <sha>
> cd C:\Workspace\Priceback\backend          # still the Railway-linked checkout
> $env:NODE_PATH = "C:/Workspace/Priceback/backend/node_modules"
> railway run -e production node C:/Workspace/pb-prod-<sha>/backend/scripts/repairBadScanReceipt.js --spec <spec>   # then --write
> ```

```powershell
cd C:\Workspace\Priceback\backend
railway run -e production node <repo>\backend\scripts\repairBadScanReceipt.js --spec <repo>\backend\data\bad-scan-repairs\<receiptId>.json          # dry run (rolled back)
railway run -e production node <repo>\backend\scripts\repairBadScanReceipt.js --spec <repo>\backend\data\bad-scan-repairs\<receiptId>.json --write  # apply
```

Read the dry-run summary before `--write`: `before` / `after` lines and totals,
`pricePointsRemoved` (= old line count + extras), `pricePointsWritten` (= new line count),
`orphanProductsDeleted`, `crowdCopiesRemoved` (ids), `watchRegistrations`
(`rows`, `entriesRemoved`, `entriesWritten`), `notice.created`.

What `--write` does, in **one transaction**:

1. Removes the receipt's `receipt_ocr` price points and the listed `extraPricePointIds` —
   only rows carrying **this receipt's device hash** (anything else → refused).
2. Replaces `receipt_items` through `receiptsRepo.persistReceiptItems` — the live-scan path, so
   unit prices, coupon `original_price`, watch rules (coupon lines not watched) and price points
   come out exactly as a correct scan makes them. A real product the bad scan **renamed** gets its
   printed name back (last writer wins).
3. Sets `total`, `tax`; `admin_reviewed_at = now()`, `skip_parser_optimization = true`;
   recomputes the price-match status.
4. Removes this device's **crowd copies** of the bad parse (`flyer_user_scan`,
   `<deviceHash>:<purchaseDate>:<cents>`, filed by `/api/watch`) that the corrected receipt
   disproves: a price an OLD line carried for its product that no receipt line of this device
   that day carries now, paid or regular. True shelf prices stay (a couponed line's pre-coupon
   price, another receipt's price, another day's copy). Missing copies are not invented — the
   phone files them when it re-registers. (Since PR #411; `extraPricePointIds` still covers
   anything else.)
5. Deletes the bad scan's synthetic `ln:<receiptId>:<n>` products nothing references.
6. Rewrites every **watch registration** (`watch_registrations`) that lists the receipt: its
   entries are replaced, in place, by the corrected lines in the app's own shape (watchable lines
   only — not claimed, not a fee, watched, not discounted; none once the window has closed), the
   shopper's province kept, `touched_at = now()`. Other receipts' entries are untouched. The
   admin desk also refreshes the server's in-memory copy; after the CLI, the running server keeps
   the old list in memory until its next restart or the phone's next registration (nothing sends
   from it — Bugs #311). (Since PR #411.)
7. Drafts the shopper notice (`notification_approvals`, status `pending`) — **not sent**.

It **refuses** (nothing written) when: the receipt is missing or deleted; a line was already
claimed or a price-drop push went out for it — unless the spec lists it in `keepItemIds` and it
already IS the spec's line at its position (it is then left byte-for-byte); the spec does not
reconcile; an extra price point is another device's.

**The admin desk's line editor (since 2026-10-28, Maxim):**
- It keeps every line with history that the edit leaves **unchanged** without naming it
  (`keepUnchangedHistory`). Fixing *another* line of a receipt that has a price drop
  (the 84 COKE case) is no longer refused. The *Fix automatically* dry run uses the same rule.
- If a line you **changed** has history, the save is refused (`HAS_HISTORY`). A red
  **Force save** button then appears. Force (`force: true`, admin only) rewrites that line
  too and **moves** its history onto the corrected line at the same place: the claim
  (`claimed_at`, `claim_source_id`), the `price_drop_notifications` rows (the charge record,
  so the drop is never charged or pushed twice) and the `price_drop_review_queue` rows. A
  history line with no place left in the edit (the edit has fewer lines) is still refused.
  The moved rows still describe the old drop (its product and price). That is why force
  stays a deliberate, red action.
- An admin may type a **2-digit** item number (Costco prints a few, e.g. `84 COKE`). The
  desk shows it back. Shopper reads still show only 3–12 digits. The catalogue and savings
  harvests only know 3–12-digit numbers, so such a product will in practice never get a
  drop. A Gemini re-read keeps the 3-digit floor.
- The runbook CLI is unchanged: it still needs `keepItemIds` and has no force.

> ⚠️ It does **not** refuse a line carrying a pending verified-drop review
> (`price_drop_review_queue`): deleting the line cascades that row away. Check first
> (`select q.id, i.id, i.position from priceback.price_drop_review_queue q join
> priceback.receipt_items i on i.id = q.receipt_item_id where i.receipt_id = '<receiptId>'`) and
> list every such line that is already right in `keepItemIds`.

The shopper's app picks the corrected receipt up on its next sync (the server copy wins).

## 4. Verify

```sql
select total, tax, admin_reviewed_at, skip_parser_optimization from priceback.receipts where id = '<receiptId>';
select sum(line_total) from priceback.receipt_items where receipt_id = '<receiptId>';           -- = subtotal
select count(*) from priceback.price_points where starts_with(source_ref, '<receiptId>:');     -- = line count
select count(*) from priceback.products where starts_with(sku, 'ln:<receiptId>:');            -- 0
select jsonb_array_length(items), touched_at from priceback.watch_registrations
 where items @> '[{"receiptId":"<receiptId>"}]';   -- the receipt's entries = its watchable lines
```

## 5. Approve the notice (admin console)

Admin → **Notifications to approve**. The card shows the shopper, the receipt and the exact
title + text in **every language** (the server sends it in the shopper's own language).
**Approve & send** → push, typed `receipt_quality_notice`, under the shopper's *Scan results*
switch; tapping it opens the corrected receipt. **Reject** → never sent.

Copy (from `backend/lib/pushI18n.js`, `notificationApproval.receipt_quality_notice.*`):

- **EN** — 📸 We fixed your receipt for you · *Your last receipt photo was hard to read, so we
  checked it by hand and corrected it this time. For better results next time: lay the receipt
  flat, hold your phone straight above it, use good light and keep the whole receipt in the frame.*
- **FR** — 📸 Nous avons corrigé votre reçu · *La photo de votre dernier reçu était difficile à
  lire : nous l'avons vérifiée et corrigée à la main cette fois-ci. Pour de meilleurs résultats la
  prochaine fois : posez le reçu à plat, tenez votre téléphone bien droit au-dessus, dans un bon
  éclairage, avec tout le reçu dans le cadre.*

Statuses: `pending` → `sent` | `undelivered` (approved, but no push token or the shopper turned
*Scan results* off) | `rejected`. One notice per receipt per kind, ever — re-running the script
never re-queues it.

## 5b. A notice that fits the error (custom wording)

When the stock "photo was hard to read" copy does not describe what happened — a false price-drop alert, a
quantity read wrong, a total read as an item, our own price check — draft the notice with its own wording:

```powershell
cd C:\Workspace\Priceback\backend
railway run -e production node <repo>\backend\scripts\draftShopperNotices.js --file <repo>\backend\data\shopper-notices\<file>.json          # dry run
railway run -e production node <repo>\backend\scripts\draftShopperNotices.js --file <repo>\backend\data\shopper-notices\<file>.json --write  # draft
```

The file names only **receipts**; the recipient is each receipt's owner. Every supported language needs its own
title and body (no stock fallback); no item names (a push shows on a locked screen). A pending notice is reworded, a
sent or rejected one is never touched. Needs migration **0021** (`notification_approvals.custom_copy`). Nothing is
sent: each card then waits on Admin · Notifications to approve.

> ⚠️ The desk and the push need the backend + app from the PR that added migration 0019. Until
> that is deployed, the drafted notice simply waits as `pending`.

## The two receipt flags

| Column | Meaning | Set by | Read by |
|---|---|---|---|
| `receipts.admin_reviewed_at` | An admin checked this receipt against its paper (null = never) | this runbook; Admin → receipt → *Mark reviewed* | admin receipt list + detail |
| `receipts.skip_parser_optimization` | Keep it out of parser tuning | this runbook; Admin → receipt → *Skip this receipt* | `scripts/exportOcrCaptures.js` (never exported, not even with `--receipt`); admin detail |

Neither is ever sent to the shopper's app.

## Log

| Date | Receipt | Store | What was wrong | Notes |
|---|---|---|---|---|
| 2026-10-04 | `r_1791145910170_14lyb` | Costco Vaudreuil #1213 (QC) | Steep-angle photo: 12 junk lines (header/footer fragments; subtotal 218,41, tax 6,14 and total 224,55 stored as items), total 534,01 / tax 0,00, 7 extra `flyer_user_scan` points, 3 real products renamed | Rebuilt to 18 lines, 218,41 + 6,14 = 224,55, 3 coupons = 7,50. LIME 6,99 / ALL POV ROUG 9,99 sit under the crease — assigned by print order (the 9,99 is directly above its 2,00 coupon). All 33 prod receipts stamped reviewed the same day; this one also skip-optimisation. Notice #2 pending approval. |
| 2026-10-08 | 9 receipts (Bugs #311) | Pointe Claire #528, Vaudreuil #1213, Montreal #515 | NOT bad photos: receipts scanned before 3.0.5 that the older parser misread (a quantity, lost coupons and fee lines, a fee read as an item, back-computed taxes) | Specs `r_1790812128897_94g20`, `…5mwuj`, `…nhngb`, `…f3ivl` (keep item 204), `…qvs25`, `…5clwk`, `…n12jm`, `…amlyo`, `…i0bha` — all `markSkipParser:false`, `notifyShopper:false`; notices via §5b (`2026-10-08-false-price-drops.json`). ⏳ Owed: the `--write` runs (see the Task Log entry). |
| 2026-10-09 | `r_1791561933778_ec7p8` | Kanata #541 (ON) | NOT a bad photo: a readable receipt photographed at ~12° and curled — every price a row off its item, 5 coupons lost, total back-computed 242.53 (paper 220.55) | Parser bug (Bugs #314). `markSkipParser:false`, `notifyShopper:false`. Run from a worktree at `22e35ec` (the code prod runs). |
| 2026-10-10 | `r_1791573195154_8y5tt` | Boisbriand #546 (QC) | NOT a bad photo: 548.38 / 71.42 for 573.04 / 31.09 — a cash line (`Comptant`) and the stamp ended the totals block, the eco fee read `NECOFRATS` / `0,96 FF`, 15 of 34 products lost, the 173.04 payment stored as an item | Parser bug (Bugs #315). `markSkipParser:false`, `notifyShopper:false`. Run from a worktree at `22e35ec`. 3 crowd copies of the bad parse removed by the tool. |
| 2026-10-10 | `r_1791587435861_g01kg` | Drummondville #1127 (QC) | NOT a bad photo: both fee lines lost (139.88 for 144.78) by the 3.0.5 binary; the current parser reads it right | Bugs #315. Same flags, same worktree. |
| 2026-10-10 | `r_1791590373883_i7aiw` | Lévis #1186 (QC) | The Quebec **digital PDF** (3 pages): `/api/ocr` read pages 1–2 only; totals right, the last 3 lines stored SKU-less, BOEUF RAGOUT ×1 for `2 @ 24,99` | Bugs #315 (the backend now reads up to 5 pages). Spec read off the PDF; fee lines keep their printed codes. |
| 2026-10-10 | `r_1791646028977_4jfke` | Costco Quebec #503 (QC) | NOT a bad photo: both fee lines (*ECOFRAIS 0,08, CONSIGNE QC 0,20) missing, 75.80 for 76.08 — both live captures parse right; the review screen re-derived the total after the fee rows were deleted | Bugs #316. `markSkipParser:false`, `notifyShopper:false`. Run from the `22e35ec` worktree. |
| 2026-10-10 | 7 receipts of `000195.…0626` | NOT Costco (Fashion Nova, Hoodrich order confirmations) | Saved as "Costco online"; a billing address `#306` registered as warehouse 537074 | Not a spec: one asserted `DO` block — 10 price points deleted, receipts + lines soft-deleted (reviewed, skip-optimisation), warehouse 537074 deleted, watch registration emptied. Bugs #316. |
| 2026-10-11 | `r_1791693864226_r06sa` | Vaudreuil #1213 (QC, English) | NOT a bad photo: 7 of 21 coupons lost, 509.15 stored for 480.15 (subtotal 458.76 + tax 21.39) — five `<6-digit> /MULTIPLE` coupons (RC-1: `unweldSkuSlashName` removed their slash) and two produce coupons whose ref was read slash-less, `39519127003` (RC-2) | `markSkipParser:false`, `notifyShopper:false`. **Applied as an in-place SQL transaction through the Supabase connector** (no Railway `DATABASE_URL` in the cloud session): the 7 lines + their price points (paid / regular / on sale), total, `admin_reviewed_at`, 4 watch entries removed (now-couponed lines); no crowd copy disproved, no product renamed. Spec committed for the record (do not `--write` it: it would rename catalogue products). Parser not changed (Maxim). |
| 2026-10-12 | `r_1791776785814_3mq8x` | Sherbrooke #1367 (QC) | NOT a bad photo: a 445.23 purchase saved as a −417.67 refund, 27 lines negated and unwatched; CREVETTES's and ALLEGRO's coupons folded into item rows | Spec, with #427 (`207393a`). Root causes RC-4 (a lone `-` under the TOTAL read as a refund) and RC-8 (coupon-row fold); RC-9 hid the refund from the fixture corpus. Row added 2026-10-19. |
| 2026-10-12 | `r_1791777296528_mebfs` | Brossard #521 (QC) | NOT a bad photo: tax saved as 15.02 for the printed 22.52 (lost lines booked as tax); the 2000px pass stopped at a mid-receipt totals block; two coupons lost (TH CHAUS.8PQ's second 5.00-, SWEETSIXTEEN's 2.50-) | Spec, with #427. Root causes RC-5, RC-7, RC-6, and RC-2 with RC-14. Row added 2026-10-19. |
| 2026-10-12 | `r_1791814977185_p2s1a` | Boisbriand #546 (QC) | NOT a bad photo: filed under Sainte-Foy #516 with its 27 price points and watches; the 8 articles below a mid-receipt totals block lost; AMIRA's 20.00- coupon and BATON CELERI lost | Spec, plus guarded SQL moving the receipt and its 27 price points to #546, with #427. Root causes RC-10 and RC-7; AMIRA's coupon (RC-13) and BATON CELERI: proof owed. Row added 2026-10-19. |
| 2026-10-13 | `r_1791853110451_7yckq` | Barrhaven #1263 (ON) | NOT a bad photo: tilted, every price a row off, `/MULTIPLE 7.00-` lost; 253.89 for 246.89; catalogue names corrupted | Spec, `--write` on the deployed `main` (`207393a`, prod backend deployed 10:28 the same day). 9 labels restored, 13 crowd copies of the bad parse removed. Root causes: RC-12 + open case O-1. |
| 2026-10-13 | `r_1791853201148_ejx4g` | Barrhaven #1263 (ON) | Pen stroke down the SKU column: tax 13.98 invented (paper 0.00), BARTLETT + 2 coupons lost, 3 SKUs truncated. **No receipt image** (Bugs #319) | Spec, `--write`. Two SKU digits under the ink kept as read (22117, 149442), never guessed. 3 junk products (10893, 171600, 197372) deleted after (guarded, unreferenced). RC-5 + O-3. |
| 2026-10-13 | `r_1791853644536_szw1y` | Barrhaven #1263 (ON) | 313.36 for 354.32: coupons glued to the next rows, 2 items + VOID line lost, 4 coupons lost | Spec, `--write` (43 lines; QUAIL EGGS SKU-less — a digit is under the ink in every capture). O-2. |
| 2026-10-13 | `r_1791896364317_u8xbn` | Sherbrooke #1367 (QC) | Parser right; the shopper removed 2 lines on the review screen and the total was re-derived (1261.29 for 1315.27) | Restored to the paper (Maxim). RC-3. |
| 2026-10-13 | `r_1791841333433_eql4t` | Pointe-Claire #528 (QC) | Lines right; product 2974611 named with the pre-scan banner (3.0.5) | Spec without `language` so the BASE label (where the noise sat) is corrected. |
| 2026-10-13 | `r_1791823503830_w0dv6` | Sherbrooke #1367 (QC) | Duplicate re-scan of `3mq8x` (same account, device, paper) | Not a spec: one guarded `DO` block (Supabase connector) — 25 price points deleted, receipt + 27 lines soft-deleted, 22 watch entries removed, reviewed + skip-optimisation. Notices #3–#5 drafted via §5b (`2026-10-13-october-receipts-reviewed.json`), pending Maxim's approval. |
| 2026-10-13 | `r_1791853258418_xzw9x` | Nepean #540 (ON, self-checkout) | NOT a bad photo: logo cut off, so not detected as Costco (RC-15) — BAGELS stored at the TOTAL 129.74, a `for your records` line, 4 items + 3 coupons lost; 323.97 for 129.74 | Spec, `--write` on `main` `68d6017` (backend identical to deployed `207393a`). NAUTICA SKU 2037641 read off the photo (pen stroke). RC-15 + RC-16 + RC-2 + RC-17. Remaining-receipts pass (Maxim: unreviewed, purchase_date + 30 ≥ today, not deleted). |
| 2026-10-13 | `r_1791723518253_4qp2s` | Sherbrooke #1367 (QC) | Lines right; 3 catalogue names garbled by the geometry rows (`Bas du pobler BATTERIE KS`, `CORN`, `- FAL IRON`) | Spec with `language: fr`, `keepItemIds: [1436]` (BISCOFF had a drop notification). RC-18, RC-13, RC-19. |
| 2026-10-13 | `er1cc`, `6czgq`, `xuxbv` | Vaudreuil #1213, Sherbrooke #1367 | Nothing — right against the paper | Stamped reviewed (guarded `UPDATE`, totals re-checked). |
| 2026-10-14 | `r_1791931739349_fpnqe` | Sainte-Foy #516 (QC) | A KOHLER leaflet in the photo: `77264 PAIN HAMB. 6.99` lost, total re-derived 78.95 (paper 85.94) | Guarded `DO` block (Supabase connector): product 77264 created, line inserted at position 0 (others shifted, source_refs too), price point, total, reviewed. RC-23 + RC-3. Monica's go-ahead. |
| 2026-10-14 | `r_1791933620723_g7ntk` | Nepean #540 (ON) | BEYOND BURGE ×3 stored QT 2 + "Unknown item" QT 1 (product renamed "Unknown item"), CAD MILK's 4.00 coupon lost, KS VIT D marked couponed; 310.82 for 306.82 | One line QT 3 (extra line **soft-deleted** like the app does, price point kept), product renamed BEYOND BURGE, CAD MILK 15.99/19.99, total, reviewed, 2 watch entries removed + burger entry QT 3. RC-21 + RC-22 + RC-3. |
| 2026-10-14 | `r_1791933708024_t09q9` | Gloucester #1362 (ON) | FLATWRE's 15.00 coupon lost, tax back-computed 4.23 (paper 19.23) | Line 54.99/69.99, price point, tax, reviewed, 1 watch entry removed; PANDEX (notified) untouched. RC-20 + RC-5. SQL: `backend/data/bad-scan-repairs/2026-10-14-three-receipts.sql`. |
| 2026-10-14 | `r_1791974178660_9zj1r` | Montreal #515 (QC, PDF) | Closed to the cent, but `1607671 PISTACHES SP 13.99` was stored with no SKU, under a line-only product | Guarded `DO` block (Supabase connector): the line, its price point and its watch entry moved to catalogue product 7556 (sku 1607671); line-only product 33643 left unused; reviewed. RC-25. SQL: `backend/data/bad-scan-repairs/2026-10-14-five-receipts.sql`. |
| 2026-10-14 | `n5hi9`, `jt6a4`, `xadqq`, `5bvzh` | Montreal #515 ×3, Laval #505 | Nothing. Each line and total is right against the printed subtotal, tax and total | Stamped reviewed (guarded `UPDATE`). |
| 2026-10-23 | `r_1792728413893_vi24j` | Windsor #534 (ON) | NOT a bad photo: one purchase printing two SUBTOTAL/TAX/TOTAL blocks (interim 111.29 / 9.81 / 121.10 after 8 lines); a VOID block read `' OID` (3M SPONGEX24 billed twice, its voided coupon stored as a 4.00 item), LOLE FZIP's slashless `MULTIPLE 7.00-` lost, `4 @ 4.79` read `48 4.79` (SKU-less line); tax back-derived 19.86. 776.28 + 19.86 for 750.79 + 45.35 = 796.14 | Spec, `--write` on `main` `8345bb0` (= deployed). `keepItemIds: [3370]` (HEADNSHLDERS's review-queue row); shifted lines carry their catalogue label so nothing is renamed; `productName` restores 2 labels a bad scan had corrupted (ADIDAS PANT, W+A RUG). 20 lines, 28 units, discounts 101.50. RC-26..RC-30 (+ RC-5). The admin *Fix automatically* had refused the right answer (RC-32). |
| 2026-10-16 | `r_1791776785814_3mq8x` | Sherbrooke #1367 (QC) | NOT a parse error: the phone still showed the duplicate `w0dv6` (deleted server-side 10-13; builds before 3.0.7 never drop a server-deleted receipt), so they deleted the one left, `3mq8x`, at 21:43 UTC. Both were then gone (the build is not stamped: `users.app_build` null) | Restored (Maxim): `deleted_at` cleared on the receipt + 29 lines, guarded on the 21:43:08.037 delete stamp. Price points untouched. No root-cause entry: no receipt line was wrong. |
| 2026-10-28 | `r_1793110284881_3eips` | Nepean #540 (ON, self-checkout) | Logo cut → generic parser (RC-15); the Shop Card tender lines stored as items (RC-33: `REMAINING BALANCE` 1220.51, `Shop Card` 243.73); first line's price hidden at the top edge and a steep tilt cost 3 more lines. 6 lines / 1584.88 for 13 lines / 243.73 | Spec (photo, proved: Σ 228.03, HST 15.20 on 116.92, GST 0.50, discounts 25.00, 13 items), `--write` from a worktree at deployed `1b8a595`. Its two review-queue rows (DAWNRISE 1963, JERKY 2091) were admin-REJECTED and never sent, and no kept line could match its new place, so a scratch wrapper deleted those two rows and ran `badScanRepair.repair` in the SAME transaction (dry run first). Catalogue names used for 6 lines so nothing is renamed (`productsRenamed: 0`). 2 synthetic products removed, watch registration 4 → 7 entries, reviewed + skip-optimisation. No notice drafted (the same shopper gets the `mez7p` rejection push). |
| 2026-10-28 | `r_1793110195684_mez7p` | Nepean #540 (ON) | Folded receipt: ~4 of 14 items and the SUBTOTAL/TOTAL figures under the fold, item numbers cut at the left edge (paid 159.01, HST 2.53, discounts 24.00). Stored 4 lines / 18.29. Cannot be rebuilt from the photo | ⏳ **To reject** (#497, `admin_rejected` + `receipt_rejected` push) once prod runs `main` (prod is on `1b8a595`, before #497). Migration 0038 applied to prod by hand 2026-10-28 (ledger row 49). |
| 2026-10-28 | `r_1793156647777_0fs8x` | Gloucester #1362 (ON) | Only the payment/tax section was photographed (MasterCard 355.30, HST 10.52, 20 items, no item lines). Stored 2 junk lines (`for your records` 355.30, `(HHST 13%` 10.52) under warehouse #159 (seeded, kept) | ⏳ **To reject** (#497) once prod runs `main`. |
| 2026-11-02 | `r_1793552939526_mkxkq` | SW Calgary #1391 (AB) | Right edge of the bottom half cut off: prices read `36.3…`, `30.0…`, `5.0…`, `22.9…`, SUBTOTAL `561.2`. Paper: SUBTOTAL 561.28, GST 8.12, TOTAL 569.40, 29 items, discounts 45.50. Stored 19 lines / 304.99 / tax 14.52, with every instant discount lost: LOACKER, DAWN, UNSTPBL and AMBROSIA were stored at their pre-coupon price, so the sweep queued their own coupon as 4 **false price drops** (queue 4200, 4201, 4237, 4238, all `pending`, never sent) | Spec `backend/data/bad-scan-repairs/r_1793552939526_mkxkq.json`, built from the OCR plus other receipts' net prices for the same SKUs (DAWN 11.99, UNSTPBL 19.99, AMBROSIA 6.99, SCOTTIES 21.99). The 4 pending false drops were deleted first (guarded on `pending`); then a dry run, then `--write` from `main` (`b8dfee6`). 33 lines; discounts and item count match the paper; `3 @ 4.00 = 12.00` is the water's deposit. **Not exact** (Maxim accepted 2026-11-02): the cents of B/S BREASTS `36.3x` and THIGHS `30.0x` add up to 7, set as 36.37 / 30.00; one 23.99 line's name is cut off; the pairing of the first four prices is inferred. Catalogue names, so `productsRenamed: 0`; 6 synthetic products removed; no notice. `admin_reviewed_at` cleared afterwards so Maxim reviews it on the desk. Root cause **not yet named**: the capture (R2) wasn't replayed, so the lost TPDs are unproven (suspects: RC-5 tax back-derived 14.52, crop at the price column). |
| 2026-11-12 | `r_1794448793842_qpwyg` | Saint-Jérôme #529 (QC, PDF) | NOT a bad scan: amounts right after the 02:03 UTC correction, but `2 @ 24,99` JACHS JACKET and `3 @ 19,99` LEGGING LOLE stored x1 (11 units for the printed 14; price points 39.98 / 49.98 and 59.97 for 19.99 / 24.99 and 19.99), and the wrapped names shifted onto their neighbours | Spec, `language: fr`, `markSkipParser:false`, `notifyShopper:false`; dry run then `--write` on `main` `7c532c9` (= deployed). 10 lines, 184.40, 14 units, savings 15.00; 4 French labels put back; no history, no crowd copy, no watch registration. RC-44 + RC-45, covered by #571. |
| 2026-11-12 | `r_1794449022531_hattg` | Saint-Jérôme #529 (QC, PDF) | NOT a bad scan: amounts right after the 02:07 UTC correction, but CASHMERE PRE stored x2 for one (12 units for the printed 11; price point 10.75 / 13.50 for 21.49 / 26.99), and the wrapped names shifted | Spec, same flags, same run. 11 lines, 126.23, 11 units, savings 12.50; 8 French labels put back. RC-46 + RC-44 + RC-45, covered by #571. |
| 2026-11-12 | `r_1794164939772_tmvzm` | Guelph #1168 (ON) | NOT a parse error: `347937 ROTI CHICKEN 7.99` (item 6445) was read at scan and removed from the owner's own phone on 11-12 02:27:18 UTC; the lines summed to 399.32 for the paper's 407.31 | Restored (Maxim): one guarded UPDATE on the line id and its exact delete stamp, run in a transaction that checks the lines then sum to 407.31 (`backend/data/bad-scan-repairs/2026-11-12-tmvzm-restore-line.sql`). Price points untouched. No root-cause entry: no receipt line was wrong. |
| 2026-11-16 | `r_1794697475248_k06zo` | Candiac #556 (QC) | RC-57: bottom curled and faded; the phone stored 15 lines (192.89) and borrowed an item's 7.45 as the TOTAL. Read from the photo: 21 lines + 2 coupons, the curl drifts the amounts one row up, assigned in print order and closing to the cent: 265.94 + 0.00 = 265.94 | `--write` from the deployed `97b0de46`; 15 → 21 price points, 1 crowd copy removed, watch registration rewritten (15 → 19 entries), notice #10 drafted. Line 8946 (B.DARACHIDES) carried a FALSE drop (204, 'now 7.99', 30 credits charged — the coupon already made it 7.99): `force` moved it onto the corrected line. **Refunded 2026-11-16** (Maxim): 30 credits through the credit desk's `applyAdminAdjustment`, motif `support_refund` (ledger 14893, balance 40 → 70). The stock notice #10 Maxim had rejected was reopened as pending with custom copy (apology, the missed saving, the refund, how to scan) — `data/shopper-notices/2026-11-16-k06zo-false-drop-refund.json`; `draftShopperNotices.js` never touches a rejected notice, so it was reopened by SQL on his request. **Spec names are the products' French catalogue labels**: with printed names the dry run renamed 8 curated `display_name_fr` (e.g. CANARD ENTIER → CANARD FRAIS). |
| 2026-11-16 | `r_1793483582333_nomr1` | Rimouski #1720 (QC) | NOT a bad scan: a 7th line `9626920` 2 × 45.99 added by hand on 2026-11-12, not on the paper (G4: total 77.88 below lines 117.43) | Spec = the six paper lines (71.44 + 6.44 = 77.88, 6 items sold); claimed line 4835 kept by `keepUnchangedHistory`; the synthetic product deleted. No notice. |
| 2026-11-22 | `r_1795303592862_gwltb` | Rimouski #1720 (QC, French, iOS 3.6.4) | RC-63: labels cut at the left edge (`sterCard`, `RTICLES VENDUS`) and amounts read as a separate column; stored 2 junk lines (51.34 + 24.99), total 87.76 / tax 11.43 (estimated, not printed), warehouse #1446 Anjou | Spec `backend/data/bad-scan-repairs/r_1795303592862_gwltb.json` (`language: fr`, `markSkipParser:false`, `notifyShopper:false`), dry run then `--write` on the deployed `b4131c1f`. 3 lines (1640008, 1640007 ×2, each 24.99 − 5.00), 59.97 + 8.98 = 68.95, 3 units, savings 15.00; 2 synthetic products removed, `productsRenamed: 0`, no crowd copy, no watch registration, no drop or queue row. The French label `PANTALON CAT` filled the two products' empty `display_name_fr`. Then by SQL (Supabase connector, guarded on the old value): `receipts.warehouse_id` 84 → 100 (#1720) and the 3 new price points 356224–356226 the same. Reviewed. No notice. |
| 2026-11-13 | `v0leb` | Gloucester (ON) | `#249003 KS SPANISH 29.99`: the phone read no item number (the `#`), and the database fill matched the name alone → Spanish Onion `1325111` | Fixed by hand on the desk by Maxim (2026-11-13) to `4249003` KS SPANISH (sku read `249003`); the receipt closes on its printed 209.39 + 3.38 = 212.77. Root cause **RC-53**, covered by #576 (the printed digits narrow the match first). |
| 2026-11-23 | `r_1795449940077_3n19q` | Saint-Jérôme #529 (QC) | Line 3 `PANTOLON CAT 24.99`: item number on a fold, none read. Photo: top half of `…0008` → `1640008` (CAT pants size 36; the shopper's size on 11-11) | Relinked to 1640008 (desk line-editor engine, Maxim's go); totals unchanged |
| 2026-11-23 | `r_1794688560207_dcm7j`, `r_1793732083123_iiead`, `r_1793911452810_3xtvv`, `r_1794632314163_5put6` | Lévis #1186 and others | RC-64: a printed number Costco publishes (size variant / other product) moved by the catalogue check | Relinked to the printed numbers 1640007, 2039721, 3491555 ×2 (Maxim's go); totals unchanged |
| 2026-11-25 | `r_1795577427681_zgcwd`, `r_1795582017661_wdg2o` | Anjou #1446 (home), Gloucester #1362 | RC-66: Costco app screenshots read by the generic reader (TPDs dropped, first / last row lost; zgcwd 552.10 for 460.69) | `backend/scripts/fixScreenshotReceipts.js` (Maxim: "i will let you handle the datafix"): the Costco parser's reading of each receipt's own capture, applied only because it closes to the printed SUBTOTAL; mode `screenshot` (no admin stamp, no rename, no notice); dry run then `--write` on production. zgcwd 13 → 16 lines (460.69), wdg2o 5 → 6 lines (TH 2PC PJ named by hand: its price prints above the row). Staged drop on RUFFLES ALL cleared (re-staged by the sweep on the corrected line). Purchase type `warehouse`. Not reviewed (auto-approval: not proven — no count on a screenshot). |
| 2026-11-25 | `r_1795577563763_ift49` + `r_1795577546522_lu84o`; `r_1794611155067_n42sv` + `r_1794611285838_blv3e` | Anjou #1446 (home); Pointe-Claire #528 | RC-66b: one receipt shot in two screenshots | Same CLI, merges proven by the printed SUBTOTAL (443.97; 177.48): lu84o keeps 21 lines (tax 49.70 → printed 52.27), ift49 deleted `merged`; blv3e keeps 13 lines (14 articles, as printed), n42sv (reviewed as a separate receipt) deleted `merged`. The 4 drops staged twice on ift49/lu84o's overlap cleared. Migration 0065 (`merged` deletion type) applied to prod first. |

- **2026-11-28 · `r_1795902684598_oqqbn`** (Vaudreuil #1213, 2026-11-22). Stored 971.68 vs paper 989.67; photo read from R2. KIBON 11.99 added (RC-71), BFG 14" 15.99 → 11.99 with its /MULTIPLE 4.00 coupon (RC-70), BISC SABLÉS 5.99 → 15.99 (pen over the price, RC-59). Pending BFG queue row 14369 rejected (the saving was already on the receipt). Verified 989.67 + 64.32 = 1053.99, 56 units. SQL: `backend/data/bad-scan-repairs/2026-11-28-oqqbn.sql`. Parser fix: Priceback #799 (RC-70, RC-71; RC-59 only where the digit survived).

- **2026-12-03 · `r_1796343935867_u7z8k`, `r_1796344151318_2j4ev`, `r_1796344074096_qa59r`** (a new account, Lévis
  #1186). `2j4ev` is the same Costco app screenshot as `u7z8k`, re-dated Nov 30 by the shopper. It was rejected as
  Duplicate on the web desk, which removed its lines and its Nov 30 prices. `u7z8k`'s Nov 6 date was confirmed by its
  printed MACARONS −4.00 (official QC saving Oct 26 → Nov 8) with the new purchase date check
  (`Technical/Screenshot_Date_Fit_And_Shopper_Tips.md`). Both kept receipts were moved from Anjou #1446 to Lévis
  #1186 with Edit details (RC-72), and their 20 prices moved with them. Both were marked reviewed, and the shopper
  got the "receipts approved" tip. No SQL.

- **2026-12-06 · `r_1796593314713_3fb45`** (Pointe Claire #528, pay station, 2026-12-01) and **`r_1796463417370_2zjae`**
  (Sainte-Foy #516, Costco PDF, 2026-11-05). RC-73. 3fb45 stored 6 lines summing 261.09 for a printed SOUS-TOTAL
  105,06 (four voided WAYSPA billed as 3 × 74.99; a HUMMUS, a PITA and a coupon lost to the tilt); 2zjae was $3.00 over
  (the `3,0U-` coupon under the wrapped POMMES AMBRO). The parser was fixed first; each spec is the FIXED parser's own
  reading of the receipt's production capture (c1557, c1470), generated, never typed, and applied only because it
  closes to the printed figures: 3fb45 9 lines, 105.06 + 5.99 = 111.05; 2zjae 37 lines, 626.28 + 25.91 = 652.19.
  `repairBadScanReceipt.js` dry run then `--write` on production (Maxim: "fix the parser and then rerun the receipt
  until it is accepted"). No claim, no drop, no queue row on the changed lines; `markSkipParser` false (readable
  receipts an older parser misread); no notice (the amounts get smaller and right). Specs:
  `backend/data/bad-scan-repairs/r_1796593314713_3fb45.json`, `r_1796463417370_2zjae.json`.
- **2026-12-06 · names only, RC-73.** Seven receipt lines and one product register name carried the pay station's
  banner (`POSTE DE PAIEMENT …`, `ARTICLES …`, `PRE - …`); cleaned by id with the old value as a guard (SQL in
  `Technical/Receipt_Parser_Root_Causes.md` § RC-73). No figure moved.
| 2026-12-11 | `r_1796958365377_w6yso`, `r_1796958424765_kkcry` | Costco online (app screenshot) | NOT bad photos: the app's online-order screen read by the invoice pass (RC-76): "Green" for a wrapped name, type unknown, a warehouse linked to an online order | Guarded SQL (Supabase connector): kkcry line + product 359040 renamed, both type online + warehouse cleared; w6yso keeps the Puma line only (Maxim). Not marked reviewed. |
| 2026-12-11 | `r_1797003981982_mchpq` | Costco (QC) | NOT a bad photo: HOLIDAY CAT's $4.00 TPD lost because Vision read its `/` as `X` (RC-77); lines $4 over the printed subtotal | Fixed by Maxim on the admin desk line editor (12.99 / 16.99). Parser not changed (awaiting go-ahead). |
| 2026-12-13 | `r_1797180415700_f8fle` | Costco Lévis #1186 (QC) | Blurry but readable: a pen dash before two amounts and `4 @ 9.99` read `4 2 9.99` (RC-78); stored 21 lines / 528.86 for 495.35 | Maxim's desk "Save anyway" on PAINS QUINOA's quantity only (1 → 4), kept in review on purpose. Then the deployed app's server re-parse (`receiptServerParse`, mode `reparse`) from capture 1857: 22 lines, 447.53 + 47.82 = 495.35. |
| 2026-12-13 | `r_1797193430802_2xpnc` | Costco app screenshot | Not misread: a proven screenshot held only for its date stamp (RC-79) | None: approved by the screenshot rule once the sweep judges it again under the 2026-12-13 rules. |
| 2026-12-16 | `r_1797370197972_xq69r` | costco.ca order invoice PDF (Roborock #3064552) | Uploaded before #926: the line kept no original price, price points read regular 699.99 (RC-86) | SQL datafix after backups (`backup.roborock_fix_20261216_items/_pp/_cfg`): `receipt_items` 16168 original_price 999.99, watch_enabled false; `price_points` 831797/831798 regular 999.99, on sale. Verified by SELECT. |
| 2026-12-16 | 10 receipts of `1106…6568` + 5 page-2 scans retired | Anjou BCTR #1447, Terrebonne #525, Trois-Rivières #518 (QC Business Centre) | NOT bad photos. **Long receipts flatbed-scanned as 2 pages and stored as 2 purchases** (RC-87, 5 pairs). Plus line misreads (RC-88): `N @` quantities lost, prices shifted a row, coupons and voids not applied, the TOTAL glued to a line after the items-sold count (8 265,31), a handwritten date read as an item | 9 specs in `backend/data/bad-scan-repairs/` (branch `fix/qcbc-receipts-2026-12-16`). Page 1 rewritten with every line first, then page 2 retired with `rejectReceipt()` called directly (no rescan push). 11 pending queue rows on misread lines removed first (the tool refuses `HAS_HISTORY`). Ledger 2026-12-16. |
| 2026-12-16 | `r_1797459159475_m5h0c` | Boucherville #532 (QC, self-checkout) | NOT a bad photo: `AIRPODS 5 138,99` lost, its price moved onto `*ECOFRAIS`, `TAXE 20,90` read as an item `TAKE` (RC-88 b/i); 205,72 for 185,92 | Spec repair |
| 2026-12-18 | `r_1797560718969_az5f3` | Vaudreuil #1213 (QC) | Misread: 14 lines, 17 units, 284.28 for a printed 18 items, 282.64 | Corrected on the desk (15 lines). Root cause RC-95, replayed 2026-12-28: both photos now read right. The stored first reading itself (284.28) could not be reproduced. |
| 2026-12-22 | `r_1797936221963_ye5cj` + `r_1797936253948_zmouu` + `r_1797936285220_gez0r` | Sherbrooke #1367 (QC, Costco PDF via the iPhone's print preview) | NOT bad photos: **one receipt screenshotted page by page from the print preview**, each screenshot two pages interleaved plus the page menu (RC-89). 75 lines, 1 857.15, tax 0.00 on each, coupon numbers stored as item numbers, 4 drops staged on misreads | One-off datafix (Maxim: "consolidate the receipt in 1 receipt only including all the media … do the datafix in prod now"; "should balance to the cent"), dry run then write, backups `backup.rcpt_merge_20261222_*`. `ye5cj` keeps the 50 lines read from the three photos (spec `backend/data/bad-scan-repairs/r_1797936221963_ye5cj.json`, mode `screenshot`): 1 209.89 + 115.17 = 1 325.06, 48 articles, savings 158.00; 43 price points; watch 28 entries; all 7 photos. `zmouu` and `gez0r` deleted `merged` with their 41 lines, 35 price points and 25 watch entries. In all, 6 misread crowd copies and 7 junk products removed. Marked reviewed; no notice. Root-cause fix: Priceback #981 (automatic merge) + Priceback-Admin #53 (the desk's Merge). |
| 2026-12-22 | `r_1797966311011_f5fhy` | St-Hubert #1359 (QC) | NOT a bad photo: BULLES NUIT's $5.00 coupon lost (number split in two words) and the age stamp in its name (RC-90); 267.87 for 262.87 | SQL datafix after backups (`backup.rcpt_f5fhy_*_20261222`): line 18996, price point 913349, crowd copy 913342 deleted, product 438791 renamed. Marked reviewed by Maxim. Parser fixed in Priceback #982. |
| 2026-12-22 | `r_1797991567139_b4g6q` | Surrey #55 (BC) | NOT a bad photo: a voided eco fee (0.85) still billed (RC-91); 320.68 for 319.83 | Line 19103 soft-deleted, marked reviewed (`backup.rcpt_b4g6q_20261222`). Parser fixed in Priceback #982. |
| 2026-12-22 | `r_1796821704961_4jpqw`, `00g7b` (Tretorn) | Costco | Tretorn line priced off the paper | Lines 13709 and 19061 → 29.99 (Maxim: "Restore paper 29.99"); price point added for 4jpqw:1. Marked reviewed. |
| 2026-12-22 | `yyflj` | Costco | A second scan of the receipt already stored as `xs7pe` | Rejected as Duplicate on the web desk (Maxim's choice). The shopper got the push. xs7pe kept its 3 price points. |
| 2026-12-22 | 6 email items of 2026-11-06 (owba4, l2suy, nehyh, cj1k9, ncnub, tv411) | not receipts | Email items left in the review queue | Removed quietly (Maxim): soft-deleted as admin, skip-optimisation, marked reviewed, no push; junk price points 83103/83104 deleted (`backup.rcpt_queue2_*_20261222`). |
| 2026-12-22 | `xdm5f`, `az9w7` (Thorncliffe), `xs7pe`, `pa4ij` | Costco app screenshots | No totals on screen | Kept as full receipts (Maxim): each line checked against the photo, marked reviewed. Note: xdm5f and pa4ij share the 12-14 20:07 barcode stamp, so they may be the same purchase (not yet checked). |
| 2026-12-25 | `r_1798165196866_54hyf` | Vaudreuil #1213 (QC) | A coupon read `300-` for `3.00-` was not taken off (RC-93) | Corrected on the desk: 351.17 + 27.16 = 378.33, 21 items. The false drop it had queued (18314) was superseded; nobody was told. Logged 2026-12-28. |
| 2026-12-27 | `86ln5`, `7x13i`, `hbbzl`, `97pqq`, `4vbj5` | Costco (QC) | Readable, misread (RC-92) | Read from the R2 photos. `lib/badScanRepair` (dry run, then write), `adminEditHeader` for 86ln5's total. Catalogue names restored in the same transaction (an admin repair renames the products of every line that moves). The false SANS LACT drop (queue 18577) superseded, never sent. No notice. Marked reviewed; Good label on 86ln5, 7x13i, 4vbj5. hbbzl (left edge cut) and 97pqq (smudged, no date) left unlabelled. Backup: `backup.rcpt_queue4_20261227`. |
| 2026-12-27 | `ko6rd`, `msern`, `fsx70` | Costco (QC) | Right as stored | Checked line by line against the photo; marked reviewed and labelled Good. |
| 2026-12-27 | `r_1798425562065_r9g4a` | Drummondville #1127 (QC) | Bad print: the first six rows are squashed | A desk save had closed it at 200.82 on misread prices. Corrected to 200.79: BUENOS AIRES 99.04 − 30.00, `*ECOFRAIS` 0.95, SPLENDA 26.99 − 7.00, PUTTERS 8.49. Proof: subtotal, both taxes, 9 items, savings 46.00, and the known prices of all three products. Two wrong crowd prices removed. Skip-optimisation, no notice, no Good label. Backup: `backup.rcpt_r9g4a_20261227`. |
| 2026-12-28 | `r_1798465047024_j90av` | Candiac #556 (QC) | Good photo; the server re-read lost `2 @ 12.99` (CEMOI) | Quantity 1 → 2: 23 articles as printed, 493.27 + 38.28 = 531.55. One false crowd price (25.98) removed. Labelled Good. Backup `backup.rcpt_j90av_yybrh_20261228`. |
| 2026-12-28 | `r_1798465271209_yybrh` | Lévis #1186 (QC) | Curled top: amounts drifted a row, two lines lost | 17 → 19 lines, 285.28 + 16.76 = 302.04; five false crowd prices removed; excluded from parser work. **A drop alert had already gone out on a misread line** (MINI WONTON stored 34.18, told 30.68; really 15.99 → 12.49). The saving (3.50) and its charge were right, so no refund. `force` moves history by PLACE, and a line had been inserted above it, so the alert and queue rows were moved by item number and their price set to 12.49 in the same transaction: a told price above the real one makes the next sweep charge again. |
| 2026-12-28 | `r_1798487428074_30o3m` | Sherbrooke #1367 (QC) | Readable, but marked with pen and pink ink: Vision read `4,00-FP` as `4,00 FP` (coupon stored as an item, neither BFG 26" coupon applied), lost the `/` of MUNCHIES' 2,50 coupon, and read CREME 10% 2,95 as 2.98. The second SALADE LONG was lost too | Read from the photo. `lib/badScanRepair`, dry run then write: 36 → 35 lines, 329.06 + 24.73 = 353.79, 31 items, savings 29.50. One false crowd price (2.98) removed; catalogue names restored in the same transaction. No drop, no claim, no notice. Marked reviewed. Backup: `backup.rcpt_30o3m_20261228`. |
| 2026-12-28 | `r_1798495608933_y2sds` | Lévis #1186 (QC) | NOT a bad photo: prices swapped between lines, total right (RC-96) | Corrected by the server itself once #1000 was live: eight lines as on the photo, 86.55 + 1.52 = 88.07, 6 articles, approved by the app. Wrong price points and crowd copies replaced by the same repair. By hand after it: price-drop tracking turned back on for PAUL BRASSAC (line and watch registration), cause fixed in #1001. No drop, no claim, no notice. Backup: `backup.rcpt_y2sds_20261228`. |
| 2026-12-29 | `r_1798508143919_nocfu` | Niagara Falls #1414 (ON) | Readable, pen across SUBTOTAL: "SUBTO AL" 591.42 stored as an item, 20 lines of 47 (RC-100) | Read from the photo: 47 lines, 591.42 + 13.37 = 604.79, 50 articles, coupons 24.50. Spec `backend/data/bad-scan-repairs/r_1798508143919_nocfu.json`, dry run then `--write`. Names partly under the pen: CKN FRD RICE, MINI CUKES. No claim, no drop, no notice. Backup: `backup.rcpt_nocfu_20261229`. |
| 2026-12-29 | `r_1797100221514_pjx21` | Gloucester BCTR #802 (ON) | NOT a bad photo: two prices swapped, total right (RC-95) | KS WRAP 17.49 → 19.99; DARE CRACKER 11.99 → 9.49 (11.99 less 2.50). 9 other lines kept. 270.46 + 9.61 = 280.07; the HST proves it (13 % of the H lines is 9.61 with 19.99, 9.29 with 17.49). A false crowd price (gift wrap 17.49) removed. No claim, no notice. Spec in `backend/data/bad-scan-repairs/`. Backup, for the three: `backup.rcpt_pjx21_szwwr_lz1hk_20261228`. |
| 2026-12-29 | `r_1798034781970_szwwr` | St-Hubert #1359 (QC) | NOT a bad photo: prices a row off, two lines that are not on the paper, total right (RC-95) | SWEETSIXTEEN 8.49 (10.99 less 2.50), SUCRE 4.19, POULET ROTI 7.99; "DEPOSIT" 2.50 and "UNKNOWN FEE" 0.59 removed. 10 lines, 83.89 + 5.46 = 89.35, 11 articles, savings 14.50. A false crowd price (sugar 6.39) removed. The good French names in the catalogue were kept: see the note under this table. |
| 2026-12-29 | `r_1795534841422_lz1hk` | Pointe-Claire #528 (QC) | NOT a bad photo: BOUNTY 0.50 too high (RC-95) | BOUNTY 26.49 → 25.99 (32.49 less 6.50). 23 other lines kept, with their 3 claims and 4 told drops. 391.01 + 16.32 = 407.33, 23 articles, savings 11.50. Its false missed drop of 0.50 is gone. |
| 2026-12-29 | `r_1797268502553_9sgfp` | Sainte-Foy #516 (QC) | NOT a bad photo: the member row's words read as the first item's name, by builds 4.2.0 to 4.2.4 (RC-95) | By SQL, one name: "W Membre" → OKEEFES (1897722, 29.99), on the line and in the product's French receipt name. The 9 lines, numbers and prices were right already: 106.35 + 7.93 = 114.28. No claim, no notice. Backup: `backup.rcpt_9sgfp_20261229`. |
| 2026-12-30 | `r_1798639442150_wf33v` | Québec #503 (QC) | Clear to a person, soft to the reader: two digits, a coupon's minus and an item number misread on both scans (RC-119) | Read from the photo. AILES 25.99 → 19.99 (its 6.00 coupon), TOMATES 6.99 → 8.99, MOELLEUX BLA 9.49 → 8.49, eggs 129522 → 129572. 15 lines, 191.01 + 8.23 = 199.24, 19 articles, savings 22.50. The bread had a drop told: corrected in place first (the line, its price point, the told price 7.49 → 6.49; the saving stays 2.00, the credits are untouched), then kept by `keepItemIds`. No notice. Spec in `backend/data/bad-scan-repairs/`. Backup `backup.rcpt_wf33v_20261230`. |

**Traps of the repair tool, met on 2026-12-29 and 2026-12-30:**
- `force: true` moves a changed line's history to the new line **at the same place**, not to the same product. When lines are added, removed or
  reordered above it, name the right lines in `keepItemIds`, or move the history by item number (the `yybrh` row).
- A line that changes place writes its printed name onto its product, in the receipt's language. A good catalogue name is lost. Give the line the
  product's present name (`productName`) with `language: "en"`, and compare the names before and after. Correcting an item number on the desk does
  the same to the product it now names.
- `force: true` gives the line a new id. Its claim, its pushes and its queue rows follow. Its charge (`drop:<line>:<cents>` in the credit ledger), its
  lock or unlock, its reminders and its missed drops do not. When only a price is wrong on a line already told, correct that line in place by SQL (the
  line, its price point, the told price), then name it in `keepItemIds` (the `wf33v` row).
