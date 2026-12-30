# Receipt photo quality gate — refuse a hopeless photo before it costs anything

> **Status: built as the *receipt quality check* (2026-10-28) — shadow on every installed build, refusal on demand
> per family.** Maxim, 2026-10-27: *"auto reject receipt with poor quality but i dont want to use it without testing
> it with live and real users receipts … only a flag to appear in the admin console so i can check if the feature is
> refusing only the bad receipts that the app never would have treat it and i want to have a setting in the admin
> console to enable the feature user side when i need (on demand)"*. §0 is what was built; §1–§6 are the 2026-10-12
> design it grew from (Layer 2 + Layer 3, with the arithmetic checks Maxim listed).
>
> Related: `Technical/Receipt_Parser_Root_Causes.md` (what bad photos do to the parse),
> `Operations/Bad_Scan_Receipt_Repair_Runbook.md` (what they cost us afterwards),
> `Technical/Receipt_Parser_Design_Rules.md` §5 (what the shopper is told).
>
> **Read first: "Good scans were refused" (2026-12-28), right after §0.** It measures 90 days of refusals, and holds the
> limits in force today and the rule that a reading the paper proves is never refused for its photo.

## 0. The receipt quality check (built 2026-10-28)

**One set of rules, two places.** `shared/receiptQualityGate.js` (rules v1) judges a receipt as its upload
(`qualityInputFromApiBody`): the lines, the total and tax the phone read, the cleaned OCR and the footer, and the
photo's measures. The **server** runs it in the shadow on every upload from every installed build (the photo measured
on the receipt's linked OCR capture); the **phone** (builds after 3.2.0) runs it before the review step, sends its
verdict with the upload, and refuses the scan when the admin has switched one of its reasons' families on — free,
retake only (Maxim's decision, 2026-10-27).

| Family (admin switch) | Reason | Fires when |
|---|---|---|
| Photo (`RECEIPT_QUALITY_REFUSE_PHOTO`) | `photo_rotated` | more than 50 % of the words carry no upright baseline: upside down or sideways. The measure also says which way (`turnDeg`, 90 / 180 / 270 clockwise), and the phone turns the photo upright before its second reading, so before this check (RC-107, next store build) |
| | `photo_tilted` | the median baseline angle is above **15°** (7° until 2026-12-28) |
| | `photo_faint` | more than **20 %** of the words read with confidence < 0.72 (fading, glare, blur); 15 % until 2026-12-28 |
| | `photo_too_far` | the median word height is below 10 px of a 1200-px-wide frame |
| | `photo_low_angle` | the smaller of the top third's and the bottom third's words is below **0.3×** the other; 0.5× until 2026-12-28 |
| Items count (`…_COUNT`) | ~~`items_sold_unread`~~ | **rules v1 only.** Since rules v2 (2026-10-29) a receipt whose count is not read is ACCEPTED — Maxim: *"even if the item count arent detected, the quality check should accept the receipt"*; the reading confidence marks it amber instead |
| | `items_sold_mismatch` | the printed count (either counter, RC-36) differs from the units read (fees excluded) |
| Totals & tax (`…_TOTALS`) | `totals_unread` | no printed total or tax established |
| | `tax_missing` | a line carries a tax code (`FP`/`F`/`P`/`H`/`G`/`Y`/`B`) but the tax is 0 |
| Adds up (`…_BALANCE`) | `lines_off_total` | Σ lines + tax is more than **10 %** off the printed total |
| Read as an item (`…_ITEM`) | `total_read_as_item` | a line with no item number equals the lines above it (2+) or the printed subtotal/total |
| | `payment_read_as_item` | a line is named like a tender, a balance or an approval |

**Rules v2 (2026-10-29) — one reading of the paper with the reading confidence.** The gate runs the checks of
`shared/receiptChecks` (`Technical/Receipt_Parser_Design_Rules.md` rules 10–11; RC-35 … RC-37), the very ones the
desk's reading confidence and every Gemini proof run, under its own policy (refuse per family switch). The figures
come from the receipt's sections (`shared/costcoReceiptSections`): the final totals block — the `**** TOTAL` row is
the total, the row before it the TAX — and BOTH items-sold counters (the summary's and the footer's). A missing count
is accepted. The server re-judges a verdict a build made with older rules (build 56 runs v1), and `GET
/api/v1/app-status` sends the count family as refusing only to builds past 56 (`X-App-Build`): a v1 build would refuse
an unread count.

**Rules v3 (2026-12-28, Priceback #998): a reading that proves itself is never refused for its photo.** "Proves itself" is
one function, `shared/receiptChecks.provesItself`, used by the phone, the server's own re-read and the desk: the lines and
the tax make the total, the ground rules hold, and either the printed SUBTOTAL is the sum of the lines, or the printed TOTAL
and TAX are the reading's own.

**Established figures (v2).** The paper's final totals block when it closes or prints a figure beside its label; else
the phone's figure when the totals BLOCK prints that amount (v1 accepted it printed anywhere — an item's price could
pass for the total); else the block's in-order reading; else unread. The subtotal not read is total − tax. v1, for the
record: the phone's figure when printed anywhere, else the flat reading when its block closes — the flat text paired a
column-split TOTAL with an item's price (3hhhj "TOTAL 5"), and the uploaded total alone can be the doubled one (3eips,
1,584.88 for 243.73); the count from the footer first, then the raw text.

**Corpus under v2.** The 11 right parses whose photo stops above the count now pass (amber in the reading
confidence). Two known-bad captures refused by v1 only for an unread count now pass, within the 10 % tolerance —
`be1p8` c66 (9.25 % off) and `3mq8x` c84 (0.45 %) — and both are flagged (not green) by the reading confidence;
`t7iig` c260 passes because its upload is now the paper's (the section fence, PR-3). Pinned by
`receiptProdCaptures.test.js` › *every known-bad capture is refused, or accepted and flagged by the reading
confidence — unless its upload is right*.

**Limits** are admin settings (`RECEIPT_QUALITY_*`), served to the app on `GET /api/v1/app-status`, so the trial
tunes them without an app build. Starting values from the committed corpus (`receiptProdCaptures.test.js` › *the
receipt quality check on the corpus*, every verdict pinned):

- **No right parse is refused for a photo, totals, adds-up or read-as-an-item reason.** The right parses reach 7.2°
  of tilt (4qp2s), 6.6 % faint words, 11.4-px glyphs (mebfs) and a 0.72–1.67 height ratio.
- **The count family flags 12 right parses**, each explained by the paper: 11 photos that stop above the items-sold
  line (complete under the old "down to the TOTAL" guidance, incomplete under the new one) and Lévis i7aiw's
  documented unit gap (a weighed pack counted once: 69 for 70). Keep the count family off until the trial clears it.
- **Every known-bad capture is refused but one**: t7iig c259 lost a $4.00 coupon, 8.92 % off — inside the 10 %
  tolerance Maxim set "for now". The photo measures do not separate the curled parser gaps from the right parses;
  their missed lines are caught by the count and adds-up checks, as §4 expected.

**Production backtest (2026-10-28, read-only, last 30 days, `backend/scripts/receipt-quality-backtest.js
--photos`).** 187 receipts, 152 judged (35 out of scope: online, other stores, refunds, rejected): 91 pass, 61 would
refuse. The stored lines are the ones after the shopper's review and any admin repair, so this is the shadow check's
view of an old build.

| Reason | Receipts | What it says |
|---|---|---|
| `items_sold_unread` | 53 | The photos stop above the items-sold line — the guidance was "down to the TOTAL" until now. The count family stays off until the new guide (the app's "How to scan a receipt") has shipped and the trial clears it. |
| `items_sold_mismatch` | 6 | 3 with a 17–40 % gap (lines missing: right refusals); 3 whose lines add up but are 1–2 units off (19 printed, 21 read): to label. |
| `lines_off_total` | 4 | 17–45 % off (igi2v, 34jc2, 6wd4e, tl5wo): lines missing. |
| `totals_unread` | 3 | No total or tax established from the stored text (4i228, f1zo2, i7aiw). |
| `photo_tilted` / `photo_low_angle` | 2 / 1 | **Readings that add up** (u8xbn 8.3° for an 8° limit; 5bvzh a 2.43 ratio, the bottom smaller; xwkjk 12.3°): the photo limits are stricter than these photos needed. Label them, and let the suggestions move the limits. |

No receipt the admin rejected would have passed. Nothing is switched on in the app until a family's line shows no
wrong refusal.

**On the phone (builds after 3.2.0).** `GET /api/v1/app-status` carries `receiptQuality` (the families that refuse,
the limits in the gate's units); the app keeps the last word on the device (`src/services/receiptQualityConfig`) and,
never told, refuses nothing. `scanReceipt`'s last step (`applyQualityCheck`) judges the reading the shopper is about
to review, with the photo measured on the adopted OCR pass (`photoQuality`). The verdict rides with the upload
(`qualityCheck`). A refusing reason in a switched-on family turns the scan into `receiptKind: "poor_quality"`: free
(`rejectionSpendsCredit`), nothing saved, the **"Let's retake this photo"** card naming what went wrong (Retake photo /
How to scan), the guide unfolded, and a best-effort report to Admin · Receipt reading › *Refused in the app*
(`POST /api/receipts/quality-refusals`). The offline receipt queue keeps such a scan as *rejected*, with its reasons
and a Retake button. **"How to scan a receipt"** (`src/components/ReceiptScanGuide`) sits under Photo library / Upload
file, unfolded until the first saved receipt; the old one-line how-to is gone.

**Since 2026-11-06 the refusal is made at Start tracking, never on scan** (Maxim: *"should never be refused on scan
but on 'Start tracking', the app should always give the user the option to edit before refusing"*; RC-43 in
`Receipt_Parser_Root_Causes.md`). `scanReceipt` returns the verdict as `pendingRefusal`, and the review opens with an
amber heads-up card listing the reasons. **Start tracking** runs `applyQualityCheck` again on the reading as edited
(and the expired rule on the saving date). A refusal there offers **Edit** (nothing spent, nothing reported),
**Rescan** or **Cancel**. Rescan and Cancel make it final: the *Refused in the app* report is sent then, and a queued
scan leaves the queue. A quality refusal stays free. No copy mentions credits. A check that cannot run never blocks
the save. A PDF is judged as not a photo, on its rows (RC-41).

**The trial is a training set** (Maxim: *"these data can be a training so when we enable the feature the app have
data as reference"*). Every checked receipt stores every raw measure (`receipt_quality_checks.metrics`, migration
0040) and takes the admin's **Good / Bad** label on the receipt itself (not on the verdict, so a label stays right
when the rules change). Admin · Receipt reading shows a per-reason scoreboard over the labelled receipts (right
refusals, wrong refusals, missed, right passes) and **suggested limits**: the strictest value that refuses no receipt
labelled good. A family's switch should go on only once its line shows no wrong refusal.

**What "Would refuse" says on the desk (since 2026-12-30, Priceback #1016; Maxim: *"all the receipts in the waiting queue are good quality and some
flagged as would refuse"*).** The app would refuse this receipt **as it stands now**. Two conditions: one of its reasons is in a family that is switched
on, and the paper does not prove the reading, which the server may have corrected since. One definition, `receiptQualityCheck.asItStands`, for the list's
badge, the receipt's card and the label's answer; the *Would refuse* filter (`quality_flagged`) is its SQL twin. Before, the badge showed the stored
verdict, judged once for all five families whatever the switches.
- **The stored verdict is never rewritten.** The trial, its scoreboard and its suggested limits read it, for every family.
- The card shows the reasons only the trial counts in one row: *Noted by the trial, not refused* (`noted` in the API).
- To judge a family before switching it on, read its line on the scoreboard, not the filter.

## Good scans were refused: 90 days measured, limits widened (2026-12-28, RC-94, Priceback #998)

Maxim: *"most of them are good and high quality and can be accepted and parsed corretly, find why was these refused and fix
it too, change the receipt rejection configuration if needed, this is a waste of money for possible conversion"*, and *"you
can also check the trial on the last 90 days for a better decision on what to refuse and what to accept"*.

**What was refused.** 840 checks in 90 days, 40 refusals from 30 people. 32 were refused for the photo, and **15 of those 32
had been read right to the cent**. Three reasons:
1. The photo rule never asked whether the reading was right.
2. For those 15 the card said "What we read doesn't match your receipt", which was false, and Edit led nowhere: no edit
   changes a photo.
3. The limits were stricter than the parser needs (second table).

Best example, `r_1798463318826_j574b` (Chicoutimi #536): three photos in 47 seconds. The ones at 9.5° and 9° were read
perfectly and refused. The straight one gave the same nine lines and was kept (134.21 + 13.77 = 147.98).

**What each setting would have done to the 32** (limits: tilt ° / faint % / rotated % / angle %):

| Limits | Still refused | of which read right | Now accepted, read right | Now accepted, misread |
|---|---|---|---|---|
| 7 / 15 / 50 / 50 (before) | 32 | 15 | 0 | 0 |
| 10 / 15 / 50 / 40 | 20 | 6 | 9 | 3 |
| **15 / 20 / 50 / 30 (in force)** | 12 | 1 (a sideways photo) | 14 | 6 |
| 15 / 20 / 100 / 30 | 9 | 0 | 15 | 8 |
| 20 / 30 / 50 / 30 | 9 | 1 | 14 | 9 |
| No photo refusal | 0 | 0 | 15 | 17 |

**How often the first reading is right to the cent, by photo:**

| Measure | Fine | Getting worse | Bad |
|---|---|---|---|
| Tilt | 0–3°: 69 % of 585; 3–5°: 71 % of 55 | 5–7°: 56 % of 27; 7–10°: 8 of 11; 10–15°: 3 of 4 | over 15°: 0 of 3 |
| Faint words | 0–5 %: 70 % of 649 | 5–10 %: 42 % of 24; 10–15 %: 2 of 8; 15–20 %: 1 of 3 | over 20 %: 0 of 5 |
| Angle (small ÷ large words) | 0.65–1: 69 % of 663 | 0.5–0.65: 47 % of 19; 0.35–0.5: 2 of 5 | under 0.35: 0 of 2 |
| Rotated words | | | over 50 %: 1 of 4 |

So a 7 to 15° tilt reads as well as a straight photo. The groups past 7° are small: measure again when they have grown.

**Applied on production 2026-12-28 13:00 Toronto** (`app_config`, no deploy): `RECEIPT_QUALITY_MAX_TILT_DEG` 7 → 15,
`RECEIPT_QUALITY_MAX_FAINT_PCT` 15 → 20, `RECEIPT_QUALITY_MIN_PERSPECTIVE_PCT` 50 → 30. Every build after 3.2.0 gets them at
its next opening. The switches did not change: photo on; count, totals, adds-up and read-as-an-item off. To undo, put the
old values back. The built-in defaults carry the same values since #998.

**Side effects.**
- The desk's `photo_quality` check reads the same limits, so a 7 to 15° photo whose figures all check out can now be
  approved automatically, like a straight one.
- The shared "proves itself" rule is slightly stricter on the tax than the server's old copy: a tax that was not read off the
  paper no longer counts as proof. On the 840 checks, 595 prove themselves instead of 598.
- On the phone, rules v3 comes with the next store build. The limits reach installed builds now.

**Where the refused papers are today** (2026-12-28, 16:45). 9 were never saved. With the parser of RC-95, 5 of them now read right
(834.68, 137.18, 8.49, 324.89, 896.79); 4 of those 5 people have no receipt at all. The other 4 are very faint or sideways photos.

**What the refusals cost.** 7 of the 30 people never saved a receipt afterwards, and 6 of those had never saved any. Of the 17
whose scan really was misread, 11 saved a receipt within the hour, so a refusal that is right does work.

---

## 1. What a hopeless photo costs today

Nothing refuses a photo before OCR. The path a photo takes, and what each step spends:

| Step | Where | Cost of a hopeless photo |
|---|---|---|
| Capture | `ScanScreen` → native document scanner (VisionKit / MLKit, auto-crop + perspective), else plain camera, else gallery (no crop) | shopper time |
| Resize to 1200 px wide, JPEG 0.80 | `ocrService.js` | — |
| Vision OCR | `POST /api/ocr` → Google Vision | **1 Vision unit** (free tier 1000/month, `OCR_MONTHLY_LIMIT`) |
| Parse | on the phone | CPU |
| Second pass at 2000 px when confidence < 1 | `receiptParser.js` | **1 more Vision unit** |
| LLM reconcile (opted-in users) | `/api/ocr-llm` → Gemini | 1 Gemini call (1400/day free) |
| Save | `POST /api/receipts` | **1 scan credit**; wrong lines become price points and watches |
| Repair | runbook / admin desk | an admin session, a datafix, a root-cause entry |

An **unreadable** result (no items, no total) is already refused and free (`receiptRejection.js`). But a photo that is
readable *enough* to produce a wrong receipt passes every gate, which is the expensive case.

## 2. What bad photos look like in production (the corpus, 2026-10-12)

From `__tests__/fixtures/receipts/prod-captures/` (53 captures + the 43 unlinked, abandoned ones) and the repaired
receipts:

| Defect | Example | What it did |
|---|---|---|
| **Zoomed out**: the receipt fills a small part of the frame | mebfs (Brossard #521) ≈ 20% of the frame width; 3mq8x ≈ 28% | 1200 px leaves the glyphs ~12 px tall; digits drop (`991230` for `9911230`), slashes vanish |
| **Tilt** | p2s1a ≈ 8°, ec7p8 ≈ 12° + curl | every price a row off its item (ec7p8, Bugs #314). For p2s1a the remaining mispairing is in the flat-text candidate on every build, not the tilt gate: see RC-12 in `Receipt_Parser_Root_Causes.md` (proof owed) |
| **Fold / crease** | p2s1a, middle rows | faint rows, Vision reads no amount for 4 rows |
| **Sideways / cut off** | 8y5tt c44/c45 (sideways), c42/c43 (cropped above the totals) | no totals to check against |
| **Faded thermal paper** | 6wd4e (top half printed white) | lines missing, the subtotal can't close |
| **Pen marks** | zm6h2 (`#542` crossed), p6cxu | a digit misread |

The readable-but-wrong photos (the expensive ones) were mostly **zoomed out or tilted**. Both can be measured before
parsing, without a model.

## 3. Options, in layers

### Layer 0: capture guidance (free, no rejection)
- Keep the document scanner the default. Today the camera fallback and the gallery path skip auto-crop, and
  those uncropped frames are the zoomed-out ones.
- Show a "fill the frame / hold flat" hint. For a long receipt, offer a second shot of the bottom half instead of
  one far-away shot (that needs stitching or a two-part parse, so it is a separate project).

### Layer 1: before OCR, on the phone (saves a Vision unit)
- **Crop coverage:** the scanner's crop rectangle against the frame. Today only `MIN_SIDE_FRAC 0.05` is checked
  (`autoCrop.js`).
- **Resolution after crop:** too few pixels across the receipt's width means the text will be too small, so ask
  for a closer shot.
- **Blur / exposure:** Laplacian variance and mean luminance. This needs pixel access, which
  `expo-image-manipulator` doesn't give: either a native module, or decoding a small downscaled copy in JS. The
  CPU cost has to be measured on a low-end Android.

### Layer 2: after OCR, before parsing (one Vision unit already spent; saves the retry, the LLM, the credit and the data)
All of these are computed from the Vision answer the app already holds:
- **Glyph height:** median word height in px; below ~14 px the misreads start.
- **Tilt:** the median word baseline angle from Vision's word polygons. The word model currently keeps only
  axis-aligned boxes (`ocrService.js` `_collectWords`), so this needs the polygon kept.
- **Text coverage:** the text bounding box against the image. A small box means zoomed out, so the second read
  should be a **crop to the text** at full resolution, not the whole frame at 2000 px. That swap alone makes the
  existing retry useful on far-away photos at no extra cost.
- **Print quality:** `assessPrintQuality` already measures the share of low-confidence words (`faintPrintRepair.js`),
  but only reports it.
- **Anchors:** COSTCO header, a TOTAL label, SKU-shaped rows. A frame missing the totals is a partial photo.

### Layer 3: after parsing (exists in part)
- Confidence below 0.8 is already "flagged". The review screen's warning should use the same signals, so that "this
  doesn't match your receipt, please check" appears whenever the paper's own arithmetic doesn't close.

## 4. Recommended order (when this is picked up)

1. **Layer 2 first.** It costs nothing new, uses data we already have, and every threshold can be set on the
   committed corpus before anyone sees it. Begin with glyph height and text coverage, the two that explain the
   readable-but-wrong cases above.
2. Pick thresholds with **zero false refusals** on every `ok` capture in `receiptProdCaptures.test.js` (a refusal of
   a good photo costs the shopper more than a flag). Pin the thresholds with a corpus test, the same way the parser
   is pinned.
3. **UX:** a friendly "Retake: hold the phone closer / flatter" card, translated, that names the reason. Always
   offer "Use this photo anyway", and spend no credit on a retake.
4. Layer 1 only after Layer 2's numbers show which pre-OCR check would have caught the same photos.

## 5. How to measure before building

- Compute the Layer-2 metrics for every committed capture (good, `parser_gap`, `partial`, `unreadable`, and the
  unlinked abandoned scans) and put them in one table. The thresholds come from that table, not from guesses.
- The **43 unlinked captures** are scans shoppers abandoned. They are the best evidence of what a "hopeless photo"
  looks like to the people taking them.

## 6. Not decided

- Whether a refused photo spends a scan credit: today an unreadable refusal is free; keep it free.
- Whether to block, or only warn, below the thresholds. This page recommends warning, plus "use anyway".

## App-approved receipts are labelled Good (2026-11-25, Priceback #727 / #728)

Maxim: *"any app-approved receipt always label the receipt with Good receipt automatically"*.
- On approval, `lib/receiptAutoApproval` sets `receipt_quality_checks.labelled_good = true` with `labelled_by` NULL
  (the app's mark), only when the receipt has no label yet. A person's label always wins.
- When the app takes its approval back, it clears only a Good label with `labelled_by` NULL.
- Each `sweepPending` run labels every live app-approved receipt still unlabelled (one set-based UPDATE), so the
  backlog is labelled with no script.
- A receipt with no quality-check row (no photo measured) has nothing to label; its badge still reads Good.
- Desk: the "Not labelled" chip is back as **Quality to label** (server key `quality_unlabelled`), under More
  filters. It now lists what still needs a person's call.
