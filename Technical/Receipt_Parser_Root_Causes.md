# Receipt parser — root causes and their cases

> **What this is:** the register of every root cause behind a production receipt the parser stored wrong, and
> **every case** (receipt) each one produced. It is the input for optimising the parser: a fix is designed against
> the whole case list of its root cause, never against the one receipt that surfaced it.
>
> **Standing rule (Maxim, 2026-10-11):** every production receipt that is repaired by hand (spec, SQL, admin desk
> line editor or the admin *Fix automatically* button) gets its root cause named here and the receipt added to that
> root cause's case table, in the same session as the repair. A new root cause gets a new `RC-n` section. A case
> that a fix later covers is not deleted: it is marked *covered by #PR*. The parser is **not** changed as part of
> the repair unless Maxim asks for it; the section's *Proposed parser change* records what the fix would be.
>
> Started 2026-10-11 with `r_1791693864226_r06sa` (Costco Vaudreuil #1213). Repairs:
> `Operations/Bad_Scan_Receipt_Repair_Runbook.md`. Admin button: `Operations/Receipt_Auto_Fix_Admin_Button.md`.
>
> **This register is the parser's input, not its design.** Every fix designed from it must respect
> `Technical/Receipt_Parser_Design_Rules.md` (Maxim, 2026-10-13): *denoise first, then extract* — the noise (EN and
> FR) is removed before extraction, only the item block and the totals block are parsed, and a new case is handled
> by the noise vocabulary or the block boundaries, never by a one-receipt branch in the extractor.

## How to add a case

1. **Reproduce with the code the shopper ran.** The phone parses; the server stores what that binary made of Vision's
   answer. Replay the live capture (`scripts/exportOcrCaptures.js`, runbook §0b), or — when the capture cannot be
   pulled — rebuild the printed rows from `receipts.raw_ocr` in print order and run them through
   `parseReceiptText`. The replay must reproduce the stored lines **exactly** (same count, same Σ) before a root cause
   is named.
2. **Prove the root cause by neutralising it.** Change only the input shape you blame (never the parser) and show the
   parse then lands on the printed subtotal / total. If it doesn't, there is a second root cause — keep going until
   the arithmetic closes to the cent.
3. **Name the code.** File, function, the commit that introduced it, the first tag that shipped it.
4. **Measure the blast radius in prod** with a read-only query over `receipts.raw_ocr` for the printed shape.
5. Add the row to the case table (and a new section if it is a new root cause).

Case table columns: receipt · store · scanned · build · what was lost · status (repaired how / still wrong).

---

## RC-1 · `unweldSkuSlashName` eats the slash of a short-code `/MULTIPLE` coupon

**Printed shape.** A multi-item coupon prints right under the item it reduces, as its coupon number, a slash and the
word MULTIPLE, with the amount on the same row or the next:

```
2040482 LOLE JOGGER      24.99 B
390384 /MULTIPLE          5.00-
```

Costco prints the coupon number either as **6 digits** (`390384`, `394156` — Vaudreuil #1213, English) or
zero-padded to **10** (`0000392598` — Gatineau #542).

**What goes wrong.** `src/services/costcoReceiptParser.js` runs every line through `preprocess`, which includes
`unweldSkuSlashName` (#398, `ca2be0d`, 2026-10-04): it rewrites `^\d{3,8}\s*/\s*(?=[A-Z][A-Z])` to `"$1 "` to repair a
SKU welded to its name (`8721334/TAPIS NORDIC`). A 6-digit coupon number is inside `\d{3,8}`, so
`390384 /MULTIPLE` becomes `390384 MULTIPLE`. The MULTIPLE rule in `handleCostcoTpdLine` (#402, `be158c9`, same day)
requires the slash (`^\s*(?:\d{6,})?\s*\/\s*MULTIPLES?`), so it never matches, and the coupon amount is dropped. The
item keeps its full price, is **watched at a price the shopper never paid** (a fake-drop risk), and the receipt's
lines add up to more than the printed subtotal.

The 10-digit form (`0000392598 / MULTIPLE`) is out of `\d{3,8}`'s reach, and Kanata's `/ MULTIPLE 5.50 A` has no
number at all — which is why the unit tests of both rules passed: each was tested with a shape the other cannot touch.

**Proof (r06sa).** The receipt's print-order rows run through `main` reproduce the stored parse exactly (37 lines,
Σ 487.76). Prefixing the five coupon numbers with `0000` (nothing else changed) restores all five coupons: −25.00.

**Shipped in:** v3.0.5 and v3.0.6 (both rules first tagged in v3.0.5). Still on `main` as of `7b684c2`.

**Blast radius (prod, 2026-10-11):** 3 receipts carry a short-code `/MULTIPLE` line — all Vaudreuil #1213; every
`/MULTIPLE` coupon on them was lost. Receipts with the 10-digit form (Gatineau #542, Kanata #541) are unaffected.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791169321759_5clwk` | Vaudreuil #1213 | 2026-10-05 | before 3.0.5 (no MULTIPLE rule yet) | `391313/MULTIPLE 2.50-` (FLEECY FRESH) | Repaired 2026-10-08 by spec (Bugs #311); *covered by #476* |
| `r_1791169282395_qvs25` | Vaudreuil #1213 | 2026-10-05 | before 3.0.5 | 2 × `392541/MULTIPLE 2.00-` (muffins) | Repaired 2026-10-08 by spec (Bugs #311); *covered by #476* |
| `r_1791693864226_r06sa` | Vaudreuil #1213 | 2026-10-11 | 3.0.5 / 3.0.6 | 5 coupons, 25.00: LOLE JOGGER 5.00, PEPSI 32 PK 3.50, PORK LOIN 6.00, CRUSH 32 PK 3.50, LOLE FZIP 7.00 | Repaired 2026-10-11 (in-place SQL, spec committed); *covered by #476* (c67–c70 close to the cent) |

**Proposed parser change (not applied — Maxim, 2026-10-11: document only).** In `unweldSkuSlashName`, never rewrite
a line whose word after the slash is a coupon keyword: add a negative lookahead `(?!MULTIPLES?\b|TPD\b|CPN\b)`. A
SKU/name weld whose item is literally named "MULTIPLE…" does not exist on any Costco receipt seen so far. Pin with
the three cases above plus Gatineau's `8721334/TAPIS NORDIC` (must still un-weld) and both 10-digit and number-less
MULTIPLE forms (must stay coupons).

**Fix (applied, 2026-10-21 — Maxim asked for the parser optimisation).** Exactly the proposal, in the Costco parser PR of 2026-10-21 (Priceback #476, `fix/costco-parser-open-root-causes`):
`unweldSkuSlashName` has the negative lookahead `(?!MULTIPLES?\b|TPD\b|CPN\b)`. `8721334/TAPIS NORDIC` still un-welds;
both other MULTIPLE forms stay coupons. With RC-2's fix as well, the four `r06sa` captures (c67–c70) close to the cent,
480.15, confidence 1, and moved from `parser_gap` to `ok` in `receiptProdCaptures.test.js`. All three cases *covered by
#476* (builds from the next release; 3.1.2 and older keep the defect — client code).

---

## RC-2 · A coupon reference read with no slash at all (`39519127003`)

**Printed shape.** A coupon under a produce item (short SKU), printed `395191 /27003` or `395191/27003`:

```
27003 STRAWBERRIES        9.99 N
395191/27003              2.00-
```

**What goes wrong.** Vision read the reference as **one digit run**: `39519127003` (coupon number + SKU, slash
lost). Every coupon pattern needs a `/` between the coupon number and the SKU (`resolveSlashMisreadCouponRefs` only
repairs a slash read as a digit, `resolveDigitMisreadCouponRefs` only a digit read as another digit), so the row is
neither a coupon nor an item; its `2.00-` is dropped. Same consequences as RC-1.

**Proof (r06sa).** With RC-1 neutralised the parse is 462.76 for a 458.76 subtotal. Re-inserting the slash in the
two references (`395191/27003`, `394821/67237`) closes it to the cent: 458.76 + 21.39 = 480.15.

**Shipped in:** every build — no rule has ever handled it.

**Blast radius (prod, 2026-10-11):** 1 receipt.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791693864226_r06sa` | Vaudreuil #1213 | 2026-10-11 | 3.0.5 / 3.0.6 | 2 coupons, 4.00: STRAWBERRIES (`39519127003 2.00-`), CANTALOUPE (`39482167237 2.00-`) | Repaired 2026-10-11; *covered by #476* |
| `r_1791853258418_xzw9x` | Nepean #540 | 2026-10-13 | Android 3.0.6 | DUBLINER's `0000391925 / 33991 2.50-` read `0000391925 33991` (a pen stroke crosses the slash); the geometry pass then merged it into DUBLINER's row (`0000391925 33991 DUBLINER 33991 10.99 2.50-`). Variant: number and SKU **space**-separated, not fused. Proof: with RC-15 neutralised, writing the slash back restores exactly −2.50 | Repaired 2026-10-13 (spec); *covered by #476* (the spaced shape, unit-tested; capture not committed) |
| `r_1791777296528_mebfs` | Brossard #521 | 2026-10-12 | iOS 3.0.6 | SWEETSIXTEEN's 2.50-: the reference read `P 1448438 2.50 - FP D`, slash lost and the bare coupon number deleted by the cleanup (spaced variant), with two margin marks on the row (RC-14). Proof: see RC-14, both shapes must be neutralised | Repaired 2026-10-12 (spec); *covered by #476* |

**Proposed parser change (not applied).** A line that is *only* a digit run of 9–14 digits followed by a negative
amount (same row or next line) is a coupon when its **tail** is the SKU of an item parsed above it **and** its head is
6 digits starting `39`; apply it to that item only if the item is priced above the amount. Both guards are needed:
without the SKU-tail check a UPC-only line would be read as a coupon; without the `39…` head check a 4-digit SKU
could match the tail of an unrelated number.

**Fix (applied, 2026-10-21).** In the Costco parser PR of 2026-10-21 (Priceback #476, `fix/costco-parser-open-root-causes`), a normalisation step before extraction (`resolveSlashlessCouponRefs`, Costco
preprocess) puts the slash back when the coupon number has a coupon's shape (6 digits starting `39`, or `0000` + 6), the
rest is an item number printed on an item row of the same receipt, and the amount (on the row or the next) has a minus.
Two more shapes, from the same root:

- **The geometry never saw it.** `shared/ocrCleanup` deleted `39519127003` from the word list (every 10+-digit word is
  dropped as possibly sensitive), so the phone's rows read a bare `2.00-`. A fused `39…` reference is now kept on a
  coupon row (a minus on the row or the next row); the fixture scrub keeps the same shape, and the four `r06sa` fixtures
  were un-masked from their envelopes (only those words changed).
- **Number and slash both gone** (`mebfs` c85): `1448438 2.50 - FP` under `1448438 SWEETSIXTEEN` reads as that item's
  coupon (`BARE_SKU_COUPON_ROW`), only when the item is printed above.

`r06sa` ×4 and `mebfs` c85 close to the cent; `xzw9x`'s spaced shape is pinned by a unit test (its capture isn't
committed). Cases *covered by #476*.

---

## RC-3 · The stored total is re-derived from the lines instead of the printed TOTAL (≤ 3.0.6)

**What goes wrong.** Builds up to 3.0.6 save `total = Σ lines + tax` when the review screen recomputes, instead of the
TOTAL printed on the paper. So every line-level loss (RC-1, RC-2, a deleted fee row) also corrupts the receipt's total,
and the shopper sees a total that is not on their receipt. **Fixed on `main` by #420 (Bugs #316): the printed total is
locked** — ships with the next binary; old builds keep the behaviour (it is client code, see
`Technical/Backend_Backward_Compatibility.md`).

| Receipt | Store | Scanned | Build | Stored total / paper | Status |
|---|---|---|---|---|---|
| `r_1791646028977_4jfke` | Québec #503 | 2026-10-10 | 3.0.5 | 75.80 / 76.08 (fee rows deleted on the review screen) | Repaired 2026-10-10 (Bugs #316). |
| `r_1791693864226_r06sa` | Vaudreuil #1213 | 2026-10-11 | 3.0.5 / 3.0.6 | 509.15 / 480.15 (RC-1 + RC-2) | Repaired 2026-10-11. |
| `r_1791896364317_u8xbn` | Sherbrooke #1367 | 2026-10-13 | iOS 3.0.6 | 1261.29 / 1315.27 — the parse was right (4 lines, 1143.96); the shopper removed 2 lines on the review screen and the screen re-derived the total | Restored to the paper 2026-10-13 (Maxim). |
| `r_1791931739349_fpnqe` | Sainte-Foy #516 | 2026-10-13 | iOS ≤ 3.0.6 | 78.95 / 85.94 (= 4 stored lines + tax; PAIN HAMB. lost, RC-23) | Repaired 2026-10-14 (SQL). |
| `r_1791933620723_g7ntk` | Nepean #540 | 2026-10-13 | iOS ≤ 3.0.6 | 310.82 / 306.82 (= 16 stored lines + tax; CAD MILK's coupon lost, RC-22) | Repaired 2026-10-14 (SQL). |

**Server-side gap (not applied).** The server could flag (not change) a receipt whose stored total differs from the
TOTAL in its `raw_ocr`; the admin desk's *Fix automatically* button already performs that comparison on demand.

---

## RC-4 … RC-14 · index

The session that shipped PR #427 (`207393a`, first tag v3.1.0) named these on 2026-10-12. The sections below were
written on 2026-10-19 from replays of the committed prod captures (`__tests__/fixtures/receipts/prod-captures/`: c72,
c81–c88) and, for `t09q9`, its committed flat text. The captures were replayed on three builds (`t09q9` on v3.0.6
and `main`):

- **v3.0.6** (`7dfd024`), the build that scanned every case here. `c2b1990`, which is `main` just before #427, parses
  every one of these captures identically.
- **#427** (`207393a`).
- **`main`** (`6709fbe`).

Every neutralisation changes Vision's answer (words or text) and never the parser. "Scanned" is `receipts.created_at`
(UTC). Captures c89 onwards are not committed, so `w0dv6`, `7yckq` and `ejx4g` are not replayed here.

**What "proven" means here.** A case is marked proven only when both hold:

1. The replay with the shopper's code reproduces the stored lines.
2. Neutralising only the blamed shape closes the parse to the printed total.

Some passes were not adopted (c81, c84, c86, c88), so nothing of them was stored. For those, the replay *is* the phone's
parse of that pass.

| RC | Shape | Cases | Status |
|---|---|---|---|
| RC-4 | The cleanup leaves a lone `-` under `**** TOTAL 445.23`, and `detectRefund` reads it as a refund total | `3mq8x` | Fixed #427 (v3.1.0) · proven |
| RC-5 | The validator replaces the TAXE it read with printed TOTAL − Σ lines, so lost lines look closed | `mebfs`, `w0dv6`, `ejx4g`, `t09q9`, `afuor` | Fixed #476 (client) · proven (`mebfs`, `t09q9`) |
| RC-6 | A coupon reference with one SKU digit dropped matches no item | `mebfs` | Fixed #476 · proven |
| RC-7 | A mid-receipt `SOUS-TOTAL / TAXE / TOTAL / Comptant 0,00` block ends item extraction | `mebfs`, `p2s1a` | Fixed #427 · effect proven; `p2s1a` closure owed |
| RC-8 | A coupon row with no two-letter word is folded into an item row on a page that wasn't straightened | `3mq8x` c83, c84 | Open on `main` (c84); c83 *covered by #427* · proven |
| RC-9 | The fixture PII scrub deleted words, so fixtures did not parse like the phone | corpus: `3mq8x` c83, `8y5tt` c47 | Fixed #427 · proven |
| RC-10 | The warehouse is read from the header before the register footer; the cleanup drops `Entr:` | `p2s1a`, `zm6h2`, `8y5tt` | Fixed #427 · proven |
| RC-11 | The cleanup deletes a coupon number that Vision returned as its own word, which defeats the minus-less coupon rule | `3hhhj` c81 | Fixed #476 · proven |
| RC-12 | The tilt gate reads the page median, so a curled band is not straightened | `3mq8x`, `p2s1a`, `w0dv6`, `7yckq` | Gate fixed #427 · proof owed for every case |
| RC-13 | The `account` noise rule drops a tilted row carrying the word `Compte` of the bottom-of-basket banner | `p2s1a`, `4qp2s` | Open · proven (`4qp2s`); `p2s1a` owed |
| RC-14 | Margin marks read as 1–2-character words join item and coupon rows | `3mq8x` c84, `mebfs` c85 | Fixed #476 · proven |

## RC-4 · The cleanup leaves a lone `-` under the TOTAL, and the purchase is saved as a refund

**Printed shape.** A French card slip ends with the footer `IMPORTANT - conserver cette copie` / `pour vos dossiers` /
`COPIE DU CLIENT`, under the payment block that follows `**** TOTAL`. On `3mq8x` c83 (1200px, median glyph height
14 px), Vision placed the footer's `-` 8.5 px below the word that anchors its row (y 1477 → 1485.5).

**What goes wrong.** The failure runs in three steps:

1. **The cleanup leaves the dash behind.** `cleanReceiptOcr` (`shared/ocrCleanup.js`, #127 `02e9ec6`, 2026-07-02)
   rebuilds the text from Vision's words in rows. Each row is anchored on its topmost word, with a tolerance of 0.6 ×
   the median glyph height (8.4 px here). The dash is 8.5 px away, so it becomes a row of its own. The footer row is
   dropped (`important`, `retain-copy`). The lone `-` survives, because the separator rule needs four characters
   (`/^\s*[*\-=_]{4,}\s*$/`). Every payment-block row in between is dropped too, so the cleaned text reads
   `**** TOTAL 445.23` / `-` / the card's tender line (`<card> 445.23`).
2. **`detectRefund` reads it as a refund.** `detectRefund` (`src/services/receiptParsingShared.js`) treats
   `/TOTAL\s+\d+\.\d{2}\s*-/i` as a definitive refund marker. Its `\s*` crosses the newline, and the marker is tested
   before the "positive total ⇒ purchase" guard.
3. **The refund is stored.** `validateReceipt` negates every price and the tax. The review screen then stores
   Σ lines + tax (RC-3): −404.28 − 13.39 = −417.67. The 2000px retry (c84) parsed as a purchase, but a retry is never
   adopted across a refund/purchase flip.

The marker dates from the first app commit (`09ab61f`, 2026-05-08), moved into the shared parser by #11 (`7c19367`).
The cleanup that leaves the dash is #127. First tag: v2.8.2. The defect is in every build up to v3.0.6.

**Proof (c83, v3.0.6).**

1. **Reproduced.** The replay gives exactly the stored receipt: a refund of 27 lines, Σ −404.28, tax −13.39 (stored
   total −417.67 via RC-3).
2. **Dash removed.** Removing only the dash, from both the word list and the text, gives a purchase: 27 lines, 404.28,
   tax 40.95 (derived, RC-5). The 27.56 still missing is RC-8.
3. **RC-8 neutralised too.** 29 lines, 431.84 + 13.39 = 445.23, confidence 1. #427 and `main` parse the untouched
   capture to the same 29 lines.

**Blast radius (prod, 2026-10-19).** Today, 0 Costco receipts have a negative total and 0 have a negative line
(`3mq8x` is repaired). `raw_ocr` holds the cleaned text, so the footer itself cannot be counted: no live receipt's
`raw_ocr` contains `conserver` or `IMPORTANT`, `3mq8x` included. 3 live receipts carry a lone `-` line (`eyrre`,
`c108b`, `r06sa`). None of them sits under a TOTAL, and none matches the v3.0.6 marker.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791776785814_3mq8x` | Sherbrooke #1367 | 2026-10-12 | iOS 3.0.6 | The whole receipt: a 445.23 purchase saved as a −417.67 refund, 27 lines negated and unwatched | Repaired 2026-10-12 (spec); *covered by #427* |

**Fix (applied).** #427 (`207393a`, first tag v3.1.0) changes three things:

- **`detectRefund`.** It accepts the trailing minus only on the amount's own line, and only on the grand total
  (`hasGrandTotalTrailingMinus`).
- **`isRefundText`.** It tests the label line and the next line separately.
- **`syncService.mergeServerIntoLocal`.** A purchase repaired on the server stops being a refund on the phone.

Builds up to 3.0.6 keep the old marker. In the 14 days to 2026-10-17, 13 iOS shoppers were still on 3.0.6
(`Technical/Price_Drop_Audit_3.1.2.md`).

**Proposed parser change (not applied).** Denoise completely: a punctuation-only row that lies within one glyph height
of a row dropped as noise, and inside that row's x-span, is part of that row and is dropped with it.

**Server-side gap (not applied).** Flag a receipt saved with a negative total whose `raw_ocr` carries no refund marker
(`APPROVED - REFUND`, `REMISE D'ACHAT`, a negative article count). Flag it only; don't change it.

## RC-5 · The validator books lost lines as tax: printed TOTAL − Σ lines replaces the TAXE it read

**Printed shape.** Any receipt whose lines were misread (lines lost, a coupon unapplied) while its TOTAL and TAXE were
read right.

**What goes wrong.** Step 2 of `validateReceipt` ("printed-total authority", `src/services/receiptValidator.js`) takes
over when all of these hold:

- a printed total was read;
- Σ lines ≤ printed + 0.02;
- the gap printed − Σ lines is within the province's tax cap;
- the parse does not add up.

It then sets `tax = gap` and `total = printed` (`taxDerivedFromPrinted`). The TAXE the parser read is discarded, the
line error is booked as tax, and the receipt closes on screen with no flag. The design rules forbid exactly this
(step 4: "never balanced by re-deriving a tax or a total"). The step came in with #133 (`c1fe69a`, 2026-07-04), first
tag v2.8.2, and is identical on v3.0.6 and `main`.

**Proof.** Each replay reproduces the stored tax exactly. The parser's own reading of the printed tax is in the same
result, before the validator replaces it:

| Capture | Build | Tax read | Tax after the validator | Σ lines vs paper |
|---|---|---|---|---|
| `mebfs` c85 (adopted) | v3.0.6, `main` | 22.52 | **15.02** (stored) | 305.48 for 297.98 |
| `t09q9` (flat text) | v3.0.6 | 19.23 | **4.23** (stored) | 203.79 for 188.79 |
| `3mq8x` c84 (not adopted) | v3.0.6, `main` | 13.39 | 34.45 | 410.78 for 431.84 |
| `3hhhj` c81 (not adopted) | v3.0.6, `main` | 68.92 | 58.92 | 637.58 for 627.58 |
| `mebfs` c86 (not adopted) | v3.0.6 / `main` | 22.52 | 9.73 / 37.51 | 64.97 / 282.99 for 297.98 |

Neutralising only the line losses gives the read tax back:

- **`mebfs` c85, RC-6 alone:** tax 20.02.
- **`mebfs` c85, RC-2 + RC-14 alone:** tax 17.52.
- **`mebfs` c85, all three:** 297.98 + 22.52 = 320.50, confidence 1 (v3.0.6 and `main`).
- **`t09q9`, `/1177620` → `/1177820` (RC-20):** 188.79 + 19.23 = 208.02 on v3.0.6. `main` has read it right since
  #432.

**Blast radius (prod, 2026-10-19): not measured.** Only 13 of the 102 live Costco receipts have their printed tax on
the label's own line in `raw_ocr`. None of those 13 differs from the stored tax, and on all 13 the lines equal the
printed subtotal. Quebec registers print the totals labels-first (`TAXE` and its amount rows apart), so a same-line
regular expression does not read the others. The measure would replay every live `raw_ocr` through `parseReceiptText`
and compare the tax it reads with `receipts.tax`. Rows where the two differ, and where the stored lines plus the stored
tax equal the stored total, are this root cause.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791777296528_mebfs` | Brossard #521 | 2026-10-12 | iOS 3.0.6 | Tax saved as 15.02 for the printed 22.52; two coupons lost (RC-6; RC-2 + RC-14) | Repaired 2026-10-12 (spec); *covered by #476* |
| `r_1791823503830_w0dv6` | Sherbrooke #1367 | 2026-10-12 | iOS 3.0.6 | Tax 34.87 for 13.39 (= 445.23 − the 410.36 of stored lines) | Duplicate soft-deleted 2026-10-13 |
| `r_1791853201148_ejx4g` | Barrhaven #1263 | 2026-10-13 | Android 3.0.6 | Tax 13.98 for 0.00 | Repaired 2026-10-13 (spec); `main` still reads tax 7 (O-3) |
| `r_1791933708024_t09q9` | Gloucester #1362 | 2026-10-13 | iOS ≤ 3.0.6 | Tax 4.23 for 19.23 (FLATWRE's 15.00 coupon lost, RC-20) | Repaired 2026-10-14 (SQL); the RC-20 trigger *covered by #432* |
| `r_1792607830954_afuor` | Nepean #540 | 2026-10-21 | not recorded | Tax 1.81 for the printed 5.81 (= 160.67 − the 158.86 of stored lines): CRMYDILLPCKL's `0000396742 / 1647794` 4.00- coupon lost (O-4) | Not repaired yet |
| `r_1792728413893_vi24j` | Windsor #534 | 2026-10-23 | iOS 3.1.2 | Tax 19.86 for the printed 45.35 (= 796.14 − the 776.28 of stored lines; RC-26 to RC-29) | Repaired 2026-10-23 (spec); *covered by #476* (next binary) |

**Proposed parser change (not applied).** In step 2:

**Fix (applied, 2026-10-21, client).** In the Costco parser PR of 2026-10-21 (Priceback #476, `fix/costco-parser-open-root-causes`), `validateReceipt` step 2 keeps a tax that was read
(positive, within the province cap) and flags the receipt `printedTotalMismatch` instead of booking the gap as tax; the
total stays the printed one, so the review screen's existing *"the lines add up to … but the receipt's total is …"*
warning shows. The tax is still derived when none was read or it read 0.00 (the pinned "missing tax" shape), when it is
over the cap (a mispaired column), when the printed SUBTOTAL proves the lines right, or when the printed SUBTOTAL and
the read tax do not make the printed TOTAL. Corpus: one golden moves, `3mq8x` c84 (tax 11.39 → the paper's 13.39). The
confidence score is computed before the validator, so no flag changes. New case: `afuor` (2026-10-21, tax 1.81 for 5.81).
Builds up to 3.1.2 keep the old behaviour.

- Keep a tax that was read and is within the province cap.
- When Σ lines + the tax read is not the printed total, flag the parse (`printed_total_mismatch`) and leave the tax as
  read.
- Derive the tax from the printed total only when no tax was read, or when the amount read is above the cap. A
  mispaired column is the case the step was written for.

This is client code, so builds up to 3.0.6 keep the old behaviour.

## RC-6 · A coupon reference with one SKU digit dropped matches no item

**Printed shape.** Brossard #521 printed `9911230 TH CHAUS.8PQ` twice, each line with its own 5,00- coupon. Vision read
the second coupon's reference as `0000393334/991230`: SKU 9911230 with one digit missing.

**What goes wrong.** No item number on the receipt is 991230, so the coupon matches nothing and its 5.00- is dropped.
`resolveDigitMisreadCouponRefs` (`src/services/costcoReceiptParser.js`, #416 `8324e9f`, first tag v3.0.6) repairs a
reference only when it has the same length as an item number and is one digit away from it
(`s.length === ref.length && oneDigitApart`). That covers a substitution, never a deletion, and is unchanged on `main`.
No rule has ever handled a dropped digit, so the defect is in every build.

**Proof (`mebfs` c85, v3.0.6 and `main`).**

1. **Reproduced.** The replay gives exactly the stored 19 lines, Σ 305.48.
2. **Digit written back.** Changing only `/991230` to `/9911230` takes exactly 5.00 off: 300.48.
3. **With RC-2 + RC-14 neutralised too.** 297.98 + 22.52 = 320.50, confidence 1.

**Blast radius (prod, 2026-10-19).** A read-only query found every live coupon reference whose SKU is on no item line
of its own receipt and that becomes an item number by inserting one digit. It found 2 receipts:

- **`mebfs`:** 1 of its 1 references.
- **`vf7c7`:** 2 of its 7 references (Gloucester #1362, scanned 2026-10-18).
  `/38342` stands for 438342 ORG GUAC and `/670109` for 1670109 SCLPD POTATO. Its stored lines carry both coupons
  (11.99 with original 15.99; 8.49 with original 10.99), so nothing is lost there. How they got there is not
  established: an admin reviewed the receipt 11 minutes after the scan.

The same query lists one-digit substitutions, the RC-16/RC-20 shape: `t09q9` (RC-20), `xzw9x` (RC-16), and `o5f38` (2)
and `0l4w3` (1), which were not checked.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791777296528_mebfs` | Brossard #521 | 2026-10-12 | iOS 3.0.6 | The second TH CHAUS.8PQ coupon, 5.00- | Repaired 2026-10-12 (spec); *covered by #476* |

**Proposed parser change (not applied).** Teach the same normalisation step (denoise, before extraction) the deletion
case. Rewrite a reference that is one digit shorter than an item number on the receipt, and equals it with one digit
deleted, to that item number, only when all of these hold:

**Fix (applied, 2026-10-21).** In the Costco parser PR of 2026-10-21 (Priceback #476, `fix/costco-parser-open-root-causes`), `resolveDigitMisreadCouponRefs` learned the deletion: exactly one item number
equals the reference with one digit put back, the item is printed above the coupon, and — when both amounts are on the
rows — priced above it (a labels-first Quebec page prints neither on the item row, so the price guard applies only when
it can be read). A substitution candidate still wins. Pinned: `mebfs` c85 (−5.00, then closes with RC-2 + RC-14),
`vf7c7`'s `/38342` → 438342 and `/670109` → 1670109, and the RC-16 / RC-20 substitutions unchanged. *Covered by
#476*.

- that item number is the only candidate;
- the item is printed above the coupon;
- the item is priced above the coupon amount.

Pin it with:

- `mebfs` c85, which must take off 5.00;
- `vf7c7`, whose two references must rewrite to 438342 and 1670109;
- the RC-16 and RC-20 substitution cases, which must not move.

## RC-7 · A mid-receipt totals block ends item extraction

**Printed shape.** A Quebec register can print a whole block in the middle of one transaction and keep ringing items:

```
SOUS-TOTAL      147,36
TAXE              0,00
**** TOTAL      147,36
Comptant          0,00
```

The final SOUS-TOTAL, NOMBRE D'ARTICLES VENDUS and TOTAL RABAIS prove it is one transaction (Boisbriand #546:
147.36 + the `Bas du panier` block = 325.27, 22 articles; Brossard #521: 64,97 after three items, 297,98 in all).

**What goes wrong.** `parseReceiptEngine` stops item extraction at `findTotalLineIndex`
(`src/services/receiptParsingShared.js`). That function returns the first grand-total line. It was added by commit
`99d524f` (2026-05-26) and moved by #11 (`7c19367`); first tag v2.8.2. Everything printed below the block is lost, and
the printed total is read from the block, so the judge scores every candidate against the wrong total.

**Proof.**

- **`p2s1a` c87 (adopted, v3.0.6).** The replay reproduces the stored 8 lines (86.12, tax 4.99; total 91.11 via
  RC-3). Removing only the block's 8 words (`SOUS-TOTAL 147.36`, `TAXE 0.00`, `**** TOTAL 147.36`, `Comptant 0.00`)
  gives 12 lines, 311.75, line for line #427's and `main`'s parse of the untouched capture.
- **`mebfs` c86 (not adopted).** v3.0.6 stops after 2 lines (64.97). With the block removed it reads 18 lines,
  277.99. On `main` the untouched capture reads 19 lines, 282.99.
- **`mebfs` c85 (adopted).** It escaped: Vision read the block's `74,70` as `74770`, so the block was not recognised.

**Closure owed (`p2s1a`).** The 12 lines do not close to 325.27, and the remaining shapes can't be neutralised from
this capture:

- tender lines are read as items (`Remise Exécutif 146.69`, `-MONNAIE 9.97`);
- `4,19` is read as `1.19`;
- four rows on the faded fold have no amount in the OCR;
- AMIRA's 20.00- is dropped (RC-13);
- BATON CELERI's 6.99 sits on CONCOMBRES (RC-12, proof owed).

On `main` the untouched capture also reads no printed total (`no_printed_total`). None of these is isolated.

**Blast radius (prod, 2026-10-19).** 2 live receipts print two grand-total labels (`\*{3,}\s*-?\s*TOTAL` twice):
`mebfs` and `p2s1a`. Both are repaired.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791777296528_mebfs` | Brossard #521 | 2026-10-12 | iOS 3.0.6 | Nothing stored (the adopted 1200px pass read past the block); the 2000px pass stopped after 2 lines (3 of the 20 articles) | Repaired 2026-10-12 (spec); *covered by #427* |
| `r_1791814977185_p2s1a` | Boisbriand #546 | 2026-10-12 | Android 3.0.6 | The 8 articles printed below the block | Repaired 2026-10-12 (spec); *covered by #427* for the block; still does not close on `main` (see above) |

**Fix (applied).** #427 adds `dropIntermediateTotalsBlocks` (Costco preprocess, on both the geometry rows and the flat
text); first tag v3.1.0. It removes a block only when both of these hold:

- a grand-total row is followed by a zero tender within two rows;
- item rows resume before a later grand total.

A final block, a block paid in cash, and a labels-first block are left unchanged.

## RC-8 · A coupon row with no two-letter word is folded into an item row on a page that wasn't straightened

**Printed shape.** A Quebec coupon row prints only its reference and amount, under the item it reduces:

```
31759 CREVETTES             23,57
0000395030 / 31759           4,00-
1170833 ALLEGRO 9 %          9,99
<number>/1170833             2,00-
```

The coupon row has no word of two letters or more, and often not even a tax flag.

**What goes wrong.** Pass 2 of `reconstructRowsFromAnnotation` (`src/services/receiptGeometry.js`, #27 `0e25784`,
2026-06-03, first tag v2.8.2) treats a row with no word of two letters or more as a stray cell. It folds such a row
into the nearest name row within 1.6 median glyph heights. #413 (`da56eae`, v3.0.6) exempts coupon rows from the fold
only on a straightened page.

On c83 (median 14 px, so pass 1 tolerance 8.4 px and fold gap 22.4 px), the two coupon rows sit 17 px and 16.6 px under
their items. Each becomes a row of its own in pass 1 and is folded back in pass 2. The welded words are emitted left
to right, so the coupon's slash and SKU interleave with the item's name:

```
31759 / CREVETTES 31759 23,57 4,00-
<number>/1170833 1170833 ALLEGRO 9 % 9.99 2,00-
```

No item or coupon pattern reads either row (`splitWeldedCouponRows`, #400 `de640ec`, v3.0.5, expects the item's SKU
and name first). Both items and both coupons are lost: 23.57 − 4.00 + 9.99 − 2.00 = 27.56. On c83 the cleanup had
also deleted CREVETTES's coupon number (RC-11's shape).

**Proof (v3.0.6).** For the neutralisation, each coupon row gets a two-letter tax-flag word right of its amount: `FP`,
as Quebec registers print it (`20.00 - FP` on `p2s1a`). Pass 2 then leaves the row as a row of its own. No other word
and no part of the parser changes.

- **c83, adopted.** With RC-4 neutralised: 29 lines, 431.84 + 13.39 = 445.23, confidence 1. This is line for line
  #427's parse and the hand-read spec (SKU and line total, 29 of 29), with no straightening at all. Control: a
  one-letter flag (`F`) keeps the rows foldable, and the parse stays at 404.28.
- **c84, not adopted.** It folds the same two rows: `31759 CREVETTES / 31759 23.57 4.00- 9` and
  `1170833 / ALLEGRO 1170833 9 % 2.00- 9.99`. With RC-14's marks removed (including a stray `9`) and the same two
  flags: 29 lines, 431.84 + 13.39 = 445.23, confidence 1. `main` gives the same result. The steepest band of c84 is
  0.018, below #427's 0.02 gate, so `main` does not straighten it and the fold stays on.

**Blast radius (prod, 2026-10-19): not measured.** The fold works on Vision's word geometry, which only the captures
carry (R2), not `raw_ocr`.

- **Exposure.** 43 live receipts carry a coupon reference (134 references). Each such row is folded whenever the page
  isn't straightened and the row has no two-letter word.
- **Measure.** Count the coupon rows that pass 2 folds, across the R2 captures.
- **`w0dv6`.** The same paper, scanned again, lost the same CREVETTES / ALLEGRO pair. Its capture is not committed, so
  it is not a proven case.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791776785814_3mq8x` (c83, 1200px, adopted) | Sherbrooke #1367 | 2026-10-12 | iOS 3.0.6 | CREVETTES 23.57 with its 4.00-, ALLEGRO 9.99 with its 2.00-: 27.56 | Repaired 2026-10-12 (spec); *covered by #427* (c83 is straightened, so its coupon rows are exempt) |
| `r_1791776785814_3mq8x` (c84, 2000px, not adopted) | Sherbrooke #1367 | 2026-10-12 | iOS 3.0.6 | CREVETTES 23.57 and ALLEGRO's 2.00- | Nothing stored; still lost on `main` |

**Proposed parser change (not applied).** Never fold a coupon-reference row (`COUPON_REF_ROW`), whether or not the
page was straightened. It is a printed row of the item block, not a stray cell. The code comment keeps level pages
folding because the welded-coupon splitters are tuned to that shape, and three committed receipts (one of them
`5pg85`) move without it. The regression set is those three receipts plus c83 and c84 (c84 also needs RC-14).

## RC-9 · The fixture PII scrub deleted words, so fixtures did not parse like the phone

**Shape.** This is not a printed shape. The tooling that turns a live capture into a committed fixture deleted every
bare word of 10 or more digits and every card mask:

- `scrubWords` in `scripts/captureReceiptOcr.js` (#27 `0e25784`, 2026-06-03);
- then `dropSensitiveWords` in `scripts/lib/receiptPiiScrub.js` (#300 `2debdcd`, 2026-08-26).

A deleted word changes how the geometry rows cluster, and a Quebec coupon number (`0000395030`) is a word the parser
reads. Every replay of a production bug therefore ran on input no phone had seen. This is tooling only; it never
shipped in a binary.

**Proof (`3mq8x` c83, v3.0.6).** The faithful fixture reproduces the phone's refund (27 lines, Σ −404.28).
Re-applying the old drop to it (232 words → 225, 7 dropped) gives a purchase: 404.28, tax 40.95. With those words
gone, two payment-block fragments become rows between the TOTAL and the dash, and RC-4 disappears from the corpus.

**Blast radius.** Corpus only. #427 rebuilt 22 prod-capture fixtures. The faithful rebuild changed what two of them
parse to, and the 112 existing goldens did not move.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791776785814_3mq8x` c83 fixture | Sherbrooke #1367 | 2026-10-12 | fixture tooling | It parsed as a purchase while the phone saved a refund, so RC-4 was invisible in the corpus | Rebuilt by #427 |
| `r_1791573195154_8y5tt` c47 fixture | Boisbriand #546 | 2026-10-09 | fixture tooling | It hid a banner weld on the first item | Rebuilt by #427; the weld scrubbed in `costcoReceiptNoise.fr.js` |

**Fix (applied).** #427 (first tag v3.1.0) changes the fixture tooling:

- **Mask, don't drop.** `maskSensitiveWords` turns digits into 9 and card tails into X.
- **Coupon numbers kept.** Costco coupon numbers (`COUPON_NUMBER_RE = /^0{3,4}3\d{5}$/`) stay verbatim.
- **Fixtures rebuilt.** `scripts/rebuildOcrCaptureFixtures.js` rebuilds them from the local envelopes.
- **Fidelity test.** `receiptFixtureFidelity.test.js` requires a fixture to parse exactly like its envelope (53/53).

## RC-10 · The warehouse is read from the header before the register footer

**Printed shape.** The Quebec header prints the city and the number on two lines (`Boisbriand` / `#546`). At the
bottom, the register prints its line `Entr:546 Trm:… Trans:… OP:…` and the transaction footer
`2026/10/10 12:05:26 546 …`. On `p2s1a` c87, Vision read the header as `Boinbr Land` / `#516`.

**What goes wrong.** `extractWarehouseId` (`src/services/receiptParsingShared.js`) reads the cleaned text, and two
things go wrong:

- **The `Entr:` line never reaches it.** The cleanup's `trans-seq` rule
  (`/\b(?:SEQUENCE|SEQ|BATCH|TRANS(?:ACTION)?)\s*[:#]/i`, #127, v2.8.2) drops the row because it carries `Trans :`.
  The `Entr` pattern (#367 `6755437`, first tag v3.0.1) is dead on these receipts. On c87, the cleanup's rows even put
  the word `Entr` on a row of its own.
- **The header pattern wins before the footer.** The Title-Case header pattern `[A-Za-zÀ-ÿ]{3,20}\s+#\s*(\d{3,5})`
  (#131 `e8b0db0`, 2026-07-03, v2.8.2) matches `Land` + newline + `#516`, because `\s+` spans the newline. The footer
  pattern (#398 `ca2be0d`, v3.0.5) is tried last.

So the receipt, its price points and its watches were filed under Sainte-Foy #516.

**Proof (c87, v3.0.6).** The replay reads 516, as the scan stored it. Writing the header as `#546` gives 546; removing
the header number gives 546, read from the footer. The 8 lines do not move. #427 reads 546 from the untouched capture.

**Blast radius (prod, 2026-10-19).** 48 of the 102 live receipts carry a register number in `raw_ocr` (`Whse:`,
`Entr:` or the transaction footer), and 0 of them disagree with the stored warehouse (`p2s1a` was repaired before the
query). #427's corpus diff found two more wrong readings. Prod stored the right number for both, so they are corpus
cases only:

- `zm6h2`: 3542 → 542 (a pen stroke over the header);
- `8y5tt` c45: 544 → 546.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791814977185_p2s1a` | Boisbriand #546 | 2026-10-12 | Android 3.0.6 | Filed under Sainte-Foy #516 with its 27 price points and its watches | Repaired 2026-10-12 (guarded SQL: receipt and 27 price points moved to #546); *covered by #427*. **The shopper's phone still showed Sainte-Foy on 3.1.2 (reported 2026-10-21):** not this parser cause but a sync one: the hydrate merge never took the server's warehouse, so the phone's own 3.0.6 reading stayed. Fixed on the client (Bugs #340, `hotfix/sync-server-authoritative-header`) |
| `r_1791125306407_zm6h2` (corpus) | Gatineau #542 | 2026-10-04 | not recorded | The replay read 3542; prod stored 542 | *Covered by #427* |
| `r_1791573195154_8y5tt` c45 (corpus) | Boisbriand #546 | 2026-10-09 | Android 3.0.5 | The replay of the 2000px capture read 544; prod stored 546 | *Covered by #427* |

**Fix (applied).** #427 (first tag v3.1.0) reads the footer right after the `whse` / `Entr` lines.

**Proposed parser change (not applied).** Identify before denoising (design rules, step 1). Read the warehouse from the
register line and the footer on the raw text, before the cleanup drops the `Trans :` row, and use the header only as a
fallback.

## RC-11 · The cleanup deletes a coupon number that Vision returned as its own word, which defeats the minus-less coupon rule

**Printed shape.** `0000394188 / 469627  5.00- H` under `469627 FERRERO 48CT  21.99 H`, the last item before
SUBTOTAL. On `3hhhj` c81 (1200px), Vision lost the minus (`5.00`) and returned the coupon number as its own word.

**What goes wrong.** Three steps lose the coupon:

1. **The cleanup deletes the number.** `SENSITIVE_WORD_PATTERNS` (`shared/ocrCleanup.js`, #127 `02e9ec6`, v2.8.2)
   deletes every bare word of 10 or more digits from the geometry. The coupon number goes, and the row becomes
   `/ 469627 5.00 H`.
2. **Pass 2 folds the row into SUBTOTAL.** Median glyph height is 43 px, so the fold gap is 68.8 px. The row is 64.9 px
   from SUBTOTAL's row and 65.5 px from FERRERO's, so it is folded into `SUBTOTAL / 469627 627.58 5.00 H`.
3. **No rule can read it.** The minus-less coupon rule (`unsignedCouponRow`, #413 `da56eae`, v3.0.6) needs the number
   (`^\s*\d{6,}\s*\/{1,2}\s*(\d{3,8})…`).

FERRERO keeps 21.99, and the 5.00 is read as a positive "Unknown item": +10.00.

**Proof (v3.0.6 and `main`).** c81 reads 23 lines, 637.58, tax 58.92 (read 68.92; RC-5). Either of two
neutralisations closes it: restoring the minus, or writing the reference as one word (`0000394188/469627`), which the
cleanup keeps. Each gives 22 lines, 627.58 + 68.92 = 696.50, confidence 0.95 (missing date). That is exactly c82, the
2000px pass the phone adopted and stored.

**Blast radius (prod, 2026-10-19).** In `raw_ocr`, 89 of the 134 live coupon references have a space before the slash,
on 34 of the 43 receipts that carry one. In the flat text that means the number is a word of its own, which is the
shape the cleanup deletes. None of the 134 lost its slash. Damage also needs a lost minus or a fold, which only the
captures show: not measured.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791753175518_3hhhj` (c81, 1200px, not adopted) | Gloucester #1362 | 2026-10-11 | Android 3.0.6 | FERRERO's 5.00- unapplied, and a positive 5.00 "Unknown item" | Nothing stored (c82 adopted, right against the paper); *covered by #476* |

**Proposed parser change (not applied).** Two changes:

**Fix (applied, 2026-10-21).** In the Costco parser PR of 2026-10-21 (Priceback #476, `fix/costco-parser-open-root-causes`), both halves, narrowed by the corpus:

- **Keep Costco's coupon number** only when its row reads as the coupon: the number first, then `/ <sku>` or
  `/ MULTIPLE` (`COUPON_REFERENCE_ROW_RE`). Kept on any row, it landed in front of item names on `3mq8x` c84's tilted
  band and was read as ALLEGRO's SKU; the Costco preprocess also drops a coupon number that an item number and more text
  follow (`dropCouponNumberBeforeSku`), never one followed by its slash (`0000389137 / PUREX` stays a coupon). #413's rule
  (a minus-less coupon needs its barcode) is unchanged — it is the barcode that now survives.
- **Respect the totals block** for a SUBTOTAL / TAX / TOTAL row that already carries its amount. A totals label with no
  amount still takes the fold: the unreadable `5pg85` is flagged through it.

`3hhhj` c81 now reads 22 lines, 627.58 + 68.92 = 696.50, confidence 0.95 (no date — as c82): `parser_gap` → `ok`.

- **Keep Costco's coupon number.** Exempt `^0{3,4}3\d{5}$`, the shape #427's fixture scrub already keeps verbatim,
  from the cleanup's sensitive-word deletion. It is a public promotion code, not PII.
- **Respect the totals block.** Pass 2 never folds a row into a totals-label row (`SUBTOTAL`, `TAX`, `TOTAL`): that is
  a block boundary.

## RC-12 · The tilt gate reads the page median, so a curled band is not straightened

**Printed shape.** A curled or tilted photo whose slope changes down the page. `p2s1a` c87 is about 0.21 at the top
left and about 0.07 lower down (#427's measure). `3mq8x` c83 is level except for one band.

**What goes wrong.** `deskewWords` (`src/services/receiptGeometry.js`, #413 `da56eae`, 2026-10-09, first tag v3.0.6)
gates on the page-wide weighted median of neighbour-pair samples (a word and its nearest right-hand neighbour on the
same line). The first pass needs 0.075; a score-gated second pass needs 0.02. At a steep tilt the same-line test
rejects real pairs, and a page median hides a steep band:

| Capture | v3.0.6 page median (samples) | #427 steepest band |
|---|---|---|
| `3mq8x` c83 | 0 (83): never straightened | 0.024: straightened in the second pass |
| `3mq8x` c84 | 0 (84) | 0.018: not straightened on `main` either |
| `p2s1a` c87 | 0.0205 (124): second pass only | 0.212: first pass |
| `p2s1a` c88 | 0.042 (131): second pass only | 0.209 |
| `mebfs` c85 / c86 | 0 (127) / 0 (131) | 0.046 / 0.043 |

**Proof owed, for every case.**

- **`3mq8x`: no price was a row off.** With RC-4 and RC-8 neutralised, the unstraightened rows give all 29 lines, line
  for line the spec (RC-8). Straightening the page also closes c83: on v3.0.6 when the page is rotated by 0.08 so that
  v3.0.6's own gate fires, and on #427. It closes because straightening turns on #413's coupon-row exemption, not
  because rows were mispaired.
- **`p2s1a`: the stored mispairing is in the flat candidate.** BATON CELERI is lost and its 6.99 sits on CONCOMBRES.
  The parse adopted on v3.0.6, #427 and `main` alike is the flat candidate (`geometryUsed: false`). #427 straightens
  the geometry rows, and BATON CELERI takes its 6.99 there, but the rows below stay a row off and that candidate still
  loses. Feeding v3.0.6 the words already levelled by #427 changes nothing.
- **`w0dv6` and `7yckq`.** Their captures are not committed.

**Blast radius: not measured.** The gate works on word geometry, which only the captures carry.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791776785814_3mq8x` (c83) | Sherbrooke #1367 | 2026-10-12 | iOS 3.0.6 | Not an RC-12 loss: the 27.56 is RC-8 | *Covered by #427* (its straightening turns RC-8's exemption on) |
| `r_1791814977185_p2s1a` (c87) | Boisbriand #546 | 2026-10-12 | Android 3.0.6 | Not established: BATON CELERI lost, its 6.99 on CONCOMBRES (flat candidate) | Repaired 2026-10-12 (spec); the same pairing on #427 and `main`; proof owed |
| `r_1791823503830_w0dv6` | Sherbrooke #1367 | 2026-10-12 | iOS 3.0.6 | 410.36 for 431.84 (CREVETTES, ALLEGRO and their coupons, AILES DE POU, BOUNTY's TPD) | Duplicate soft-deleted 2026-10-13; closes on `main`, *covered by #427* as a whole; cause not isolated |
| `r_1791853110451_7yckq` | Barrhaven #1263 | 2026-10-13 | Android 3.0.6 | Every price a row off (2000px adopted), `/MULTIPLE 7.00-` lost | Spec 2026-10-13; on `main` the sum closes but the first two rows stay mispaired (O-1) |
| `r_1792728211191_tv798` (c265, c266) | Windsor #534 | 2026-10-23 | iOS 3.1.2 | A curled photo: every coupon row welded onto the next item row (`0000394669 1931258 AVEENO / 97700 BW 40.00- 19.99 H`); 727.35 / 741.35 for 750.79 with #480 | Deleted by the shopper, who rescanned (`vi24j`, c268); both captures pinned `parser_gap` (flagged); proof owed |

**Fix (applied).** #427 (first tag v3.1.0) makes three changes:

- **Each word's own baseline.** The geometry reads the slope of each word from Vision's polygon (`wordSlopeSamples`;
  needs at least 12 words carrying one).
- **The steepest band.** The gate reads the steepest band of the page (a window of 6 glyph heights, at least 5 samples)
  instead of the page median.
- **Traced rows.** Each word is traced to the centre line through its nearest words' baselines (`traceWords`).

A page whose steepest band is under 0.02 (c84) is still not straightened, and RC-8 applies to it.

## RC-13 · The `account` noise rule drops a tilted row carrying the word `Compte` of the bottom-of-basket banner

**Printed shape.** French registers print the bottom-of-basket count (`BOB Count` in English) as a banner between
items, `***** Compte bas du panier N *****`, and a trailer at the end, `Compte total bas du panier - N`.

**What goes wrong.** The `account` noise rule (`shared/ocrCleanup.js`, `/\b(?:ACCT|ACCOUNT|COMPTE)\b\s*[:#]?/i`, #127
`02e9ec6`, first tag v2.8.2) was written for the payment block's `COMPTE : <card type>`. Its colon is optional, so the
word `Compte` anywhere drops the whole row. On a level page the banner is a row of its own and dropping it is harmless
(c52, c77). On a tilted band, the cleanup's row anchoring splits the banner across the rows of an item or a coupon:

- **`4qp2s` c72.** The banner splits into `bas du panier 8.99` (phrase scrubbed, `8.99` kept) and
  `***** Compte FLAKES`. The `account` rule drops the second row, so the item row reads `427383 CORN 8.99`.
- **`p2s1a` c87.** `***** - Compte bas du 20.00 - FP` is dropped (c88: `**** - Compte bas 20.00 - FP`). That row
  carries AMIRA's 20.00- coupon.

The English banner words (`BOB`, `COUNT`, `BOTTOM`, `BASKET`) are banner vocabulary (`BANNER_WORD_RE`). `COMPTE` is not
banner vocabulary, only a noise-row trigger, so this happens on French receipts only.

**Proof.**

- **`4qp2s` c72 (v3.0.6 and `main`).** The totals already closed: 16 lines, 556.34 + 65.74 = 622.08, confidence 1.
  Dropping only the word `Compte` restores `CORN FLAKES`, with the totals unchanged.
- **`p2s1a`: proof owed.** Dropping `Compte` changes nothing measurable. On v3.0.6, RC-7 ends extraction above the
  row; on `main`, AMIRA itself is not among the 12 lines.

**Blast radius (prod, 2026-10-19).** `raw_ocr` is the cleaned text, where the banner phrase is already scrubbed (0 live
receipts contain `panier`). Counted instead by its `Compte total` trailer, 8 live receipts carry the banner: `lav05`,
`0l4w3`, `p6cxu`, `4qp2s`, `8wims`, `p2s1a`, `u8xbn`, `o5f38`. Of those:

- **`p6cxu` (c52) and `8wims` (c77):** the banner is on its own row, so nothing is lost.
- **`u8xbn`:** parses right (RC-3's table).
- **`lav05`, `0l4w3` and `o5f38`:** not checked.

One live receipt prints the English `Bottom of Basket` / `BOB`.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791723518253_4qp2s` | Sherbrooke #1367 | 2026-10-11 | iOS 3.0.6 | Product 427383's catalogue name saved as `CORN` | Repaired 2026-10-13 (spec renamed it); *covered by `hotfix/receipt-total-fence-footer`* (c72 reads `CORN FLAKES`) |
| `r_1791814977185_p2s1a` | Boisbriand #546 | 2026-10-12 | Android 3.0.6 | AMIRA's 20.00- coupon | Repaired 2026-10-12 (spec); *covered by `hotfix/receipt-total-fence-footer`* (c87 applies the coupon, 69.99 → 49.99); the capture stays a parser gap for its other rows (RC-12) |
| `r_1792722373237_t7iig` | Rimouski #1720 | 2026-10-23 | not recorded | Stored right (the pass that was kept); 3 of its 4 passes lost a line — the banner, split over three rows, took `ESSUIE 25.99` (c261) or LEMON's row with it | Not repaired; *covered by `hotfix/receipt-total-fence-footer`*: c261 and c262 close to the cent; c259/c260 are RC-12 (the curl shifts the totals block a row down) |

**Fix (applied, `hotfix/receipt-total-fence-footer`, 2026-10-28; Maxim: *"Add to the noise cancelation … and the
equivalent values in french"*).** The French count banner is denoised as a banner (design rules, step 2):

- **Scrubbed inline.** `FR_BOB_COUNT_RE` (`COMPTE (TOTAL )?BAS DU PANIER` and its count — eaten only behind
  whitespace, `=` or the closing asterisks) joins `BANNER_NOISE_RES`, so a welded item or coupon keeps its words; the
  footer's `Compte total bas du panier=1` goes with it. A framed banner may end with its count
  (`***** Compte bas du panjer 1 ******`), whatever its misread words.
- **By reading order.** A curled photo spreads the banner over several rows (`t7iig` c262: `***** ESSUIE 25.99 FP` /
  `Compte bas du` / `2014600 panier 1 ******`), so no row holds the phrase. Vision still reads its words one after
  another, so they are matched on that sequence and leave the geometry before the rows are built. This banner only:
  taking every banner out that way changed how a tilted page is straightened and cost `x850x` a right line.
- **The `account` rule narrowed** to the payment line it was written for: the label and its separator (`COMPTE:`,
  `ACCT:`, `ACCOUNT #`), or alone / with a card brand when OCR lost the colon (`COMPTE MASTERCORD`, the app's
  `Account` tab).
- **A row left with nothing but decoration** once the member number is gone (the `Bas du panier` banner's opening
  `*********`) is dropped: it welded onto the first item and pushed its SKU off the row start.
- **Proof.** Golden snapshot: `4qp2s` c72 `CORN` → `CORN FLAKES`; `p2s1a` c87 applies AMIRA's 20.00- coupon; `t7iig`
  c261 goes from one line (0.4) to both lines closing to the cent (1.0), c262 gets its SKU back (0.9 → 1.0). No `ok`
  capture changed. The keep-the-minus concern did not arise: the coupon's minus survives on every capture.

## RC-14 · Margin marks read as 1–2-character words join item and coupon rows

**Printed shape.** Marks outside the printed column: pen ticks, a fold, the paper's edge. Vision returns each one as a
word of one or two characters:

- **`3mq8x` c84** (median glyph height 23 px; the text spans x 731–1266):
  - `1` and `'` at x 203–247, height 44 (1.91 × median), slope 0.31, on NESTLE's row;
  - `=` at x 1929–1976, height 48 (2.09 ×), on KS BEUR.NOIX's row;
  - a stray `9` at x 1456–1476, height 16 (0.70 ×), with no baseline from Vision, on CREVETTES's coupon row.
- **`mebfs` c85** (median 12 px; the text spans x 520–755):
  - `P` at x 397–413, height 18 (1.5 ×);
  - `D` at x 781–942, height 150 (12.5 ×).

  Both sit on SWEETSIXTEEN's coupon row.

**What goes wrong.** `reconstructRowsFromAnnotation` (`src/services/receiptGeometry.js`, #27 `0e25784`, first tag
v2.8.2) clusters every word by its height on the page alone, wherever it sits across. A mark therefore joins the row
at its height, and the row stops matching its pattern:

- `1 ' 2942699 NESTLE 130CT 26.49 FP`: the item number is no longer at the row start, so NESTLE's 6.50- coupon is not
  applied.
- `1290439 KS BEUR.NOIX 9.99 =`: the item is lost.
- `/ 31759 4.00- 9`: CREVETTES's coupon is unreadable.
- `P 1448438 2.50 - FP D`: SWEETSIXTEEN's coupon is lost. Here the slash was also lost and the cleanup deleted the
  bare coupon number (RC-2's spaced variant).

**Proof (v3.0.6 and `main`).**

- **`mebfs` c85, adopted.** Removing the two marks alone changes nothing. Writing the reference back as one word with
  its slash (`<number>/1448438`) alone changes nothing. Both together take off 2.50 (302.98). With RC-6 as well:
  297.98 + 22.52 = 320.50, confidence 1.
- **`3mq8x` c84, not adopted.** Removing `1 '` applies NESTLE's coupon: 404.28. Removing `=` as well brings back
  KS BEUR.NOIX 9.99: 414.27. With the stray `9` gone too and RC-8 neutralised: 431.84 + 13.39 = 445.23, confidence 1.

**Blast radius: not measured.** The marks are word geometry. The measure is a sweep of the R2 captures for 1–2
character words outside the item columns' x-span, which a cloud session cannot reach.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791776785814_3mq8x` (c84, 2000px, not adopted) | Sherbrooke #1367 | 2026-10-12 | iOS 3.0.6 | NESTLE's 6.50- (`1 '`), KS BEUR.NOIX 9.99 (`=`), CREVETTES's 4.00- (`9`) | Nothing stored; *covered by #476* (all three; ALLEGRO's coupon remains, RC-8) |
| `r_1791777296528_mebfs` (c85, 1200px, adopted) | Brossard #521 | 2026-10-12 | iOS 3.0.6 | SWEETSIXTEEN's 2.50- (with RC-2) | Repaired 2026-10-12 (spec); *covered by #476* |

**Proposed parser change (not applied).** Treat this as an image problem, handled in geometry (design rules): before
rows are built, drop any word of one or two characters whose box lies wholly outside the item block's x-span by more
than one median glyph height. Height is not a criterion, since c84's `9` is smaller than the print.

**Fix (applied, 2026-10-21).** In the Costco parser PR of 2026-10-21 (Priceback #476, `fix/costco-parser-open-root-causes`), `dropMarginMarks` (`receiptGeometry.js`, before rows are built):
a 1–2 character word wholly outside the 2nd–98th percentile x-span of the 3+-character words is dropped when it is more
than **3** median glyph heights away (the documented marks sit 9.7–31 away) or over 3× the print's height (`mebfs`'s
`D`). The corpus forced both thresholds: at one glyph height it dropped a tax flag on `4qp2s` c72 (`ER`, 1.2 away) and the
`2 @` quantities of the `i7aiw` PDF. PDF coordinates (normalised) are skipped. `mebfs` c86 closes to the cent; `3mq8x`
c84 goes from 21.06 short to 2.00 over (NESTLE's coupon, KS BEUR.NOIX, CREVETTES's coupon recovered; ALLEGRO's 2,00- is
still lost to the tilted band — RC-8) and stays flagged.

- **Measuring the span.** The span comes from the rows that carry an item number and an amount, by percentiles. The
  marks themselves sit on item rows, so a plain minimum and maximum would include them.
- **Regression set.** Pin with c84 and c85, plus a receipt whose tax flags (`FP`, `H`) sit at the right edge of the
  span; those flags must stay.

---

## 2026-10-13 · October receipts review — cases

Maxim's triage: `admin_reviewed_at IS NULL` and **purchase date** in October. 13 live receipts; 7 right against their
paper (`21xro`, `bjkt6`, `t67po`, `xc09c`, `p6cxu`, `8wims`, `3hhhj`) and stamped reviewed; 6 handled below. Every
case was replayed through the parser **of the build that scanned it** (worktrees at `v3.0.5` / `v3.0.6`) and
reproduced the stored lines exactly before a cause was named, then replayed through `main` (`207393a`).

| Receipt | Store | Scanned | Build | What was wrong | Cause | On `main` | Repair |
|---|---|---|---|---|---|---|---|
| `r_1791823503830_w0dv6` | Sherbrooke #1367 | 10-12 | iOS 3.0.6 | Same paper as `3mq8x` re-scanned 13 h later: 410.36 lines, tax 34.87 (paper 431.84 / 13.39 / 445.23); CREVETTES + ALLEGRO + coupons, AILES DE POU, BOUNTY's TPD lost | RC-12 unproven: the same paper's `3mq8x` c83 turned out to be RC-8, not RC-12 (see RC-8 and RC-12, 2026-10-19), and this capture is not committed, so its own cause is owed; #427 as a whole closes it + RC-5 (tax) | Closes to the cent (431.84, 29 lines) — *covered by #427* | **Duplicate soft-deleted** (Maxim): 25 price points removed, 22 watch entries removed, reviewed + skip-optimisation |
| `r_1791853110451_7yckq` | Barrhaven #1263 | 10-13 | Android 3.0.6 | 253.89 for 246.89: every price a row off its item (2000px pass adopted), `0000390266 /MULTIPLE 7.00-` lost, catalogue names corrupted (`.111854336482 SHEEP YOGURT`, `SAFE OIKOS 3X 24C`, `DUBLINER CATCH`, `STAR`) | RC-12 likely (#427 realigns the rows; not isolated per fix) | Sum closes (240.30) and the coupon applies, **but** the first two rows are still mis-paired: SHEEP YOGURT's 9.99 on OIKOS's SKU, OIKOS SKU-less — see *Open cases* O-1 | Spec, `--write` |
| `r_1791853201148_ejx4g` | Barrhaven #1263 | 10-13 | Android 3.0.6 | Tax 13.98 invented (paper 0.00), BARTLETT and both coupons lost, three SKUs truncated (10893, 197372, 171600). A **pen stroke** runs down the SKU column | OCR damage (pen) + RC-5 | Still wrong: total 226.34, tax 7 — O-3 | Spec, `--write`; 3 junk products deleted |
| `r_1791853644536_szw1y` | Barrhaven #1263 | 10-13 | Android 3.0.6 | 313.36 for 354.32: two coupons glued to the next item rows, MARBLE CHEDD + CROISSANT lost, VOID block mis-read, `**KS TOWEL**` read as banner → "Unknown item", 4 coupons lost | Several — O-2 | 340.29 / 350.28 for 348.28 — O-2 | Spec, `--write`; 3 synthetic products deleted |
| `r_1791896364317_u8xbn` | Sherbrooke #1367 | 10-13 | iOS 3.0.6 | 1261.29 for 1315.27, 2 of 4 lines | **Not the parser**: 3.0.6 parses all 4 lines to the cent (confidence 1); the shopper removed RUFFLES REG and RECHARGE 10P on the review screen and the screen re-derived the total — RC-3 | — | Restored to the paper (Maxim, same call as `4jfke`) |
| `r_1791841333433_eql4t` | Pointe-Claire #528 | 10-12 | iOS 3.0.5 | Lines and totals right; product 2974611 named `DEBUT PRÉ - LECTURE ARTICLES SOULIER ADID` | Pre-scan banner welded into the first item name (3.0.5) — the noise rule's textbook case | *Covered by 3.0.6* (banner scrubbed) | Spec, `--write` (label restored) |

All repairs: `markSkipParser: false` (readable photos — fixture candidates), no stock notice; custom notices #3–#5
drafted for approval (`backend/data/shopper-notices/2026-10-13-october-receipts-reviewed.json`).

### Open cases — reproduced, cause not yet isolated

The standing rule asks for proof by neutralisation before a root cause is named. These were reproduced exactly on
the shopper's build, but the first neutralisation **did not close**, so no RC number is assigned yet. They are the
first test cases for the denoise-first rework (`Receipt_Parser_Design_Rules.md`).

- **O-1 · `7yckq` c94 — first rows mis-paired.** The member line and the first item row overlap on the crumpled
  paper; Vision reads `176.111854336482` (SKU 1763195 fused with the member number). On `main` SHEEP YOGURT's 9.99
  lands on SKU 2743612 and OIKOS is SKU-less. Removing the fused token, or replacing it by `1763195`, does **not**
  restore the pairing → a second cause in the row pairing of the first two rows.
- **O-2 · `szw1y` c103/c104.** Three shapes: (a) `VOID` + `359241 CHOCOLA MILK 11.99-` after two identical lines —
  c103 loses the item entirely; (b) a coupon row read *above* its item (`0000393972/195047` before `195047 VEGGIE
  STRAW`) — c103 leaves it unapplied; (c) TRAD HUMMUS's coupon `0000394544/358 34` (pen circle splits the SKU) —
  joining it to `358234` does **not** restore the coupon on `main`. c104 also reads the TOTAL as 356.32.
- **O-3 · `ejx4g` c95/c97 — pen stroke down the SKU column.** Names lose their first letter, coupon references split
  at the stroke, and on `main` the parse reads tax 7 (the `TOTAL DISCOUNT(S) $ 7.00` value is the only 7.00 printed)
  and total 226.34. Partly an image problem (rule 6 of the design page); the tax read is a parser problem.

Captures exported locally (`__tests__/fixtures/receipts/prod-captures/…__c89`–`c107`), **not committed**: each needs
a ground-truth entry in `receiptProdCaptures.test.js` before it can join the corpus (the paper truths are in the
specs above).

---

## 2026-10-13 (afternoon) · remaining receipts — cases

Maxim's selection for "the remaining receipts to fix": `admin_reviewed_at IS NULL AND (purchase_date + 30) >= CURRENT_DATE
AND deleted_at IS NULL` (the price-adjustment window). 5 receipts. Each was read off its photo (R2 original, or the live
capture's image) and proved with the receipt's own arithmetic; the two wrong ones were replayed through **v3.0.6** (the
build that scanned both, per the capture envelope) and reproduced exactly before a cause was named, then through `main`
(`68d6017`, same result).

| Receipt | Store | Purchase · scanned | Build | Paper vs stored | Cause | Repair |
|---|---|---|---|---|---|---|
| `r_1791168728568_er1cc` | Vaudreuil #1213 (digital receipt) | 09-24 · 10-05 | — | Right: 513.33 + 72.83 = 586.16 (B lines 486.36 → GST 24.32, QST 48.51). Only `2787084 LAUNDRY 0.00 B` is not stored — a free line, not in "ITEMS SOLD = 9", nothing to watch | — | Stamped reviewed |
| `r_1791237035698_6czgq` | Vaudreuil #1213 (FR, photo cropped at both ends) | 09-22 · 10-05 | — | Right: 11 lines 160.27; FP 49.45 + F 23.99 → TPS 3.67 + TVQ 4.93 = 8.60; 168.87. Header, date and warehouse are not on the photo (the shopper's choice is kept). Detected as Costco only through its `TPD/` line (RC-15 blast radius) | — | Stamped reviewed |
| `r_1791723359114_xuxbv` | Sherbrooke #1367 | 09-19 · 10-11 | iOS 3.0.6 | Right: 34.78 + 69.99 − 15.00 = 89.77; TVQ 5.49 + TPS 2.75 = 8.24; 98.01 | — | Stamped reviewed |
| `r_1791723518253_4qp2s` | Sherbrooke #1367 | 09-19 · 10-11 | iOS 3.0.6 | Lines and totals right (556.34 / 65.74 / 622.08); 3 catalogue names garbled: `Bas du pobler BATTERIE KS`, `CORN`, `- FAL IRON` | RC-18, RC-13, RC-19 | Spec `--write` (`language: fr`, 3 products renamed, BISCOFF kept: it had a drop notification) |
| `r_1791853258418_xzw9x` | Nepean #540 (self-checkout) | 09-27 · 10-13 | Android 3.0.6 (2000px c100 adopted) | 323.97 for 129.74: BAGELS stored at the TOTAL 129.74, a `for your records` line at 129.74, 4 items and 3 coupons (11.50) lost | RC-15 + RC-16 + RC-2 + RC-17 | Spec `--write`: 11 lines, 1 synthetic product and 1 crowd copy of the bad parse removed |

**Proof for xzw9x, by neutralisation** (only the input changed, never the parser; v3.0.6 and `main` agree):
adding the missing `COSTCO` line alone → all 11 items with the right prices (Σ 134.09), still no coupon; then each
coupon reference repaired alone restores exactly its own coupon (`/2158319`→`/2158349` −3.00, `33991`→`/33991` −2.50,
`/FULL ZIP`→`/203764` −6.00); all four together close to the cent: 122.59 + 7.15 = 129.74.

## 2026-10-21 · `afuor` (Nepean #540) — cases

Reported by Maxim minutes after the scan: *"PAY STATION"* in a product name, and the admin desk's *Fix automatically*
proposed merging the two `39602 PICKEREL` lines.

| Printed (paper) | Stored | Cause |
|---|---|---|
| `*** PAY STATION ***` banner, then `39602 PICKEREL 23.30` | line 1 named `PAY STATION PICKEREL` | RC-18 (the banner is in no vocabulary) |
| `1647794 CRMYDILLPCKL` `2 @ 8.99` `17.98`, `2 @ 2.00`, `0000396742 / 1647794` `4.00-` | 17.98, no coupon | **O-4**, open |
| SUBTOTAL 154.86, TAX 5.81, TOTAL 160.67 | lines 158.86, tax **1.81**, total 160.67 | RC-5 (the 4.00 booked as tax) |
| two packs of `39602 PICKEREL`: 23.30 and 20.85 | two lines (right) | — the parser folds a repeated SKU only at the same unit price |

**Not the parser — the admin button (Bugs #338, Priceback #475).** Gemini's proposal folded the two PICKEREL packs into one
"quantity 2" line: `receiptAutoFix.groupQuantities` folded every repeat of an item number, whatever its price, and its
prompt said *"ALWAYS group a quantity on ONE line"*. The same proposal kept the stored `PAY STATION PICKEREL` (a known
SKU keeps its stored name), and `readPrintedFigures` read this receipt's labels-first totals block as TOTAL **154.86**,
so even a right proposal would have been refused (`total_on_paper`).

**O-4 · open — reproduced: no.** The flat replay of `raw_ocr` through `main` **applies** the 4.00 coupon (13.98), so the
loss is on the geometry path the phone ran; the capture (R2) could not be pulled from this session (`railway run` was
refused by the permission classifier). Next step: `railway run -e production node scripts/exportOcrCaptures.js
--receipt r_1792607830954_afuor`, replay `<receipt>__c<id>`, and neutralise. Suspects, unproven: the `2 @ 2.00` multi-unit
coupon line printed between the item and its reference; the coupon number (10 digits) deleted by the cleanup, leaving
`/ 1647794` + `4.00-`.

## RC-15 · Store not detected when the COSTCO logo is cut off the photo

**Printed shape.** A receipt photographed from just under the logo: Vision's first line is `WHOLESALE` (or `S` +
`WHOLESALE`), and nothing else on the paper says "Costco" — Ontario self-checkout receipts print no `TPD/`, no
`Warehouse #`, no phone.

**What goes wrong.** `detectStore` (`src/services/receiptParsingShared.js`) matches `/costco/`, `kirkland signature`,
`warehouse #N`, `TPD/`, `BCTR`, `BUS CTR` or Costco's 1-800 number. None is on this paper, so the scan runs the
**generic** parser: the Costco parser, its word-geometry rows and its coupon rules never run. On xzw9x the flat text
carries the lower half as an amounts-first block (9 amounts incl. SUBTOTAL/TAX/TOTAL, then 9 labels); the generic
pairing gave BAGELS the TOTAL 129.74, made a line of the footer's `for your records` at 129.74, and lost MADE GOOD BA
(its labels-first pair) and every coupon. Detection list since #11 (`7c19367`, 2026-06-01) — every build.

**Proof.** Replay of c100 on v3.0.6 reproduces the stored 8 lines / 316.82 / 323.97 exactly; inserting `COSTCO` above
`WHOLESALE` (nothing else) gives all 11 items right.

**Blast radius (prod, 2026-10-13):** 15 Costco receipts carry no `costco` anywhere in their OCR (`hc05z`, `eyrre`,
`um44q`, `0rf1m`, `fzwp2`, `c108b`, `oxb04`, `jeji6`, `pspjb`, `f3ivl`, `6wd4e`, `sgftf`, `xzw9x`, `6czgq`, `xc09c`);
they depend on the other patterns (6czgq was caught by `TPD/`). Which of them fell to the generic parser was not
measured.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791853258418_xzw9x` | Nepean #540 | 2026-10-13 | Android 3.0.6 | The Costco parse: 4 items, 3 coupons, BAGELS priced at the TOTAL | Repaired 2026-10-13 (spec) |
| `r_1793110284881_3eips` | Nepean #540 (self-checkout) | 2026-10-27 | iOS 3.2.0 (55) | The Costco parse: the generic parser kept 4 of 13 items at pre-coupon prices + 2 payment lines (RC-33); 1584.88 for 243.73 | Repaired 2026-10-28 (spec) |

**Proposed parser change (not applied).** Identify, don't guess: detect Costco from what every Costco receipt prints
in its header and footer — `WHOLESALE` on the logo line, the register footer `Whse:N Trm:N Trn:N OP:N`, and Costco's
GST/HST number `121476329RT` (printed on every Canadian receipt seen). This is step 1 of the design rules (identify
from wherever the store prints it). Pin with xzw9x c99/c100 and a non-Costco receipt that prints "wholesale".

## RC-16 · Coupon reference with a SKU digit misread survives on the full pipeline

**Printed shape.** `0000391656 /2158349` read `0000391656 /2158319` (4 → 1), over `3.00- H`.

**What goes wrong.** `resolveDigitMisreadCouponRefs` (`costcoReceiptParser.js`, #416 `8324e9f`, first in v3.0.6) is meant
to rewrite exactly this: one item number on the receipt (2158349) is one digit away. Run **alone** on the geometry rows
of c100 it does rewrite the row correctly — but in the full `parseReceiptText` run (with RC-15 neutralised) the coupon
stays unapplied, and repairing the digit in the input restores it (−3.00). Where the pipeline bypasses or undoes the
resolver was **not isolated** this session.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791853258418_xzw9x` | Nepean #540 | 2026-10-13 | Android 3.0.6 | MADE GOOD BA's 3.00- | Repaired 2026-10-13 (spec) |

**Next step (not a parser change yet).** Trace c100 + `COSTCO` through `parseCostcoWarehouseReceipt` to find which pass
(geometry vs flat choice, labels-first re-zip) sees the unrewritten line.

## RC-17 · A name-referenced coupon whose description is not the item's printed abbreviation

**Printed shape.** `0000389150 / FULL ZIP  6.00- H` under `2037641 NAUTICA FZIP  28.99 H`.

**What goes wrong.** The keyword-less "coupon names the ITEM" rule in `handleCostcoTpdLine`
(`costcoReceiptParser.js`, #400 `de640ec`, first in v3.0.5 — built for `0000389137 / PUREX` over `PUREX COLD`) applies
the coupon only to the latest item whose name contains the coupon's text **as a whole word run**. `FULL ZIP` is not in
`NAUTICA FZIP`, so the 6.00 is dropped and the item is watched at a price the shopper did not pay.

**Proof.** With RC-15 neutralised, replacing `FULL ZIP` by the item number restores exactly −6.00.

**Blast radius (prod, 2026-10-13):** 5 live receipts carry a `<number> / <WORDS>` coupon line (`a1ngm`, `f3ivl`,
`tl5wo`, `sgftf`, `xzw9x`); not checked one by one.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791853258418_xzw9x` | Nepean #540 | 2026-10-13 | Android 3.0.6 | NAUTICA FZIP's 6.00- | Repaired 2026-10-13 (spec) |

**Proposed parser change (not applied).** When no item contains the whole description, match the item directly
above the coupon if its name shares the description's last word or its initial-letter contraction (`FULL ZIP` →
`FZIP`), and it is priced above the amount. Never "whatever came last" without that link.

## RC-18 · A misread section banner is not denoised and is welded into the next item's name

**Printed shape.** Quebec self-checkout: `********* Bas du panier ***********` above the first item; Vision read
`Bas du pobler`, and the banner sits on a tilted band.

**What goes wrong.** The geometry pass merges the banner's words into the `1119338 BATTERIE KS` row; the name keeps
`Bas du pobler`. Even with `pobler` corrected to `panier` the name becomes `Bas du BATTERIE KS` — the banner is matched
word by word, not removed as a row. The garbled name becomes the product's catalogue label for every shopper
(`products.display_name` + `display_name_fr`). The flat text names it right; it is the geometry rows only.

**Proof (c72, v3.0.6 and `main`).** Dropping only the banner's five words gives `BATTERIE KS`.

**Blast radius (prod, 2026-10-13):** 1 product named with a banner (`1119338`), now corrected. Related: the
pre-scan banner welded into `2974611` on `eql4t` (3.0.5, covered by 3.0.6's scrub of the exact spelling).

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791723518253_4qp2s` | Sherbrooke #1367 | 2026-10-11 | iOS 3.0.6 | Catalogue name of 1119338 | Repaired 2026-10-13 (spec renamed it); *covered by Priceback #475* (c72 now reads `BATTERIE KS`) |
| `r_1792607830954_afuor` | Nepean #540 | 2026-10-21 | not recorded | `*** PAY STATION ***` (an English lane marker in no vocabulary) welded into the first item: line stored `PAY STATION PICKEREL`. The same banner is on `t09q9` (Gloucester #1362), whose first name was not hit | **Not repaired yet** (Maxim's call); *covered by Priceback #475* (2026-10-21 hotfix) |

**Proposed parser change (not applied).** Denoise first (design rules, step 2): a row whose text is bounded by
`*{3,}` runs is a banner, whatever words it holds, and is removed as a row before item extraction — in both languages.

**Fix (applied, 2026-10-21, shared cleanup, Priceback #475 — Maxim asked for it).** `shared/ocrCleanup.js`: a `***…***` span with letters
and no digit is banner noise in any language (line, inline, and as a word span on a geometry row:
`framedBannerWordIndexes`), and `PAY STATION` joins the English vocabulary for when Vision loses the asterisks. A
priced item never matches (no digit inside the frame) and the two-asterisk `**KS TOWEL**` item stays an item. Golden
corpus: 6 captures lose only their banner line from the persisted text; c72's name becomes `BATTERIE KS`; nothing else
moves. The server's Gemini paths use the same list (`backend/lib/receiptLlmRules.js`).

## RC-19 · `cleanItemName` strips the `T` of a geometry-spaced `T-FAL`

**Printed shape.** `1980969 T-FAL IRON  44.99 FP`. Vision returns `T`, `-`, `FAL` as three words; the geometry row
reads `1980969 T - FAL IRON`.

**What goes wrong.** `cleanItemName` (`src/services/receiptParsingShared.js`, "Strip lone letter prefix",
`/^[A-Z]\s+(?!\/)/`, since #11 `7c19367`) drops the `T ` as a stray letter, leaving `- FAL IRON` as the catalogue
label. The flat text keeps `T-FAL` as one token and is right.

**Proof (c72, v3.0.6 and `main`).** Merging the three words into one `T-FAL` word gives `T-FAL IRON`.

**Blast radius (prod, 2026-10-13):** 1 product name starting with `- ` (`1980969`), now corrected.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791723518253_4qp2s` | Sherbrooke #1367 | 2026-10-11 | iOS 3.0.6 | Catalogue name of 1980969 | Repaired 2026-10-13 (spec renamed it) |

**Proposed parser change (not applied).** Re-join `X - Y` to `X-Y` when the three words touch (no gap wider than a
character) before cleaning the name, and never strip a lone letter followed by a hyphen.

---

## 2026-10-14 · three receipts scanned on the evening of 2026-10-13 — cases

Selection (Monica): scanned 2026-10-13 (local), `admin_reviewed_at IS NULL`, not expired (`policy_status` ≠ expired),
not deleted. Exactly three. The OCR captures (R2) are not reachable from a cloud session, so each was replayed from
`receipts.raw_ocr` (flat text, header from `header_ocr` put back) through `parseCostcoReceipt` on **v3.0.6** and on
`main` (`fe53090`) — both give the same result — and each blamed shape was neutralised alone in the input.

| Receipt | Store | Purchase · scanned | Paper (subtotal + tax = total) | Stored | What was wrong | Cause |
|---|---|---|---|---|---|---|
| `r_1791931739349_fpnqe` | Sainte-Foy #516 (QC) | 10-13 · 10-13 | 78.45 + 7.49 = 85.94 | 4 lines, 71.46 + 7.49 = 78.95 | `77264 PAIN HAMB. 6.99` lost — a KOHLER installation leaflet lay on the receipt and its text streamed between the item row and its price | RC-23 + RC-3 |
| `r_1791933620723_g7ntk` | Nepean #540 (ON) | 10-09 · 10-13 | 288.82 + 18.00 = 306.82 | 16 lines, 292.82 + 18.00 = 310.82 | BEYOND BURGE ×3 stored as QT 2 + a separate "Unknown item" QT 1 (catalogue product 5338620 renamed "Unknown item"); CAD MILK MIN's 4.00 coupon lost; KS VIT D flagged couponed (it is not) | RC-21 + RC-22 + RC-3; RC-24 found on the replay |
| `r_1791933708024_t09q9` | Gloucester #1362 (ON) | 09-16 · 10-13 | 188.79 + 19.23 = 208.02 | 8 lines, 203.79 + **4.23** = 208.02 | 60PC FLATWRE's 15.00 coupon lost; the validator then back-computed the tax so the receipt looked closed | RC-20 + RC-5 |

**Replay fidelity.** `t09q9` reproduces the stored lines exactly. `g7ntk` reproduces both blamed symptoms exactly (the
SKU-less "Unknown item" 18.99 beside BEYOND BURGE QT 2; CAD MILK at 19.99) but the flat replay also loses GAP JOGGER
(RC-24), which the shopper's geometry parse kept. `fpnqe`'s flat replay keeps the 6.99 but under the leaflet line
`• Patents: kohl`; the geometry parse lost it altogether. Both differences are the geometry path, which only the
capture can replay.

**Repairs** (2026-10-14 ~01:50 UTC, in-place SQL through the Supabase connector, guarded `DO` blocks, on Monica's
go-ahead "if it match to the cent"): lines, price points (paid / regular / on sale), total or tax,
`admin_reviewed_at`, the watch-registry entries, product 5338620 renamed back to `BEYOND BURGE`, product 77264
`PAIN HAMB.` created. `g7ntk`'s extra burger line was **soft-deleted** the way the app removes a line
(`receiptsRepo.softDeleteItemForUser`; its 18.99 price point kept) — a hard `DELETE` through the connector waits on a
confirmation prompt that does not reach a project thread. Verified after: 85.94 / 306.82 / 208.02, each Σ lines + tax
to the cent. The R2 photos were not re-read (the connector has no object read); the proof is each paper's own
printed SUBTOTAL / TAX / TOTAL. `skip_parser_optimization`
left false (readable photos, parser faults). SQL committed for the record:
`backend/data/bad-scan-repairs/2026-10-14-three-receipts.sql` (Priceback).

**Parser fix:** Priceback PR #432 "receipts: five parser root causes from the 2026-10-13 scans (RC-20 … RC-24)" — every
rule below is a denoise / normalisation step before extraction (design rules §2 step 2), none is a branch in the
extractor. All three receipts then close to the cent on the flat replay; the receipt test corpus is unchanged
(3392 tests).

## RC-20 · A coupon for an item whose name opens with digits is never resolved

**Printed shape.** `1177820 60PC FLATWRE` / `69.99 H` / `0000389077 /1177620` / `15.00- H` — the coupon's reference
read with one digit wrong (8 → 6).

**What goes wrong.** `resolveDigitMisreadCouponRefs` (`costcoReceiptParser.js`, #416 `8324e9f`, first in v3.0.6)
rewrites a one-digit-off reference to the only item number on the receipt it can be. Its candidate list is built with
`PRINTED_ITEM_SKU = /^\s*(\d{3,8})\s+(?!TPD|CPN)[A-Z]/` — a name must start with a **letter**, so `60PC FLATWRE`'s
1177820 was never a candidate, the reference stayed `/1177620`, the coupon matched nothing and was dropped.

**Proof.** Replay of `t09q9` (v3.0.6 and `main`) reproduces the 8 stored lines exactly (Σ 203.79). Changing only
`/1177620` → `/1177820` in the input: FLATWRE 54.99 (op 69.99), Σ 188.79 = SOUS-TOTAL, + 19.23 = 208.02.

**Blast radius (prod, 2026-10-14):** receipts with a digit-led item name: `qvs25`, `5clwk`, `t09q9`, `x850x`. Only a
coupon whose reference is *also* misread is affected; `t09q9` is the only one found.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791933708024_t09q9` | Gloucester #1362 | 2026-10-13 | iOS ≤ 3.0.6 | FLATWRE's 15.00- (and the tax, via RC-5) | Repaired 2026-10-14 (SQL); *covered by the PR above* |

**Fix (applied).** The candidate test accepts digits then a letter in the first word (`\d*[A-Z]`).

## RC-21 · A stray bracket glued to the item number: the row loses its SKU

**Printed shape.** Three identical rows `5338620 BEYOND BURGE 18.99`, the third read `5338620) BEYOND BURGE`.

**What goes wrong.** No item pattern reads `5338620)` as a SKU, so the row became a SKU-less `Unknown item` 18.99 and
`pushOrMergeItem` (which folds identical SKUs into one line, QT n) could not merge it: QT 2 + QT 1 instead of one
line QT 3. In prod the SKU was later attached to the "Unknown item" line, so catalogue product 5338620 was renamed
`Unknown item` (last writer wins).

**Proof.** Removing only the `)`: one line `BEYOND BURGE` QT 3, 56.97.

**Blast radius (prod):** `g7ntk` only.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791933620723_g7ntk` | Nepean #540 | 2026-10-13 | iOS ≤ 3.0.6 | The QT 3 grouping; the product's name | Repaired 2026-10-14 (SQL); *covered by the PR above* |

**Fix (applied).** `dropSkuStrayBracket`: a `)`, `]`, `}` or `|` directly after a 3–8 digit number at the start of a
row, before a name, is dropped.

## RC-22 · A coupon amount read with a second minus (`4.00- -`)

**Printed shape.** `0000390137 /2743223` / `4.00- -`.

**What goes wrong.** Every coupon pattern wants the amount, one minus and at most a tax flag; the extra `-` made the
amount line unreadable, so CAD MILK MIN kept its full 19.99.

**Proof.** Replacing `4.00- -` by `4.00-` alone: CAD MILK 15.99 (op 19.99), 4.00 closer to the subtotal.

**Blast radius (prod):** `g7ntk` only.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791933620723_g7ntk` | Nepean #540 | 2026-10-13 | iOS ≤ 3.0.6 | CAD MILK MIN's 4.00- | Repaired 2026-10-14 (SQL); *covered by the PR above* |

**Fix (applied).** `collapseDoubledAmountMinus`: a run of minus signs after an amount at the end of a row is one.

## RC-23 · Text from another document in the photo reaches the item block

**Printed shape.** A product leaflet (KOHLER faucet installation sheet) lying on the receipt. Vision streams its
fragments (`VE THESE I`, `ovided Tools`, `a. Thread Seal`, `USA/Canada`, `• Patents: kohl`, …) between
`77264 PAIN HAMB.` and its price `6.99`.

**What goes wrong.** Nothing removed the leaflet: the leaflet line right above the price took it (flat path), or the
item was lost (the shopper's geometry parse). A Costco register prints in capitals only, so lower-case prose inside
the item block is never the receipt's.

**Proof.** Removing only the leaflet lines between the item row and its price: 5 lines, 78.45 = SOUS-TOTAL, + 7.49 =
85.94.

**Blast radius:** not measured — the shape (prose lines inside the item block) has no cheap SQL signature; `fpnqe` is
the case found.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791931739349_fpnqe` | Sainte-Foy #516 | 2026-10-13 | iOS ≤ 3.0.6 | PAIN HAMB. 6.99 (and the total, via RC-3) | Repaired 2026-10-14 (SQL); *covered by the PR above* on the flat path; the geometry path is unproved without the capture |

**Fix (applied).** `dropForeignDocumentLines` (Costco denoise): inside the item block — first all-capitals item row to
the first totals label — a row with a lower-case word, no amount, no leading item number and no coupon reference is
dropped, and so is any amount-less, SKU-less row touching a dropped one (`VE THESE I`). Header and footer are left to
their own cleanup.

## RC-24 · An item named like another store (`GAP JOGGER`) never takes its price

**Printed shape.** `1896543 GAP JOGGER` / `24.99` (flat text, name and price on two rows).

**What goes wrong.** The engine pairs a name row with the price under it only if the row is not a store's name
(`isStoreName`, `receiptParsingShared.js`). Old Navy's detection pattern `/\bgap\b/` matched, so the row was skipped,
the 24.99 went unread and the `/MULTIPLE 5.00-` under it landed on KS VIT D. Any item word in a store pattern
(`RONA`, `IKEA`, `STAPLES`, `ROLLBACK`, …) does the same.

**Proof.** The `g7ntk` flat replay with RC-21/RC-22 neutralised is 24.99 short with GAP JOGGER missing; with the fix,
288.82 to the cent. The shopper's geometry parse (name and price on one row) was not hit, so this receipt's stored
GAP JOGGER line was right.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791933620723_g7ntk` (flat replay only) | Nepean #540 | 2026-10-13 | — | GAP JOGGER 24.99 on the flat path | *Covered by the PR above* |

**Fix (applied, shared code).** `isStoreName` returns false for a row led by an item number.

## RC-25 · A one- or two-letter name tail on the SKU row loses the SKU

**Printed shape.** A Quebec digital receipt (PDF) prints `1607671 PISTACHES SP 13.99 N`. Vision set the name's first
word a row higher, so the geometry rows read `PISTACHES` / `1607671 SP 13.99 N`. The same receipt's
`PAPRIKA` / `1300891 FUMÉ 6.99 N` has the same shape with a longer tail.

**What goes wrong.** Every item pattern in `tryExtractItem` (`receiptParsingShared.js`) wants a name longer than two
characters, so `1607671 SP 13.99 N` is not an item. Its price goes to the orphan `PISTACHES` row above, and the SKU
and the `SP` are lost. The server then filed the line under a line-only product (`ln:<receipt>:3`) instead of the
catalogue's 1607671 (product 7556, Pistì Spreadable Pistachio Cream 600 g). A tail of three letters or more
(`FUMÉ`) reads correctly, so the receipt still closed and nothing flagged it. The length rule has been in place since
the engine's first item patterns, so this is not a regression.

**Proof.** The Vision capture sits in R2 and isn't reachable from a cloud session, so the rows were rebuilt from
`raw_ocr` in print order. Of seven candidate row shapes, only `PISTACHES` / `1607671 SP 13.99 N` reproduces the stored
lines exactly: `PISTACHES` with no SKU *and* `PAPRIKA FUMÉ` with 1300891. With only `SP` lengthened to `SPX`, the line
reads `1607671 PISTACHES SPX`. With the fix, 9 lines close to Total Partiel 102.88, Taxes 0.00, TOTAL 102.88.

**Blast radius (prod):** `9zj1r` only. Every non-fee line-only (`ln:`) product on receipts bought since 2026-09-14
was checked: the other two are `tl5wo` (`854342 MDIET COKEM*`, a different shape) and `szw1y` (QUAIL EGGS, ink over
the digits, O-2).

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1791974178660_9zj1r` | Montreal #515 (PDF) | 2026-10-14 | not recorded | The SKU 1607671 of PISTACHES SP 13.99 | Repaired 2026-10-14 (SQL); *covered by Priceback #436* |

**Fix (applied, Costco only).** `joinNameAboveShortTailSkuRow` (Costco preprocess, `costcoReceiptParser.js`): a row
made of an item number, one or two letters and an amount takes the name on the row above. The row above must be
capitals only, with no digit and no register word. The shared engine's length rule is unchanged. The fix is in the
Priceback PR #436 (first merged as #435 into #432's branch after #432 had landed).

---

## 2026-10-23 · `vi24j` (Windsor #534) — two totals blocks — cases

`r_1792728413893_vi24j`, Costco Windsor #534 (ON, English), bought 2026-10-03 16:46, scanned 2026-10-23 04:06 UTC on
**iOS 3.1.2** (build 52), capture **c268** (1200px, the only pass). Stored **776.28 + 19.86 = 796.14** for the printed
**750.79 + 45.35 = 796.14**. One purchase that prints **two** SUBTOTAL / TAX / TOTAL blocks:

```
2458554 TIDE ORIGNL       29.99 H     ← 8th line
SUBTOTAL                 111.29
TAX                        9.81
**** TOTAL               121.10      ← white on black; Vision read "20"
CASH                       0.00
2040480 LOLE JOGGER       24.99 H     ← 20 more lines
…
SUBTOTAL                 750.79      ← covers all 28 items
TAX                       45.35
**** TOTAL               796.14
```

Proved on the paper: 20 lines = 750.79; H lines 348.83 × 13 % = HST 45.35; `TOTAL NUMBER OF ITEMS SOLD = 28`;
`TOTAL DISCOUNT(S) $ 101.50` (the voided 4.00 netted out).

**Reproduced.** The replay of c268 on `v3.1.2` (worktree at `fe4b90a`) gives exactly the stored 21 lines, Σ 776.28; the
tax is RC-5's back-derivation (796.14 − 776.28). `main` before the fix (`8345bb0`) reads 768.28.

**Neutralised one at a time** (input only): the VOID marker read right → −14.49 (the voided 3M scan) but its voided
coupon becomes a 4.00 item (RC-27); `/MULTIPLE` with its slash → −7.00 (RC-28); `4 @` instead of `48` → the SKU comes
back (RC-29). All of RC-26 to RC-30 fixed: 20 lines, **750.79 + 45.35 = 796.14**, 28 units, to the cent.

The shopper's first attempt `r_1792728211191_tv798` (deleted by them 2 minutes later, c265 1200px + c266 2000px) was a
curled photo: every coupon row welded onto the next item row (`0000394669 1931258 AVEENO / 97700 BW 40.00- 19.99 H`).
That is RC-12's shape, not these; pinned as `parser_gap` (flagged) in `receiptProdCaptures.test.js`.

**Blast radius (prod, 2026-10-23):** 4 receipts print two SUBTOTAL labels (`raw_ocr`): `mebfs`, `p2s1a` (RC-7, both
repaired), `v3u8j` (#1720, parsed right) and `vi24j`. One prints a VOID block (`vi24j`); `tv798` too (deleted).

## RC-26 · The VOID marker read `' OID`

**Printed shape.** The English register prints `VOID` in double-size type against the left margin. Vision read it
`'` + `OID` (`' OID` on the rows, `'OID` in the flat text) on both void lines of `vi24j`, and in `tv798`.

**What goes wrong.** Nothing knows `' OID`, so the void block is read as purchases. Its rows then follow RC-27.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1792728413893_vi24j` | Windsor #534 | 2026-10-23 | iOS 3.1.2 | The void block (with RC-27): 3M SPONGEX24 billed twice (+14.49) and the voided coupon stored as `' OID Unknown item` 4.00 | Repaired 2026-10-23 (spec); *covered by #480* |

**Fix (applied, Priceback #480).** `normalizeMangledVoidMarker` (Costco preprocess): a line that is only an optional
quote/punctuation mark and `OID` becomes `VOID`. An item row starts with its number, so none can match.

## RC-27 · An English VOID block cancels the item but bills its coupon reversal

**Printed shape.**

```
1967168 3M SPONGEX24      18.49 H     ← scan 1
0000392704/1967168         4.00- H    ← its coupon
298801 POM JUICE          12.99
VOID
1967168 3M SPONGEX24      18.49- H    ← scan 1 voided
VOID
0000392704 / 1967168       4.00 H     ← its coupon voided (POSITIVE)
1967168 3M SPONGEX24      18.49 H     ← scan 2
0000392704 / 1967168       4.00- H
```

**What goes wrong.** The engine's English VOID handler (`receiptParsingShared.js`) removes the matching earlier item,
but nothing reads a positive coupon reversal: it became an item (`Item #0000392704` 4.00 on `main`). The Quebec
`ANNUL` block of exactly this shape has been handled since Sept 2026 by `cancelAnnulledLines`, which was gated to the
French word (*"no English receipt reaches this pass changed"*). Its item pattern also wanted a name starting with a
letter, so `3M SPONGEX24` could not match.

**Proof.** With RC-26 neutralised (`VOID` read right): 3M is cancelled once (−14.49) and the coupon reversal is billed
(+4.00), 754.79 for 750.79. With this fix too: 750.79.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1792728413893_vi24j` | Windsor #534 | 2026-10-23 | iOS 3.1.2 | The 4.00 coupon reversal (with RC-26: the whole void) | Repaired 2026-10-23 (spec); *covered by #480* |

**Fix (applied, Priceback #480).** `cancelAnnulledLines` takes `VOID` as a marker too: each void removes the most
recent line with the same SKU and amount (an item, or a coupon reversal of the same coupon) and its own block. An
unmatched VOID is left as printed, so the engine's handler still sees it. A name may open with digits when its first
word carries a letter (`3M`, `60PC`).

## RC-28 · A MULTIPLE coupon read with no slash, its number dropped

**Printed shape.** `0000390266 /MULTIPLE 7.00- H` under `2040560 LOLE FZIP 29.99 H`. Vision lost the slash: the flat
text read `0000390266 MULTIPLE` over `7.00- H`, and on the rows the cleanup dropped the 10-digit number (no slash, so
not a coupon reference by `COUPON_REFERENCE_ROW_RE`): `MULTIPLE 7.00- H`.

**What goes wrong.** The MULTIPLE rule in `handleCostcoTpdLine` (#402) requires the slash. Same consequence as RC-1:
the item keeps its full price (a fake-drop risk) and the lines run over the subtotal by 7.00.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1792728413893_vi24j` | Windsor #534 | 2026-10-23 | iOS 3.1.2 | LOLE FZIP's 7.00 coupon | Repaired 2026-10-23 (spec); *covered by #480* |

**Fix (applied, Priceback #480).** `restoreSlashlessMultipleCoupon`: a line that is nothing but [a coupon-shaped
number: `0000`+6 or 6 digits starting `3`] `MULTIPLE` [amount] gets its slash back when the amount, on the row or the
next one, carries a minus. `2040560 MULTIPLE…` (an item number) and an item named `MULTIPLE VITAMIN` stay untouched.

## RC-29 · `4 @ 4.79` read `48 4.79` and welded onto its item row

**Printed shape.** The multi-buy marker `4 @ 4.79`, printed above `500666 KS WATR500** 19.16`. Vision read the `@` as
`8`, and on the tilted page the geometry joined it to the item row: `48 4.79 500666 KS WATR500MM 19.16`.

**What goes wrong.** No item pattern starts with `48 4.79`, so the line was stored SKU-less (`ln:<receipt>:1`, named
`48 4.79 500666 KS WATR500MM`) with quantity 1 — its 19.16 would have been watched as one unit's price.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1792728413893_vi24j` | Windsor #534 | 2026-10-23 | iOS 3.1.2 | SKU 500666 and quantity 4 of the 19.16 line | Repaired 2026-10-23 (spec); *covered by #480* |

**Fix (applied, Priceback #480).** `splitMultiBuyMarker`: a row `N[@|8] unit <sku> <name> amount` is split into
`N @ unit` + the item row, and a lone `N8 unit` row over an item row becomes `N @ unit`, only when N ≥ 2 and
N × unit is exactly the line amount.

## RC-30 · The final TOTAL lost its stars, so the interim totals block was kept

**Printed shape.** See the case header above. The final `**** TOTAL 796.14`: the photo is tilted (slope ≈ −0.05), so
`796.14` sits 43 px above `****`.

**What goes wrong.** Two steps:

1. `cleanReceiptOcr` (`shared/ocrCleanup.js`) clusters words into rows anchored on the topmost word: `796.14` anchors
   a row that takes `TOTAL` (34.5 px) but not `****` (43 px > 0.6 × the median glyph height, 35.4 px). The lone
   `****` row matches the `separator` rule and is dropped. The geometry rows read `TOTAL 796.14`.
2. `dropIntermediateTotalsBlocks` (RC-7's fix, #427) removes an interim block only when a later `**** TOTAL` row follows
   the items; with the stars gone there is none, and the interim block stays. Its English `TAX 9.81` row was also not
   in the block vocabulary (`TAXE` only), so even a removed block would have left `SUBTOTAL 111.29 / TAX 9.81` behind.

On `vi24j` the kept block cost no line: the engine read past it and took the printed total from the final block. It
is the shape every reader of the receipt has to get right (the admin auto-fix did not: RC-32).

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1792728413893_vi24j` | Windsor #534 | 2026-10-23 | iOS 3.1.2 | Nothing on the lines; the interim block stayed in the items text | Repaired 2026-10-23 (spec); *covered by #480* |

**Fix (applied, Priceback #480).** A later SUBTOTAL row, or a bare `TOTAL <amount>` row, opens the final block as well
as `**** TOTAL`; `TAX` is a block label. Summary lines that only start with TOTAL (`TOTAL TAX`, `TOTAL NUMBER OF
ITEMS SOLD`, `TOTAL DISCOUNT(S)`) are not.

**Proposed cleanup change (not applied).** RC-4's proposal covers this too: a punctuation-only row within one glyph
height of a kept row, inside its x-span, belongs to that row. Not done here: the cleanup runs for every store.

## RC-31 · A VOID removes the whole folded line, not the one unit it cancels

*(RC-26 to RC-30 are the two-totals, English VOID block, slashless MULTIPLE and `4 @` causes of Priceback #480.)*

**Printed shape.** The same item scanned twice, then one scan voided:

```
1234567 KS WATER 40PK     4.99 H
1234567 KS WATER 40PK     4.99 H
VOID
1234567 KS WATER 40PK     4.99- H
```

**What goes wrong.** `pushOrMergeItem` folds the second identical single unit into the first (since #482, only
identical single units fold: design rule 9), giving one line, quantity 2, 9.98. The VOID handler in `extractItems`
(`receiptParsingShared.js`, both the single-line and the two-line VOID branches, `main` `6774c19`) finds the line by
SKU and calls `removeItemAt`, which removes the **whole line**, both units, instead of one. The receipt is then one
unit short of its printed subtotal (a 4.99 gap here). Before #482 the same happened to any folded line, with any
values.

**Proof.** Code reading during the sync audit (2026-10-23). No production receipt has been repaired for it yet, so
there is no replay and no blast radius. A receipt that reproduces it is the next step, and its case goes in the table
below.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| — | — | — | — | — | No case yet |

**Fix (proposed, not applied: shared parser, needs Maxim's go).** In the VOID branches, when the target line's
quantity is above 1 and the voided amount equals one unit (`lineTotal / quantity` to the cent), decrement the
quantity and the line total by one unit. Otherwise (the voided amount equals the whole line) remove it, as today.
Prove it on the corpus (rule 7).

## RC-32 · The admin auto-fix checked a proposal against the FIRST totals block

**Printed shape.** Any receipt with an interim block (above).

**What goes wrong.** `readPrintedFigures` (`backend/lib/receiptAutoFix.js`, #452 / #475) returned the first SUBTOTAL,
TAX and TOTAL it read. On `v3u8j` (#1720, parsed right: 135.94) it read 87.98 / 0.00 / 87.98, so the stored lines
failed `subtotal_on_paper` and `total_on_paper`: *"0 change(s), applicable=false"*, twice. On `vi24j` it read TAX 9.81,
so even the right proposal failed `tax_on_paper`: *"5 change(s), applicable=false"*, twice. Maxim: *"when i try to fix
it using Gemini LLM still the receipt is not balancing"*. Gemini was not told about interim blocks, VOID, a slashless
MULTIPLE or a misread `N @` either.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1792706357636_v3u8j` | #1720 (QC) | 2026-10-22 | not recorded | Nothing (right receipt); auto-fix refused it | Reviewed 2026-10-22; *covered by #490* |
| `r_1792728413893_vi24j` | Windsor #534 | 2026-10-23 | iOS 3.1.2 | Auto-fix refused the right answer (tax 45.35 vs the interim 9.81) | Repaired by spec; *covered by #490* |

**Fix (applied, Priceback #490, server).** With two blocks or more, the printed figures are the readings that close
(subtotal + tax = total) with the largest total; when none close, the last SUBTOTAL and TOTAL read and the tax is left
unchecked (it is forced by `reconciles`), never the footer's `TOTAL TAX`. One block reads exactly as before. The
shared prompt (`receiptLlmRules`, both Gemini paths) states the interim-block, VOID, slashless MULTIPLE and `N @`
rules. Live check on prod keys with `vi24j`'s pre-repair lines and photo: applicable, 750.79 + 45.35 = 796.14.

## RC-33 · Costco Shop Card tender lines are not noise

**Printed shape.** A receipt paid with a Costco **Shop Card** (gift card) prints the tender block with the card's name
and its remaining balance, where a credit-card payment prints `MasterCard`/`VISA`:

```
Shop Card              Resp: Approved
AMOUNT: $243.73
REMAINING BALANCE: $1,220.51
Shop Card                         243.73
CHANGE                              0.00
```

**What goes wrong.** The payment block is meant to be denoised before extraction (design rules, step 2), but
`SKIP_EXACT` / `isSkipLine` (`src/services/receiptParsingShared.js`, payment/card footer list since #11 `7c19367`,
2026-06-01 — every build) knows `gift card`, `balance`, `amount:`, `approved`, `visa`, `mastercard`… but not
`shop card` or `remaining balance`. Both lines survive into extraction: the generic parser (RC-15) made items
`Shop Card REMAINING BALANCE:` **1220.51** and `Shop Card` **243.73**; the Costco parser (RC-15 neutralised) still
makes `Shop` **1220.51**. The card's balance becomes a watched "item" and the stored total is off by more than 1300.

**Proof.** Replay of capture c412 on **v3.2.0** reproduces the stored 6 lines exactly (Σ 1569.18; stored total
1584.88 = Σ + tax 15.70). Neutralising RC-15 alone (`COSTCO` above the first line): `storeId costco`, warehouse 540,
but a `Shop 1220.51` line remains. Removing **only** the two `Shop Card` lines and `REMAINING BALANCE: $1,220.51`
(text and words) as well: the payment lines are gone; 9 lines, Σ 165.06. The remaining **62.97** to the printed
SUBTOTAL 228.03 is exactly three lines the **photo** cost — an image problem, not a parser root cause (design rules:
special cases are geometry / photo quality): the first `518888 NV SW` line's price is hidden at the top edge (its row
merges with the second: −8.99 net), and the photo's steep tilt (~10°) welds `6262016 KS BATH`'s price row into
`CRANALM 1.4K`'s name (−23.99) and drops `2054160 DAWNRISE 4PK` 39.99 / `0000394622 2054160` 10.00- (−29.99).
8.99 + 23.99 + 29.99 = 62.97. The two tilt losses were not isolated further.

**Blast radius (prod, 2026-10-28):** one receipt carries `shop card` or `remaining balance` in its OCR (`3eips`).
Quebec's French wording for the Shop Card tender has not been seen yet.

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1793110284881_3eips` | Nepean #540 (self-checkout) | 2026-10-27 | iOS 3.2.0 (55) | `Shop Card REMAINING BALANCE:` 1220.51 and `Shop Card` 243.73 stored as items | Repaired 2026-10-28 (spec) |

**Proposed parser change (not applied).** Add the Shop Card tender to the payment-block noise vocabulary, EN + FR:
`shop card`, `remaining balance` (as a prefix, with its amount), and the French register wording once a Quebec Shop
Card receipt is seen. Better: end the item block at the tender block as a whole (`Resp: Approved` / `AMOUNT:` /
`APP#` after `**** TOTAL`), so a new tender name never reaches extraction. Pin with c412.

## RC-34 · The item block runs past a TOTAL with no amount beside it: tenders, balances and the amount paid become items

**Printed shape.** After `**** TOTAL` a Costco register prints the payment block — a Shop Card tender and the card's
balance (`Shop Card` / `REMAINING BALANCE: $1,220.51` / `Shop Card 243.73`; French `carte Achat` / `VALEUR
RESIDUELLE: 99,81 $` / `carte Achat 48,28`), a card tender (`VISA 79.85`), an Executive reward spent as a tender
(`Remise Exécutif 146,69`), the change (`MONNAIE 9,97`), the approval (`01 APPROUVE - MERCI 027`) — then the footer's
check lines (tax breakdown, `TOTAL DISCOUNT(S)`, items sold, the date stamp).

**What goes wrong.** The item block ended at the FIRST line with a TOTAL keyword that has an amount on it or on the
next line (`findTotalLineIndex`, `src/services/receiptParsingShared.js`, `99d524f` 2026-05-26, first in v2.8.2).
When the geometry rows leave `**** TOTAL` without its amount (column split, a tilted totals block) or OCR misreads
the label (`**** "OTAL`), that line does not count, and the fence moves down to the next TOTAL line that has one —
`TOTAL DISCOUNT(S) $ 25.00`, after the payment block. Every payment line in between reaches extraction, and a line
carrying an amount becomes an item. The payment vocabulary had no Shop Card, balance or reward wording, in either
language, and the change/approval rules missed `MONNAIE 9,97` and an unaccented `APPROUVE`. The phantom items
inflate the floor `extractTotal` compares the printed TOTAL with, so the computed total wins and doubles (RC-3's
mechanism on builds ≤ 3.0.6).

| Receipt | Store | Scanned | Build | Lost | Status |
|---|---|---|---|---|---|
| `r_1793110284881_3eips` | Nepean #540 | 2026-10-27 | not recorded | `Shop Card REMAINING BALANCE: 1220.51` and `Shop Card 243.73` stored as items; total 1,584.88 for 243.73; 6 lines of 13 sold (the first block's items lost too) | Flagged `skip_parser_optimization` (not exportable); not repaired — replay owed if it is |
| `r_1791651763156_be1p8` | Saint-Jérôme #529 | 2026-10-10 | — | The subtotal 166.89 (`"OTAL`, `Unknown item`) and the amount paid 184.23 (`00 APPRCLV@ - MERCI 001`, `IMPOR AN - conserver cette cople`) as items: 535.06 for 184.23 | Parser gap; *covered by `hotfix/receipt-total-fence-footer`* for the phantoms (c65: 350.83, c66: 183.94); still a gap for its lines (P1–P9) |
| `r_1791814977185_p2s1a` | Boisbriand #546 | 2026-10-12 | Android 3.0.6 | `Remise Exécutif 146.69` and `-MONNAIE 9.97` as items in the flat candidate | Repaired 2026-10-12; *covered by `hotfix/receipt-total-fence-footer`* (both gone; the printed TOTAL 332.76 and TAXE 7.49 are now read) |

**Proof.** The shape reproduces on `main` before the fix: `costcoReceiptProdShapes.test.js` *"tenders and a card
balance after a TOTAL with no amount beside it are never items"* reads `REMAINING BALANCE … 1220.51` as an item on
the old sources and closes to the printed 79.85 on the new. `3eips`'s own capture can't be replayed: the receipt is
flagged `skip_parser_optimization`, which the exporter honours.

**Fix (applied, `hotfix/receipt-total-fence-footer`, 2026-10-28; Maxim: *"the receipt total [**** Total and the
value] should be the last line detected on a receipt body"*).** Design rules step 3 — a block boundary, not an
extraction branch:

- **`costcoItemBlockEnd`** (Costco only, through the engine's new `itemBlockEnd` hook): the item block also ends at
  the LAST grand-total row, its amount read or not, and at the first footer check line (items sold, total tax,
  total discount / rabais, instant savings); the engine takes the earlier of that and its own fence. The last
  grand total, because an interim block's total is followed by more items (RC-7, two totals).
- **Payment vocabulary, EN + FR** (`shared/ocrCleanup.js`, step 2): `Shop Card` / `COSTCO SHOP CARD`, `REMAINING
  BALANCE` / `BALANCE REMAINING`, `carte Achat` / `carte d'achat`, `VALEUR RÉSIDUELLE`, `SOLDE RESTANT` /
  `DISPONIBLE`, `Remise Exécutif` / `CC Reward`, the change with its amount, an unaccented `APPROUVE`. Zero-tender
  rows (`Comptant 0,00`, `CASH 0.00`) are untouched: the interim-block detector needs them.
- **Two totals, the first part paid by another tender** (Maxim, 2026-10-28: *"a case when the client ask to pay by 2
  different payment methods or separately"*): the interim-block detector also accepts a card or Shop Card tender
  under the first total, or no tender row at all once the cleanup removed its payment lines — when the total carries
  its amount and items resume after it. All five two-totals receipts in production (`vi24j`, `tv798`, `v3u8j`,
  `mebfs`, `p2s1a`) print the zero tender; the split payment prints once, at the end (`v3u8j`: carte Achat 48,28 +
  MasterCard 87,66).

---

## RC-35 · A labels-first totals block is zipped one label late: the TAX's amount read as the TOTAL

**Printed shape.** A column split streams the totals block's labels and amounts apart, and not always in matching
runs:

```
SUBTOTAL            SUBTOTAL            SUBTOTAL           SUBTOTAL
TAX                 TAX                 TAX                TAX
**** TOTAL          196.12              83.84              3.50- H      ← the last coupon's amount
76.08               24.43               0.00               72.13
0.00                220.55              **** TOTAL         4.35
2026/10/09 19:30    **** TOTAL          83.84              **** TOTAL
76.08               (ec7p8 c35)         (PXL_…22107026)    76.48 (unlinked c50)
```

**What goes wrong.** `readLabelsFirstBlocks` (`shared/receiptPrintedFigures.js`; written for `afuor`, 2026-10-21, in
`backend/lib/receiptAutoFix.js`, moved to `shared/` on 2026-10-28) zips a run of bare labels with the bare amounts
under it. When the run has FEWER amounts than labels it `continue`s without moving past the run, so the loop
restarts at `TAX` and zips `[tax, total]` with `[subtotal's amount, tax's amount]`: **total = the TAX amount**
(0.00 on a zero-tax receipt — the desk's *"printed TOTAL 0.00"*). Its fallback `findAll` borrows "the next line" for
any label, whoever it belongs to. Every consumer of `readPrintedFigures` inherited it: the desk's **reading
confidence**, and **every Gemini proof** (Fix automatically, Gemini-first, the re-read, `/api/ocr-llm`) — a correct
proposal failed `total_on_paper` / `tax_on_paper`, and the desk retried Gemini 3× for 60–150 s on an answer that
could never pass. The receipt quality check read the same receipts right only because it trusted the phone's figure
when that amount was printed anywhere (RC-37).

| Receipt / capture | Store | What the old reader said | Paper | Status |
|---|---|---|---|---|
| Desk receipts, 2026-10-29 (Maxim: *"every receipt have the same problem"*) | — | printed TOTAL 0.00 (the tax) | — | *covered by PR-2* |
| `ec7p8` c35, c36, c38, c39 | Kanata #541 | tax 196.12 | 24.43 | *covered by PR-2* |
| `unlinked` c50 | Oshawa #1128 | tax 76.48 | 4.35 | *covered by PR-2* |
| `t7iig` c261, c262 | Rimouski #1720 | tax 25.99, total 5.84 | 5.84 / 44.82 | *covered by PR-2* |
| `3hhhj` c81, c82 | Gloucester #1362 | total 5 / 15.99 | 696.50 | *covered by PR-2* |
| `4qp2s` c72 | Pointe-Claire #528 | subtotal 16.99 | 556.34 | *covered by PR-2* |
| `v3u8j` c257 | Rimouski #1720 | subtotal = total 87.98 (interim block) | 135.94 | *covered by PR-2* |
| `xuxbv` c71, `bq42g`, `i7aiw`, `mebfs` c86, `yb0uh` | — | tax / total from a neighbouring row | — | *covered by PR-2* |

**Proof.** On the 91 committed production captures (right parses, three figures each): the old reader read **16
figures wrong** off the raw OCR (97 right, 52 unread) and **14 wrong** off the stored text the server reads (119
right); the new reader **0 wrong** (131 and 154 right). Pinned by `receiptProdCaptures.test.js` › *the printed
figures and the items-sold count are read from their own sections*. The shape that pinned the wrong answer
(`backend/tests/receiptAutoFix.test.js`, *"SUBTOTAL / TAX / **** TOTAL / 154.86 → total 154.86"*, the subtotal's
amount) now reads nothing.

**Fix (PR-2, `hotfix/receipt-one-reading`, 2026-10-29).** `shared/costcoReceiptSections.js`: the totals are read from
the final totals SECTION only. The grand total is the `**** TOTAL` row (a bare `TOTAL` right after the block's own
labels when the stars are lost — RC-30, Quebec `Total Partiel / Taxes / TOTAL`); the TAX is the row before it
(Maxim: *"The grand total has always a suffix '**** TOTAL', Tax is always the line before"*). An amount on a label's
own row is that label's. Bare amounts are assigned only when there are as many as labels (in order) or when exactly
one order-kept assignment closes (subtotal + tax = total); otherwise the figure is **unread, never guessed**. The
block runs past the amounts a column split streams below the TOTAL label, across a date stamp, a lone tax flag
(`H`), lost stars (`****`) and a tender word (`Comptant`), and a stray `TOTAL` after the grand total is never a new
block (3hhhj).

**Prod, read-only, after the deploy (2026-10-30, 102 Costco receipts of the last 14 days, the desk's reading
confidence as the desk computes it).** Old code: 68 high · 3 medium · 31 low; new code: 46 · 36 · 20, then 48 · 35 ·
19 with #515. 33 receipts' printed TOTAL / TAX are read differently — among them Maxim's *"printed TOTAL 0.00"*
receipt `r_1793312557863_vt48i` (now 134.31), `exps0` (11.98 → 91.97), `tvkcs` (1.35 → 146.17), `t7iig` (5.84 →
44.82), `wwnr1` (265.01 → 287.36). Many of the old "high" were these misreads. **#515** reads three damaged shapes
only when the block then closes — a starred price line (`nh1zb`), a lost or spaced decimal point (`np6uz` `5725`,
`o6k25` `153 71`), the totals printed just above the labels (`dj4to`, `gsbai`, `pmfkz`): total or tax not read 18 →
12, the six all equal to their stored totals. The 12 left are right to be amber or red: `07khu` and `yvflx` print a
closing block the stored total contradicts (lines lost — red), `f1zo2` and `4i228` carry no readable totals, the rest
OCR damage (`s0mze` `477753`, `kyot9` `14111`, `wb5vr` `15725`, `qrycs` 61.20 for 67.20), junk between the TOTAL
and its amounts (`ykjrv` `€800`), a Shop Card payment that prints the total only in the payment block (`3eips`), and
the Costco-app layout (`pxzjm`).

---

## RC-36 · The items-sold reader stops at the first label: the footer's counter is never read

**Printed shape.** Costco prints the items-sold count TWICE: in the summary (`TOTAL NUMBER OF ITEMS SOLD = 8`,
`NOMBRE D'ARTICLES VENDUS- 11`) and in the footer (`Items Sold: 8`, `Nombre d'art. 11`, `Articles vendus: 4`). A
column split streams the summary's count away from its label — four lines down (Quebec `4jfke`), two lines UP
(Rimouski `v3u8j`), or off the photo's edge (Kanata `ec7p8`). The self-checkout prints a third count,
`TOTAL NUMBER OF PRE-SCANNED ITEMS= 6`, which is NOT the items sold.

**What goes wrong.** Three readers of one count:

- `extractItemsSoldCount` (`src/services/receiptParsingShared.js`, the parser's self-check and unit cap; moved to
  `shared/receiptPrintedFigures.js` 2026-10-28) took the FIRST label, scanned ±6 lines for a bare integer, then
  `break` — the English footer counter was never tried (only the French `Nombre d'art.` had a fallback). The ±6 scan
  crossed into the payment block (`4jfke`: a stray `9` above for a count of 11).
- `readPrintedFigures().itemsSold`: its own inline-only regex — null on 35 of 131 captures where the parser read the
  count.
- The quality check read the footer first, then the text.

So the receipt quality check said *"items sold not found"* on a receipt whose OCR prints it (Maxim, 2026-10-29: *"there
is 2 section where the total items is counted, sometimes the 2nd counter is not detected but the first is there"*),
and the reading confidence never saw a count it could not read.

| Receipt / capture | Store | Old | Paper | Status |
|---|---|---|---|---|
| Maxim's receipt, 2026-10-29 (quality check "items sold not found", reading confidence 9 of 9) | — | unread | in the OCR | *covered by PR-2* |
| `ec7p8` c35 | Kanata #541 | unread (summary count unreadable) | `Items Sold: 8` | *covered by PR-2* (`printedCountReadable: false` removed) |
| `v3u8j` c257 | Rimouski #1720 | unread on the server | 6, two lines above its label | *covered by PR-2* |
| `4jfke` c63 | Quebec #503 | 9 possible (a payment-block stray) | 11 | *covered by PR-2* |

**Proof.** On the corpus' right parses, the server's reading (stored text + footer OCR) found the count on **18 of 45**
receipts before (27 unread) and **42 of 45** now (the 3 unread are photos that stop above the count line), **never
wrong**; the parser's reading 38 → 39, never wrong.

**Fix (PR-2).** `readItemsSold` (`shared/costcoReceiptSections.js`): both counters, told apart by their label's shape;
a count printed beside its label beats one found by scanning; two printed counts that disagree are NO count
(unverified), never a guess; the scan for a streamed count goes either way, nearest first, up to 6 lines, crossing
only amounts and the summary's own labels (a date stamp or a payment line ends it), and only from the first
summary label (a later copy — the footer OCR appended to the text — sits beside footer text). The pre-scan count is
never read. `extractItemsSoldCount` and `readPrintedFigures().itemsSold` read through it: one count reader.

**Prod, after the deploy (2026-10-30, read-only, 102 Costco receipts of 14 days).** 11 receipts still printed a
counter label the reading left unread. Two shapes, both fixed in **Priceback #515**: a Quebec summary prints
`NOMBRE D'ARTICLES VENDUS-`, `TOTAL RABAIS`, then all their amounts, then the count — **7 lines down**, out of the
6-line reach (`34jc2`, `kyot9`, `5c5zi`, `pd6ni`; corpus `f3ivl`, whose 25 was documented as unread); and a count
streamed past the register's date stamp (`f2dd5`) or read with an OCR stroke in front (`/16`, `tny47`). The scan now
reaches 10 lines and crosses the date stamp; it still crosses nothing else. After it, **every prod receipt whose OCR
prints an items-sold counter has its count read.** 4 print only the pre-scan count (`d0vyw`, `f19vo`, `no4cp`,
`98ut3`), never read; 25 photos carry no counter at all. The 6 still not green read the count and it disagrees with
the stored lines. **Each was checked against its paper (read-only, 2026-10-30): all six are real defects of the stored
reading, none a miscount by the check** — four of them close to the cent, so only the count could catch them:

| Receipt | Printed / stored units | What the stored reading got wrong (the paper) |
|---|---|---|
| `r_1792767963180_igi2v` | 8 / 7 | lines lost: they sum to 87.23, the paper's subtotal is 157.22 |
| `r_1792767845325_34jc2` | 3 / 1 | lines lost: one 14.99 line, the paper's subtotal is 29.97 |
| `r_1792702945085_5em7j` | 21 / 20 | a quantity lost: `2 @ 4.95` / `BUTTER 454G 9.90` stored as quantity 1 (closes) |
| `r_1792527513688_vuozi` | 19 / 21 | two quantities invented: a stray `2` after the price (`52.99 2`, `14.99 2`) stored as quantity 2 on HUGGIES+ T3 and KS GRANOLA (closes) |
| `r_1792365485591_pxzjm` | 14 / 16 | two fee lines stored as products: `DEPOSIT 9502 1.60` and `4402 ENVIRO FEE 0.64` lost their names (`Item #9502`, `Item #4402`), so they are not ignored — and file price points (closes) |
| `r_1793328368102_16k2o` | 17 / 18 | a membership renewal stored as a product: `RENOUV PRIVI 130.00` (Quebec *Privilège* renewal) is not in `IGNORED_KEYWORDS` (closes) |

**Made with Maxim's go (2026-10-30, Priceback #517 — `receiptParsingShared.js` is shared with Best Buy):**
`IGNORED_KEYWORDS` matched `renouvellement` but not the printed abbreviation `RENOUV`, so the line uploaded as a
watchable product with a $130 price point and counted in the parser's own items-sold self-check (Bugs #97 made
membership lines fees, excluded from the count — `16k2o` confirms Costco's count leaves them out: 18 − 1 = 17).
`renouv` is now a fee word as a WHOLE word (`IGNORED_WORDS_RE`; `RENOUVEAU` stays a product word). Reaches shoppers
with the next store build. The other five receipts in the table are left for the desk (Maxim, 2026-10-30: *"Leave
them for the desk"*) — they show red or amber there.

| Receipt / capture | Store | Old | Paper | Status |
|---|---|---|---|---|
| `r_1792767845325_34jc2` | Quebec (FR) | unread (7 lines down) | 3 | *covered by #515* |
| `r_1792672733561_kyot9` | Quebec (FR) | unread (7 lines down) | 6 | *covered by #515* |
| `r_1793328141590_5c5zi`, `r_1793236942373_pd6ni` | Quebec (FR) | unread (7 lines down) | in the OCR | *covered by #515* |
| `r_1792537237415_f2dd5` | Ontario | unread (past the date stamp) | 17 | *covered by #515* |
| `r_1792550490840_tny47` | Quebec (FR) | unread (`/16`) | 16 | *covered by #515* |
| corpus `r_1790808757051_f3ivl` | Pointe-Claire #528 | unread (7 lines down) | 25 | *covered by #515* |

---

## RC-37 · The reading confidence and the quality check read one paper two ways

**What goes wrong.** Three consumers judged a receipt reading against its paper, each with its own reading of the
paper and its own checks:

| | Printed figures | Items count | Policy |
|---|---|---|---|
| Desk reading confidence (`readingConfidence`) | `readPrintedFigures` (RC-35) | advisory, outside "n of n" | any fail → low |
| Gemini proofs (`checkProposal`) | `readPrintedFigures` (RC-35) | advisory | Apply when every non-advisory check passes |
| Receipt quality check (`receiptQualityGate`) | the phone's figure when printed **anywhere**, else the flat reading when it closes | footer first (RC-36) | refuse per family switch |

So one receipt could be **9 of 9, green** on the desk while the quality check refused it (*items sold not found*),
and *"printed TOTAL 0.00"* on the desk while the quality check read the total right (Maxim, 2026-10-29: *"all logic
should be the same on confidence and safety check"*).

**Fix (PR-2).** One reading of the paper and **one set of checks** (`shared/receiptChecks.js`), three policies
(`Technical/Receipt_Parser_Design_Rules.md` rule 11). Measured on the corpus: no right parse is refused for a photo,
totals, adds-up or read-as-an-item reason; every known-bad capture is refused, or accepted and flagged (not green) by
the reading confidence, or uploads the paper's figures.

---

## RC-38 · A coupon streamed under `**** TOTAL` of a label run turns a purchase into a refund

**Printed shape.** Gloucester #1362, 2026-10-25, a $56.38 purchase. The receipt prints **no tax flags** (every line is
zero-rated groceries, no `H`/`N` after the amounts), and its totals labels print as one column:

```
SUBTOTAL        56.38
TAX              0.00
**** TOTAL      56.38
```

Vision streamed the label run on its own, then the amounts column. On the photo the phone kept (capture c666), the
first amount after the run was the CAFE BORBONE coupon:

```
8888188 BLACKOYSTERS
SUBTOTAL
TAX
**** TOTAL
5.00-          ← the coupon of 0000397010 / 1941821, not the total
•
⚫ 7.99
56.38
0.00
56.38
```

**Code.** `parseCostcoReceipt` (`src/services/costcoReceiptParser.js`) sends a receipt to the refund path when
`countPurchaseLines(rawText) === 0 && (isRefundText(rawText) || isRefundReceipt(rawText))`. With no tax flags,
`countPurchaseLines` is 0 on any receipt. `isRefundText` (`src/services/receiptParsingShared.js`) accepts a negative
amount **on the line after** a SUBTOTAL / TOTAL / AMOUNT label. Under a label run the next line is not that label's
amount (the RC-35 re-zip, one label late), so the coupon's `5.00-` read as a negative grand total.
`parseRefundReceipt` then negated every line: stored total −56.38, seven lines −7.69 … −7.99, nothing watched.
The next-line read predates #427. #427 (`207393a`, v3.1.0, the RC-4 fix) made it line by line and kept the next line.
Every build from v3.1.0 to 3.5.0 has it.

**Not the backend.** Maxim saw it right after #540 (mtf → main) was deployed, reverted the backend (#541), rescanned
and got a correct parse. The refund decision is entirely on the phone. #540 changed none of the parser, and the
rescan (c667) was a new photo, on which Vision streamed the label run *last*.

**Proof** (2026-11-06, replay through `parseReceiptText`):

| Capture | What | v3.5.0 and `main-test-features` | With the fix |
|---|---|---|---|
| c666 (saved) | `5.00-` under `**** TOTAL` | **refund**, lines −7.69, −5.95, −2.99, −8.79, −7.98, −14.99, −7.99 = the stored row exactly | warehouse, the same lines positive, 56.38 to the cent |
| c667 (rescan, not saved) | label run streamed last | warehouse, 56.38 | unchanged |

Neutralisation: in c666 the only refund evidence is that `5.00-`. `isRefundHeader`, `isRefundReceipt` and every
definitive marker are false, so once the coupon no longer counts as the total, the parse closes to 56.38.

**Prod blast radius.** One receipt. Every live Costco receipt with a negative total that prints none of the definitive
markers (query in the `suspected_refund` desk filter): only `r_1794004639294_qzjpq`, Maxim's test scan.

**Fix (fix/costco-refund-gate-printed-total → main-test-features), Costco-only, approved by Maxim on 2026-11-06.**
`isPlacedRefundText`, in the Costco parser, replaces `isRefundText` at the gate. The definitive markers are
unchanged. A negative total counts only when it is placed: on its label's own line, or under a label that stands
alone, never under the last label of a run of amountless labels. The shared `isRefundText` is untouched.
Pinned in `__tests__/costcoRefundGatePlacement.test.js` and the prod-capture corpus (c666, c667).

**Old builds.** v3.1.0–3.5.0 keep the bug and cannot be updated over the air. The admin desk's **Suspected refund**
filter (`status=suspected_refund`, `receiptsRepo`) lists every live, unreviewed Costco receipt saved with a negative
total whose stored OCR prints none of `REFUND / MEMBERSHIP`, `APPROVED - REFUND`, `REMISE D'ACHAT` or a negative
items-sold count. It is read only, and *Mark reviewed* clears it. Nothing about the upload changes.

| Receipt | Warehouse | Scanned | Build | Stored → paper | Status |
|---|---|---|---|---|---|
| `r_1794004639294_qzjpq` | Gloucester #1362 | 2026-11-06 | Android 3.5.0 | −56.38 → 56.38 | Maxim's test scan; to be deleted at his say. Covered by the fix |

## RC-39 · The quality check reads no totals when a label run's amounts stream outside it (fixed, #579, 2026-11-13)

**Printed shape.** The same Gloucester #1362 receipt. Its SUBTOTAL / TAX / `**** TOTAL` labels are one run. On c667
the run's amounts stream **before** the labels, and on c666 **after** the grand-total row, behind a coupon.

**What goes wrong.** The parser reads 56.38 right on both (confidence 1.0). `readTotalsSection`
(`shared/costcoReceiptSections.js`) only places amounts inside the final totals block, so `readPrintedFigures`
returns subtotal / tax / total `null`. The receipt quality check then answers **refuse · totals_unread** on a right
parse: two readings of one paper, the RC-37 class. If the totals refusal is switched on in Admin, the shopper is asked
to retake a photo that was read right. This probably also explains why c667 was never saved.

**Status.** Open. It changes a shared Costco module (the sections reader feeds the quality check, the desk's reading
confidence and every Gemini proof), so it needs Maxim's call. Pinned as a named exception in
`__tests__/receiptProdCaptures.test.js` (`RC39_TOTALS_UNREAD`); the fix's PR empties that list.

**Proposed fix.** When the final block is a run of N amountless labels and exactly N bare amounts follow the grand
total row (or precede the run) with `subtotal + tax = total`, place them in order. That is the same
unique-closing rule the block already applies to its own amounts.

**2026-11-06.** Still open for photos (c666, c667 are photos). A PDF with the same streamed shape is no longer affected:
see RC-41.

**Fixed 2026-11-13 (#579; Maxim: "yes").** The replay of each capture showed the proposal above was wider than
needed. What kept the reader out was narrower, and each is fixed where it was, in `readTotalsSection`
(`shared/costcoReceiptSections.js`), still under the block's own unique-closing rule:

| Capture | What the text holds | What stopped the reader | Fix |
|---|---|---|---|
| `qzjpq` c666 | `SUBTOTAL` / `TAX` / `**** TOTAL` / `5.00-` / `•` / `⚫ 7.99` / `56.38` / `0.00` / `56.38` | the `•` line ended the block before its amounts | a stray mark (a line with no letter and no digit, at most 3 characters) is filler; a mark in front of an amount is dropped |
| `yk4ud` c733 | `SOUS-TOTAL` / `TAXE` / `**** TOTAL` / `#` / `3.00-F` / `44.99 F` / `10.00-F` / `192.92` / `27.70` / `220.62` | the `#` line | the same |
| c667 (`uj09h`, unlinked) | `56.38` / `0.00` / `56.38` / `0000397010 / 1941821` / `8888188 BLACKOYSTERS` / the three labels | the amounts above the labels were read past one line only | past two lines, when neither carries an amount |

c733 was listed under "an intermediate block before the final one". The replay shows the intermediate block is not
the cause: the final block's `#` is.

**Proof.** The three captures read 56.38 / 0.00 / 56.38 and 192.92 / 27.70 / 220.62 off the paper and pass the
quality check. `RC39_TOTALS_UNREAD` is deleted and the test asserts no right parse is refused.
`__tests__/costcoReceiptSections.test.js` › *RC-39* pins each shape and its limits (amounts behind a mark that do not
close stay unread; a second line is crossed only when amountless; a third never).

**Blast radius, measured.** 242 captures judged (the committed corpus and the 150 parked): 6 change, all of them these
papers and `215cu` c725 (RC-56). The quality check passes 139, was 133. No parser reading changed: 83 of the 150 parked
close before and after.

| Receipt | Warehouse | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1794004639294_qzjpq` (c666) | Gloucester #1362 | 2026-11-06 | Android 3.5.0 | right parse refused `totals_unread` | *covered by #579* |
| `r_1794010193111_uj09h` (c667) | Gloucester #1362 | 2026-11-06 | Android 3.5.0 | the same | *covered by #579* |
| `r_1794275895723_yk4ud` (c733) | Trois-Rivières #518 | 2026-11-09 | not looked up | the same | *covered by #579* |

## RC-40 · A two-digit Costco item number stays in the name (84 COKE) (fixed, hotfix 2026-11-06)

**Printed shape.** Costco prints a few staples under a two-digit item number: `84 COKE 32X355 17.89 Y`, and
`64 MEMBERSHIP RENEWAL` (Maxim). On a PDF the flat text splits it as `84` / `COKE 32X355` / `17.89 Y`.

**What goes wrong.** Every reader wanted 3+ digits: the engine (`receiptParsingShared.extractSku`, `cleanSku`,
`tryExtractItem`), the checks (`shared/receiptChecks.hasSku`), the wire contract (`displaySku`), the server's repos
and the desk's **Check database** (`lib/receiptDatabaseFill` dropped every product whose number had fewer than 3
digits, and `GET …/database-check` refused `sku=84`). So the line was stored as `84 COKE 32X355`, sku null. The desk
had no check for a missing item number, so a receipt that closed to the cent was **auto-approved 13 of 13** with an
unnumbered line. Check database found nothing, although product 47032 (sku 84, `COKE 32X355`) existed.

**Cases.** `r_1794006813485_uj6oq` (c669, Barrhaven #1263), `r_1794006890957_0xj8u` (c671), `r_1794006913406_c6xeg`
(c673): all three PDFs, Android 3.5.0, 2026-11-06. uj6oq and c6xeg were auto-approved.

**Fix (hotfix PR → main).**
- `shared/itemNumber` is the one rule: an item number is 2–12 digits. Adopted by the checks, the wire contract,
  `receiptsRepo`, shopper edits, watch items, Gemini proposals, the admin price lookup, product-name jobs, the
  database fill and the database-check route. Price tags, barcodes, the Sameday lookup and the Costco tax-code reader
  keep 3+ digits: on a shelf tag a bare two-digit number is not an item number, and the tax reader would read
  numbers inside product names as items.
- The engine gained an **additive** `readItemRow` hook (a store without it parses as before). Costco's
  `readCostcoShortItemRow` reads `NN NAME price` and `NNNNNNN XX price`, and `recoverTwoDigitItemNumbers` splits a
  `NN NAME` that the flat text re-zipped, only when the paper prints the number at the head of that row.
- **A department is not an item.** `93 PHARMACY`, `26 SPORTING`, `27 GARDEN`, `17 COOLER`, `13 FOOD` (refund and
  department lines in the corpus) are two digits and one word. Numbered, every pharmacy sale would be one product,
  and two prescriptions would read as a price drop (a push and a commission). They keep reading as before.
  `namesAProduct`: a second word or a size.
- New check `skus_present` (`shared/receiptChecks`): a product line without an item number (fees and deposits
  excepted) is **unverified**. The desk shows amber, and auto-approval needs n of n, so the receipt waits for a person.
  It informs only for a Gemini proof.
- **Old builds (≤ 3.5.0)** keep their parser. On a Costco scan upload the server recovers the number with the same
  rule (`lib/legacyItemNumbers`, in `persistReceiptItems`).
- `receiptDatabaseFill.normalizeName` drops a leading item number, so `84 COKE 32X355` matches `COKE 32X355`.

**Goldens.** On every photo the only change is COKE's sku 84 (`PXL_20260702_024137863`).

## RC-41 · A Costco PDF's flat text streams its totals away from their labels (fixed, hotfix 2026-11-06)

**Printed shape.** Two- and three-page Costco PDFs (costco.ca "download receipt"). Vision reads them page by page, and
the flat text streams a column at a time:

```
SUBTOTAL
321.04
Member
TAX
****
TOTAL
XXXXXXXXXXXXXXXXX
APPROVED -PURCHASE
AMOUNT: $329.49
…
Please Come Again
8.45
329.49
```

**What goes wrong.** The parser reads it right through the word geometry (329.49 = 321.04 + 8.45). But
`raw_ocr` was the flat text, and `shared/costcoReceiptSections` places no amount inside the final block. So the
desk read *TOTAL not read off the totals block; the amount is printed elsewhere* and *TAX not read off the paper*
(**Medium**), and the quality check read **Would refuse · totals_unread**.

**Cases.** `r_1794006788556_5zvc2` (c668, Kanata #541, 2026-11-06). In the corpus, G-12 and the three PDF refunds read
nothing from the flat text either.

**Fix: the PDF's structure, apart from the photo's.** A PDF's words are page-relative and exact (no tilt, curl or
fold; each page offset by 1e6). `shared/pdfReceiptRows` groups them by page and line, so every label sits beside its
amount. A photo is never detected as a PDF: its word boxes are in pixels (`isPdfWords`), and the OCR service flags a
PDF itself (`annotation.isPdf`).
- **Phone:** `src/services/receiptPdf` stamps `sourceKind: "pdf"` and `pdfPages`. A Costco PDF's `rawText`
  (→ `raw_ocr`) is its rows. The quality check treats a PDF as not a photo.
- **Server, for builds ≤ 3.5.0:** `lib/pdfReceiptText` runs after the capture link. When the capture is a PDF, the
  stored text's totals do not add up and the rows' do, `raw_ocr` becomes the rows (guarded on the text the phone
  sent). The quality check then judges the rows by the server's rules.
- `ocrCapture.envelopeText` adds a PDF's rows to its flat text (a superset), so a rows `raw_ocr` still links to its
  capture.
- The sections reader, the checks and the photo geometry are untouched.

**Proof.** The shared rows read the same SUBTOTAL / TAX / TOTAL / items sold as the photo geometry on all 39 PDF
fixtures. All 8 new production PDFs now pass every reading check (`receiptProdCaptures`: *a Costco PDF is judged on
its rows*). The one exception is Lévis i7aiw's documented unit gap.

**Not covered.** Costco PDFs already stored as flat text keep it until re-uploaded or backfilled (Maxim's call).

## RC-42 · A two-character item name drops the line (1722362 G2) (fixed, hotfix 2026-11-06)

**Printed shape.** `1722362 G2 23.99 Y` (Gatorade G2), Barrhaven 0xj8u (c671).

**What goes wrong.** `tryExtractItem` keeps a name only when it is longer than 2 characters, so the line was dropped
and the receipt was $23.99 short (lines 616.01, printed SUBTOTAL 640.00).

**Fix.** Costco's `readItemRow` hook (RC-40) reads `NNNNNNN XX price` when the two characters hold a letter. c671
closes to the cent.

## RC-43 · Refusals made on scan, with credit wording (fixed, hotfix 2026-11-06)

Not a parser root cause: the app's flow. Maxim: *"The receipt refuses for any reason (expired, upside down, not
balanced, ....etc) should never be refused on scan but on 'Start tracking', the app should always give the user the
option to edit before refusing and when refused he still can edit, rescan or cancel … never mention 1 credit was
used."*

- `receiptParser.deferEligibilityRefusal`: expired and the quality check come back on the scan as `pendingRefusal`.
  The review opens with an amber heads-up card.
- **Start tracking** judges the reading again as edited (`ScanScreen.judgeBeforeTracking`: expired on the saving date,
  then `applyQualityCheck`). A refusal offers **Edit** (nothing spent, the review stays), **Rescan** or **Cancel**.
  Charging is unchanged: an expired receipt is charged when the refusal is final, a quality refusal never.
- What the receipt *is* (gas, refund-only, not a supported store, outside Canada, unreadable) is still refused at
  scan: there is nothing to edit. Those popups now offer Rescan / Cancel.
- No refusal or error copy mentions credits (`scan.rejectedCreditNote` removed; `retakeBody`, `unreadableBody`,
  `rejectedStoreBody` and `sourceGoneBody` rewritten, EN + FR).

## 2026-11-12 · The seven Costco PDFs uploaded 11-09 → 11-12 — cases (RC-44 … RC-47)

Every Costco PDF uploaded between 2026-11-09 and 11-12 was wrong at scan; each was then corrected by hand or by
Gemini. Their captures (c724 … c842) were exported on 2026-11-12 and each PDF was replayed with the code the phone
ran until it gave the reading stored at scan. Then one input shape at a time was neutralised in the capture (never
the parser), through the same feed:

| Receipt | Warehouse | Paper (lines sum) | Stored at scan (replayed exactly) | Wrapped rows put back on their row only | Tax code `2` given a letter only | Both |
|---|---|---|---|---|---|---|
| `uudf6` (c724) | Nepean #540 | 338.94 | 25 lines, 352.94 | 352.94 | **338.94** | 338.94 |
| `dgxv6` (c790) | Sherbrooke #1367 | 215.76 | 11 lines, 199.77 | not run alone | not run alone | 199.77; **215.76** with the `TAP` rule narrowed and nothing else |
| `qpwyg` (c813) | Saint-Jérôme #529 | 184.40 | 12 lines, 239.38 | **184.40** (10 lines, 14 units) | 239.38 | 184.40 |
| `hattg` (c814) | Saint-Jérôme #529 | 126.23 | 10 lines, 104.74 | 104.74 | 131.73 | **126.23** |
| `2laj6` (c815) | Sherbrooke #1367 | 184.10 | 13 lines, 186.10 | **184.10** | 186.10 | 184.10 |
| `7uozf` (c816) | S Winnipeg #549 | 432.80 | 18 lines, 398.82 | 398.82 | **432.80** (19 lines, 20 units) | 432.80 |
| `7r7fx` (c842) | Montréal #515 | 169.26 | 9 lines, 169.16 | **169.26** | 169.16 | 169.26 |

Each receipt closes to the cent on its printed Total Partiel / SUBTOTAL, tax, TOTAL and both items-sold counters
once its own shape is neutralised, so there is no fifth cause among them. Production's corrected rows agree with the
paper on every amount (SELECT, 2026-11-12).

Two things the stored rows still had wrong after those corrections, **corrected on 2026-11-12** (Maxim: "Fix the
problems you found in production"):
- `qpwyg` was stored with 11 units and `hattg` with 12; the papers print 14 and 11. The amounts were right. The
  corrections of 02:03 and 02:07 UTC had left `1915043 JACHS JACKET` x1 for `2 @ 24,99`, `2029105 LEGGING LOLE` x1
  for `3 @ 19,99` and `1424970 CASHMERE PRE` x2 for one, so three price points were a multiple or a half of the unit
  price (39.98 / 49.98, 59.97 and 10.75 / 13.50 for 19.99 / 24.99, 19.99 and 21.49 / 26.99). The names were the
  shifted ones of RC-44, and they had filled the French label of 12 products (`LOLE 2BITE` on the brownies,
  `PACANE JUS` on the juice, `SUCRE KS` on the hazelnut spread). Both rebuilt from the paper with the repair tool
  (specs `backend/data/bad-scan-repairs/r_1794448793842_qpwyg.json` and `r_1794449022531_hattg.json`, `language: fr`):
  10 lines / 184.40 / 14 units / savings 15.00 and 11 lines / 126.23 / 11 units / savings 12.50; 4 and 8 French labels
  put back to the printed names. Cases of RC-44, RC-45 and RC-46, *covered by #571* for new scans.
- `tmvzm` (a photo, RC-47) had its lines summing to 399.32 for the paper's 407.31 (TOTAL 441.26, tax 33.95). **This
  was not a parser miss**, as first written here: the line `347937 ROTI CHICKEN 7.99` was read and stored at scan
  (item 6445, position 0) and was removed from the owner's own phone on 2026-11-12 02:27:18 UTC
  (`receiptsRepo.softDeleteItemForUser`). Maxim chose to restore it: one guarded UPDATE cleared that line's delete
  stamp (`backend/data/bad-scan-repairs/2026-11-12-tmvzm-restore-line.sql`); 28 lines, 407.31, 36 units. No root
  cause: no receipt line was wrong.

## RC-44 · A PDF name printed on two lines is read as three rows; beside an `N @ price` line a line of the name becomes an item (fixed, hotfix 2026-11-12)

**Printed shape.** A Costco PDF (costco.ca / the app's "download receipt") is a table: quantity line, item number,
name, amount, tax code. A name too long for its column is printed on two lines and the row's other cells are centred
between them:

```
POULET
347937        7,99 B
ROTI
2 @ 24,99
JACHS
1915043      49,98 B
JACKET
```

Measured on every Costco PDF in the corpus (37 fixtures): the lines of one cell are 0.7 to 0.9 of a text height
apart, two rows of the table never closer than 1.7.

**What goes wrong.** The parser read a PDF as it reads a photo: `receiptGeometry.reconstructRowsFromAnnotation`
clusters words into rows by their height, so the three lines are three rows, and the Costco parser's row repairs
(`joinNameAboveShortTailSkuRow`, the column-split reshape) decide which name line goes with which number. One wrapped
name alone was usually re-joined (which is why 3xtvv and the G-n fixtures closed). Beside an `N @ price` line it was
not: `ROTI` / `2 @ 24,99` was read as an item named ROTI at 24.99, and `JACKET` / `3 @ 19,99` as JACKET at 19.99.
The same lines also shifted names between items on receipts that closed: `hattg` read `1072225 POULET PAINS` for
`PAINS QUINOA`, and the corpus held `FRAG COTT CHS 2KG`, `TOMATO REESE PIE`, `Item #2607455` and `Item #1450776`
(two "placeholder name" warnings). A wrapped fee row lost its amount (`DEPOSIT` / `9481 0.10` / `CL/2067612`).

**Since.** The geometry reading of PDFs (2026-06-03); every build in the stores. Not a regression: the first
French PDFs with many wrapped rows arrived on 2026-11-12.

**Cases.** `qpwyg` (8 of 10 items wrapped, +44.98 of phantom items), `7r7fx` (DEPOSIT 0.10 lost), and the names of
`hattg`, `7uozf` (`WNDSHLD` for `WNDSHLD WASH`), `dgxv6`.

**Fix.** `shared/pdfReceiptRows`: a PDF's rows are known, not searched for. A line is joined to the row it wraps
only when it is closer than 1.1 text heights **and** every word of it is right of the row's number **and** none of
it is an amount; the row is then read number, name top to bottom, amount, tax code. `pdfRows` (the paper every check
reads, phone and server) and the new `pdfRowWords` (the same rows as words) share that one definition.
`src/services/receiptPdf.pdfParserInput` hands the Costco parser those rows, as words and as text; the parser itself,
the photo geometry and `receiptParsingShared` are not changed, and a photo never takes the branch
(`costcoPathImmutability` passes unchanged).

**Proof.** Table above (`qpwyg`, `7r7fx`). On the 30 older Costco PDF fixtures no figure moved; the golden diff
holds only the row text and 22 names: 21 corrected or completed (the two placeholder names read), and one read with
a space it did not have (`OMG ! CINNABN` for `OMG CINNABN`: Vision returns the `!` as its own word and the rows join
words with a space).

## RC-45 · A PDF coupon whose name is wrapped is not applied (fixed, hotfix 2026-11-12)

**Printed shape.** The coupon row of an item with a wrapped name is wrapped the same way:

```
KRAFT
390241        2,00-
TRANCH
```

**What goes wrong.** Read as three rows, `390241 2,00-` is a coupon number with no name and no item reference; the
name lines around it join the neighbouring items (`680 KRAFT TRANCH KRAFT`). The coupon is not applied and the
receipt is over by its amount.

**Cases.** `2laj6` (2.00 over), `qpwyg` (JACHS JACKET 10.00), `hattg` (CASHMERE PRE 5.50, hidden behind RC-46).

**Fix.** The same row join as RC-44: the row reads `390241 KRAFT TRANCH 2,00-`, the named-coupon shape the parser
already resolves (`3282174 AIGLEFIN 24,99` / `397722 AIGLEFIN 5,00-` closed before).

**Proof.** Table above (`2laj6`; `hattg` needs RC-46 too).

## RC-46 · A row whose tax code is the digit `2` is not a priced row (fixed for PDFs, hotfix 2026-11-12)

**Printed shape.** `2268801 PEKKLE 3PC 14.99 2`, `8884321 TUFF LEGGING 33.98 2`, `1424970 CASHMERE PRE 26,99 2`.
The code `2` marks a row taxed with the receipt's second tax only: on `uudf6` the tax summary prints
`(A) HST 13.12` and `(B) 5% GST 0.75`, and 0.75 is 5 % of PEKKLE's 14.99 (children's clothing); on `hattg`
`(B) 5% GST 2,07` is 5 % of CASHMERE's 21.49 plus QUANTUM's 19.99.

**What goes wrong.** Every price pattern of the engine allows one tax **letter** after an amount
(`[HPFRYNGB*]`), and `costcoReceiptParser.normalizeStrayTaxFlags` (2026-10-09, #413) rewrites a stray letter only.
A row closed by a digit is not a priced row: the flat-text reading drops the item. On `uudf6` the geometry reading
kept the row but the parser preferred the other reading, which had lost three coupons (14.00 over).

**Cases.** `uudf6` (14.00 over), `7uozf` (33.98 short, 2 units), `hattg` (21.49 short). Blast radius (prod, SELECT
on `raw_ocr`, 2026-11-12): 9 receipts print the code. 5 PDFs: these three plus `pxzjm` and `vuozi` (uploaded
10-18 and 10-20, both close today, captures not exported). 4 photos: `41ub6`, `5clwk`, `f3nej`, `yvflx`.

**Fix (PDF only).** `receiptPdf.pdfParserInput` hands the parser the digit as `F`, the parser's own rule for a tax
code it does not know (the code is only evidence that the row carries a price; the tax is read from the printed TAX
row). Only on a row that opens with an item number and whose last two words are an amount and one digit. The paper
(`raw_ocr`) keeps its `2`.

**Open.** The photo path is unchanged: a paper receipt prints the code too (the four photos above; two were deleted
by their shoppers, the other two close today). To be checked in the photo step, with the proposal to add digits to `normalizeStrayTaxFlags` (a change to
the frozen Costco parser: Maxim's call).

**Proof.** Table above (`uudf6`, `7uozf`; `hattg` with RC-45).

## RC-47 · An item named `WALL TAP` is removed as the contactless payment (fixed, hotfix 2026-11-12)

**Printed shape.** `1949500 WALL TAP 19.99 B` (a Wi-Fi wall plug), with its coupon `393460/1949500 4.00-` under it.

**What goes wrong.** `shared/ocrCleanup.js`, noise rule `chip-tap` (commit `02e9ec6`, 2026-07-02, first shipped in
v2.8.2): `\bTAP\b` anywhere on a line marks a payment line. The item row left the text and the words before any
parser saw it; the coupon then had no item and was dropped too. The receipt is 15.99 short, and the row is not in
`raw_ocr` either, so no later reader (Gemini, the desk) could see it.

**Cases.** `dgxv6` (PDF, 2026-11-11), `tmvzm` (photo, Guelph #1168, 2026-11-08, both passes: 391.32 for 407.31),
`kxuag` (a photo of `dgxv6`'s receipt, cut above its totals). Blast radius: every receipt holding item 1949500, on
every build; three in the exported captures of 11-06 → 11-12. Measured on all 341 fixtures with word boxes: these
are the only item rows the cleanup removes.

**Fix.** `TAP` is not the payment word on a row that opens with an item number (3 to 7 digits) and a name. The
payment lines (`TAP`, `MASTERCARD TAP`, `VISA TAP 25.00`, `01 TAP 25.00`) are removed as before. This is the one
change of the hotfix that reaches photos: on the 168 captures exported on 11-12, the only readings it changes are
`tmvzm` (closes) and `kxuag` (gains the line).

**Not covered.** A flat-text line holding the name alone (`WALL TAP`, the number and the amount on other lines) is
still removed; the word rows, which the parser reads first, keep it. A general rule "an item row is never payment
noise" was measured and **rejected**: `00 APPROVED : $ 182.24` and `01 APPROUVE : 20.97` have the same shape.

## 2026-11-12 · Photos of 11-06 → 11-12 that do not close — open cases, first pass (cause not isolated)

Each capture's reading by the current parser (with the hotfix above), compared line by line with the receipt's
corrected rows in production. This says **what** is wrong on each, not yet why: no replay against the build that
scanned, no shape neutralised, so no `RC-n` is named. Captures are parked outside the repo until each has ground
truth. A receipt is scanned in two passes (1200 px, then 2000 px) and the phone keeps the better one: where one pass
closes, the shopper most likely saw the right reading.

| Receipt | Pass | Parser vs paper (lines) | What differs |
|---|---|---|---|
| `o31au` | c652 | 308.81 / 306.81 | PLMLIVE's 2.00 coupon not applied; its row read `YUR 3862780 PLMLIVE 4.3L`, item number lost. **c653 closes.** |
| `bquwu` | c654 | lines right | TAX read as the TOTAL (94.23). **c655 closes.** |
| `97zj1` | c716, c717 | 483.69 and 530.67 / 546.64 | 3 to 4 items lost, prices paired a row off (CLEMENTINES 8.69 for 10.99), `1254041` read `1254` + `41 BURRATA`. 40 lines; photo quality to check. |
| `egy2e` | c719 | 195.40 / 198.33 | one item lost, NEXXUS's 9.00 coupon not applied, a 4-cent misread, TOTAL read `2`. |
| `egy2e` | c720 | 203.33 / 198.33 | BIOSTEEL's 5.00 coupon not applied. |
| `215cu` | c725 | 124.39 / 122.39 | KRAFT TRANCH's 2.00 coupon not applied; TOTAL read as the tax (6.04). **c727 closes.** |
| `yk4ud` | c733, c734 | 195.92 and 184.93 / 192.92 | a `/ MULTIPLE` coupon read as an item at 34.99; ADIDAS quantity lost; PEKKLE's 3.00 coupon not applied. |
| `6ijmw` | c762, c763 | 424.47 and 427.47 / 476.46 | FIRE EXTING 44.99 read 11.99 / 14.99 (the price of a neighbour), OTTAVIO `2 @` lost, an eco fee took an item's amount. |
| `c8ncy` | c766, c767 | 166.86 / 162.86 | FRAISES's 4.00 coupon not applied (two lines of the same item); `3373517` read `33 3517`. |
| `68zqn` | c771, c772 | 65.04 / 248.77 | 5 of 10 items lost in both passes. |
| `5z1ue` | c795 | 140.32 / 137.32 | POMMES AMBRO's 3.00 coupon not applied. |
| `j3b5t` | c802, c803 | 16.82 and 40.89 / 118.90 | most items lost; 6.99 read 6.91. Photo quality to check. |
| `bqxuz` | c829, c830 | lines right (327.85) | TAX read 15.69 for 47.00. |
| `6bwdq` | c779, c780 | 823.70 and 803.71 for a printed 849.76 | deleted by the shopper; no corrected rows to compare. |

The common shape is a **coupon not applied** (6 of the 13 receipts with corrected rows), then a **tax or total
misread** on lines that are right (3), then rows lost or prices paired a row off on photos whose quality has to be
checked first (4). Each needs its replay before a cause
is named, and any fix is in the Costco parser or the photo geometry, which are frozen: Maxim's confirmation first.

**Second pass, 2026-11-12 (Maxim: "you can do your proposal").** Each capture was replayed with a debug view of
what the parser is handed (the cleaned geometry rows and the flat text) and of the judge's scores. Five causes are
named below (RC-48 … RC-52) and fixed in #572. Status of the table above after it:

| Receipt | After #572 | Cause |
|---|---|---|
| `egy2e` c720 | closes | RC-48 |
| `68zqn` c771, c772 | close (248.77) | RC-48 |
| `bqxuz` c829, c830 | close | RC-50 |
| `bquwu` c654 | closes (the quality check refuses the frame as tilted; c655 is the kept one) | RC-50 |
| `c8ncy` c766, c767 | close | RC-51 |
| `5z1ue` c795 | closes | RC-52 |
| `215cu` c725 | lines right (122.39); TOTAL read `128,13` for 128.43, so it stays flagged. c727 closes | RC-51; the misread digit is OCR |
| `o31au` c652 | open: `YUR 3862780 PLMLIVE 4.3L 9.99 FP`, a stray word before the item number, so the coupon finds no item. c653 closes | not fixed (proposal: drop a 1-4 letter word before an item number on a full item row) |
| `egy2e` c719 | open: `9.0 - FP` (a digit lost), `14.89 /`, `11.45` for 11.49 | OCR damage, no rule |
| `yk4ud` c733, c734 | open: two totals blocks (RC-7 family); the second block's `/ MULTIPLE 3,00-` goes to LEVURE, not PEKKLE | not isolated |
| `97zj1`, `6ijmw`, `j3b5t` | open | photo quality not checked yet |
| `6bwdq` | open, deleted by the shopper | no corrected rows |

Measured on the 159 captures: 79 closed before, 89 after. Every reading that changed was diffed; none that closed
lost a line. Two that closed were first made worse by a draft of the change and are why the two tie rules exist
(`c698`, `bfjc0`).

## RC-48 · A pair of tax letters after an amount is not a tax flag: BC's `GP`, Quebec's `FP` misread (fixed, #572)

**Printed shape.** British Columbia prints `GP` on a row taxed with both taxes: `2037924 TH GLOVE 36.99 GP`
(Vancouver #552). Quebec prints `FP`, which Vision misreads as another pair: `24.99 FR`, `34.99 FR`, and glued to a
coupon's minus, `5,00-FF` (St-Hubert #1359).

**What goes wrong.** Every price pattern allows one tax letter. `collapseBothTaxesFlag` knows `FP`;
`costcoReceiptParser.normalizeStrayTaxFlags` (#413, 2026-10-09) rewrote a pair only from `[FPH]{2}` and only after a
space. A row closed by `GP` or `FR` was not a priced row: the item fell out. `5.00-FF` was not a coupon amount.

**Cases.** `68zqn` (4 of 10 items lost, 65.04 read for 248.77), `egy2e` c720 (BIOSTEEL CRE and TIDE PODS out of the
geometry reading, BIOSTEEL's 5.00 coupon out of the flat one: 203.33 for 198.33). Blast radius (prod, SELECT on
`raw_ocr`, 2026-11-12): 1 receipt prints `GP`; production holds 2 British Columbia receipts in all. Every BC receipt
with an item taxed twice was exposed.

**Fix.** Any two tax letters after an amount, spaced or glued to a minus, are one flag.

**Proof.** Both captures close to the cent and are pinned in `receiptProdCaptures`; `costcoPhotoShapes` › RC-48.

## RC-49 · A tax code printed as a digit, on paper (RC-46 on a photo) (fixed, #572)

RC-46 fixed the PDF path only. The same rule now runs on a photo: a row that opens with an item number and closes
with an amount and one digit carries a price (`normalizeStrayTaxFlags`). No capture of the 159 needed it to close;
4 photos in production print the code (`41ub6`, `5clwk`, `f3nej`, `yvflx`, see RC-46).

## RC-50 · The tax summary's `TOTAL TAXES` was taken for the totals block's `TAXE` (fixed, #572)

**Printed shape.** The totals block prints `TAXE 47.00`. Further down, the tax summary prints
`P T.V.Q. 9.975 %`, `F T.P.S. 5 %`, `TOTAL TAXES`; on a tilted photo its amounts sit a row off their labels:
`F T.P.S. 5 % 31.31` / `TOTAL TAXES 15.69` (15.69 is the T.P.S. alone).

**What goes wrong.** `receiptParsingShared.extractTax` reads the tax label by label over the whole text and prefers
an aggregate label (`TOTAL TAXES`) to the block's `TAXE` row. Design rule 11 (the tax is the row before the grand
total) was applied by the checks, not by the parser.

**Cases.** `bqxuz` (lines right, 327.85; tax 15.69 for 47.00), `t7iig` c260 (the RC-12 tax misread: closes now),
`bquwu` c654 and `5n79y` (the TOTAL read off the TAX row), `v3u8j` c257 and `PXL_…005` (tax unread).

**Fix.** `takeTaxFromClosedTotalsBlock`: each candidate reading and the chosen one take the tax of their own text's
totals block, only when that block is read whole from the paper and closes on itself (SUBTOTAL + TAX = TOTAL to the
cent, `shared/receiptPrintedFigures`). `unreadImpossibleTax`: a tax not below the lines and at most 20 % above them,
with no other total read, is the grand total on the TAX row; the tax is then unread, never derived.
`receiptParsingShared` is not changed.

## RC-51 · An item row welded word by word with its own coupon row (fixed, #572)

**Printed shape, as the tilted photo's rows come out.** `2430233 FRAISES 2430233 15.99 4.00-`,
`0000393832 2430233 / FRAISES 2430233 15.99 4.00-`, `0000392174 680 KRAFT / 680 TRANCH 2.00- 9.99`.

**What goes wrong.** `splitWeldedCouponRows` reads the neighbour shape only (the coupon of another item). No coupon
rule reads this one: the coupon is lost.

**Cases.** `c8ncy` both passes (4.00 over), `215cu` c725 (2.00 over).

**Fix.** `splitSelfWeldedCouponRows`: split back into `2430233 FRAISES 15.99` and `/2430233 4.00-` only when the row
opens with an item number, that same number is on it at least twice and no other number is, and it holds one amount
with a minus and a larger one without.

## RC-52 · A coupon amount whose reference row the cleanup removed (fixed, #572)

**Printed shape.** `214203 POMMES AMBRO` / `9.99` / `3.00-`. The row between, `0000397… /214203`, was read as one
run of digits and removed by the compliance cleanup as a long number (it is absent from `raw_ocr` in production, and
the exported capture shows `[ID]` in its place).

**What goes wrong.** A bare amount with a minus and no reference is skipped by `handleCostcoTpdLine`.

**Case.** `5z1ue` c795 (140.32 for 137.32).

**Fix.** The bare amount is the coupon of the item above when the row above is that item's price, the item has a
number, no coupon yet, one unit and costs more, and the next row is not a coupon reference.

**Open.** The cleanup still removes the reference row; the amount is recovered, the coupon number is not.
*Covered by #577 (2026-11-13, Maxim: "Do both of them"):* `shared/ocrCleanup` keeps the fused zero-padded form
(`0{3,4}3\d{5}` + a 3–8 digit item number, e.g. `0000397215214203`) over a coupon amount, on the row or right under
it, in the flat text (past the `long-id` line rule) and in the word rows (past the 10+-digit word rule), never on the
member row. `resolveSlashlessCouponRefs` puts the slash back only for an item number printed on the receipt.

## 2026-11-13 · The second round of open photos

| Receipt | Pass | After #577 | Cause |
|---|---|---|---|
| `o31au` | c652 | **closes** (306.81) | RC-54 |
| `yk4ud` | c733 | **closes** (192.92, 8 of 8); refused by the quality check as `totals_unread` (RC-39 family: an intermediate block before the final one). *Covered by #579: the quality check passes it* | RC-55, RC-39 |
| `yk4ud` | c734 | open: the geometry reading is right (192.92) but its `TAXE` row is empty and `**** TOTAL 220.62 27.70` carries both amounts; moving 27.70 back would be the "re-zip one label later" design rule 2 forbids | — |
| `215cu` | c725 | open: TOTAL printed `128,13` for 128.43 (one OCR digit). c727 closes. *Covered by #579: the TOTAL is the amount paid* | RC-56 |
| `egy2e` | c719 | open: `9.0 - FP`, `11.45` for 11.49, TOTAL `2`. c720 closes | OCR, no rule |
| `j3b5t` | c802, c803 | open: the photo's right edge cuts the last digit of every amount (`6.9)`, `12.4)`, `3,0)-`, `118.9)`). Refused in production (`totals_unread`) | photo, the gate's |
| `6ijmw` | c762, c763 | open: tilt 0.7° but rows welded across each other (`2003373 FATRLIFE / 1121754 49.99`, `1950599 / LUNCH 1487204 PLATES 15.99 7.00 H`) and prices a row off; refused in production (`items_sold_mismatch`) | photo (curl), geometry |
| `97zj1` | c716, c717 | open: tilt 4.8°; coupon rows welded into item rows with the coupon number split around the item number (`0000392 2077977 50/1254041 NAKED & SAUCY 9.99 4.00-`), `1254041` read `1254 41`; refused in production | photo (tilt), geometry |

Measured on the 150 parked captures of 11-03 → 11-12: 81 closed, 83 close; no other reading changed.

## RC-53 · An item number filled from the name alone, against the digits the paper printed (fixed, #576)

**Printed shape.** `#249003 KS SPANISH` / `29.99` (v0leb, Gloucester, 2026-11-13). The `#` is the 4 of `4249003`.

**What goes wrong.** The phone read no item number (a `#` is not a digit), so the line reached the save with a name
and no number. `lib/receiptDatabaseFill.fillLines` filled the number from the **name alone**, by bigram similarity over
the store's ~15,000 products, ignoring the digits printed on the row: `KS SPANISH` → Spanish Onion `1325111`. Every
line whose number did not read as a number went this way (`SG-2154720 MADEGOOD B`, `2O51308`, `1797636 HAVARTI` on a
row the line lost) — a right pick was luck when the name was unique.

**Case.**

| Receipt | Store | Date | Build | What | Status |
|---|---|---|---|---|---|
| `v0leb` | Gloucester (ON) | 2026-11-13 | phone | KS SPANISH 29.99 stored as Spanish Onion 1325111 for the paper's `#249003` | Repaired by hand (Maxim, 2026-11-13, to 4249003); *covered by #576* |

**Proof.** `backend/tests/skuPositionalMatch.test.js` replays the line: today's fill gives `4249003` (digit cost 0.25,
its receipts print `KS SPANISH`), `1325111` is not a candidate (cost above 2). Production scan (SELECT, 2026-11-13) of
every live line whose number is not printed on its own paper: the other name-only fills are right or plausible
(`UNSALTED` 73328, `BRIOCHE HAMB` 1130697, `HAVARTI TRAN` 1791636); the rest are hand repairs.

**Fix.** `services/catalog/skuMatch`: `digitPattern` keeps the digits printed for the line in their positions (the
line's own unreadable read, or the token in front of its name on its OCR row); `digitCost` is a weighted edit distance
(a lost digit or a look-alike letter ¼, a commonly confused pair ½ — 8↔3, 1↔7, 3↔6, 5↔6, 0↔8 … — anything else 1, at
most 2 in all); `choosePositionalMatch` needs the name to fit too (0.5), a combined confidence of 0.72 and a lead of 0.1
over the next candidate, else the line keeps no number. A line whose paper printed no digits is matched on its name as
before.

**Not changed.** The catalogue correction of a number that IS read (`lib/receiptCatalogMatch`, one edit away). `iiead`
`2039721 BC CREW` → `2039720` (the Small) was looked at: Maxim, "this example is not a bug if this is the good product".

## RC-54 · A stray word in front of an item number (fixed, #577)

**Printed shape.** `YUR 3862780 PLMLIVE 4.3L 9.99 FP` over `0000392185/3862780 2,00 - FP` (o31au c652, Brossard #521).

**What goes wrong.** A fragment of the photo's edge glued to the row; the row no longer opened with its item number, so
it was read as a nameless line and PLMLIVE's 2.00 coupon found no item (308.81 for 306.81).

**Fix.** `dropStrayWordBeforeItemNumber`: a 1–4 letter word is dropped only on a full item row (a 4- to 7-digit number,
a name, an amount with no minus), never a word the receipt prints there (TPD, CPN, TAX/TAXE, TPS, TVQ, SOUS, …).

## RC-55 · A MULTIPLE coupon under the second unit of an item rung twice (fixed, #577)

**Printed shape (yk4ud c733, Trois-Rivières #518).**

```
2268801 PEKKLE 3PCE 14.99 F
0000394391 / MULTIPLE 3.00 - F        ← first PEKKLE's
…
307244 LEVURE 7.99
2268801 PEKKLE 3PCE 14.99 F
0000394391 / MULTIPLE 3.00 - F        ← second PEKKLE's
```

**What goes wrong.** `/ MULTIPLE` names no item, so `handleCostcoTpdLine` gave it to "the item parsed last". The engine
folds a second unit at the same unit price into the first line (one product, one line), so the line parsed last was
LEVURE: the second PEKKLE's 3.00 came off LEVURE, and ADIDAS CHAUS's second 10.00 was lost the same way (195.92 for
192.92). `splitMixedValueLines` then split the half-couponed lines back in two.

**Fix.** A MULTIPLE coupon reduces the item printed on the row right above it (its item number's line); when that row is
not an item row (the flat text's bare price), the line parsed last, as before.

## RC-56 · The TOTAL row misread by one digit (fixed, #579, 2026-11-13)

**Printed shape (215cu c725, Pointe-Claire #528, 2026-11-05).** The paper prints `**** TOTAL 128.43`. Vision read the
row as `128,13`. Below the block the payment prints the amount paid again, and the summary the tax:

```
SOUS-TOTAL
TAXE
18.99 F
6.00-F
122.39
**** TOTAL
6.04
128.13            ← the paper prints 128.43
2026/11/05 16:17:48
…
TOTAL TAXES
128.43            ← the amount paid (its MONTANT label is removed by the compliance cleanup)
0.00
3.59
2.45
6.04
```

**What goes wrong.** 122.39 + 6.04 is not 128.13, so no assignment of the block's amounts closes and
`readTotalsSection` reads nothing: subtotal, tax and total unread. The lines are right (122.39 after RC-51) and the
phone's total is right (128.43), but the quality check answers **refuse · totals_unread** and the desk shows the total
unverified. Design rule 2 said an amount that cannot be placed is never guessed, so the paid amount was not looked at.

**Fix (design rule 2's one exception; Maxim, 2026-11-13: "yes").** When the block does not close, and its own
SUBTOTAL and TAX (in print order, tax at most 20 % of the subtotal) add up to an amount printed on its own line below
the block and above the footer, and the TOTAL as read has the same number of digits as that amount and differs in
exactly one, the TOTAL is that amount (`bound.total = "payment"`). Only one reading of the block may give it. It
also applies when the three amounts print beside their labels. The SUBTOTAL and the TAX are never taken from below.

**Proof.** c725 reads 122.39 / 6.04 / 128.43 and passes. `costcoReceiptSections.test.js` › *a TOTAL misread by one
digit* pins the refusals: no amount below, a different amount below, two digits off, a lost digit, an amount in the
footer, and a block that already closes.

**Blast radius.** Production was not searched for the shape (it needs each receipt's OCR replayed); on the 242
captures only c725 takes this path.

| Receipt | Warehouse | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1794274792193_215cu` (c725) | Pointe-Claire #528 | 2026-11-09 | not looked up | right reading refused `totals_unread`; c727 of the same paper closes | *covered by #579* |

## RC-57 · A bare amount borrowed under a label-only TOTAL, below the lines (ground rule G4; open, 2026-11-15)

**Printed shape (k06zo, Candiac #556, 2026-11-14).** The photo lost the amounts of the last rows and of the totals
block. What Vision kept of the block is two labels read (`TAKE` is `TAXE`) and one amount, which is an item's price:

```
417607 PAINS BELGE
17911 CANARD FRAIS
1043818 PAINS C ABAT
88426 CONCOMBRES
SOUS-TOTAL
TAKE
**** TOTAL
7.45             ← an item's price, not the total
```

**What goes wrong.** The phone stamps `printedTotal` with the older reader,
`receiptParsingShared.extractPrintedTotal` (`src/services/receiptParsingShared.js`, introduced in `c1fe69a6` #133,
first shipped in **v2.8.2**; the next-line borrow in `0524e160`, 2026-07-09). Under a label-only `**** TOTAL` it
takes the next bare amount: 7.45. The scan screen then locked 7.45 as the printed total against 15 lines summing
192.89, and the receipt was stored and shown as *Subtotal $192.89 · Total $7.45*. The sections reader
(`readTotalsSection`, design rule C4) reads **no** total from the same block: two labels read, one amount, nothing
closes. Two readings of the same paper disagreed, and the screen trusted the one that guesses.

**Proof.** `__tests__/receiptGroundRules.test.js` replays the stored OCR (`receipts.raw_ocr`) and the 15 stored line
totals: `groundRuleViolations` returns G4; `establishPrintedFigures` establishes no total; `settlePrintedTotal`
clears the borrowed 7.45 and shows lines + tax with `totalUnread`. Neutralising only the input (an amount on the
`**** TOTAL` row equal to the lines) keeps the printed total locked.

**Fix shipped (hotfix/receipt-ground-rules).** Not a parser change. The ground rules
(`Technical/Receipt_Ground_Rules.md`): the scan review keeps a printed total that breaks G4 only when the paper
establishes it (`src/services/receiptPrintedTotalTrust.js`), otherwise the total is unread and the shopper types it;
both receipt screens say when stored figures break G3/G4/G5; the desk and every AI proof run `ground_rules`.

**Parser change (Maxim, 2026-11-16: "if we can optimize … get better results than the actual and the older ones,
please optimize").** Measured before deciding: the parser's own reading 91 right / 0 wrong / 2 unread on the 93 Costco
captures with a hand-read total; `establishPrintedFigures` alone 90 / 0 / 3. They miss different captures, so the
parser now uses both (`applyHeaderFieldsFromRawText`): 92 / 0 / 1. Replacing one with the other would have lost a
capture. Pinned in `receiptProdCaptures.test.js`; numbers and the golden-snapshot moves in `Receipt_Ground_Rules.md` §5.
The total shown is now never blank (the chain `receiptTotalToShow`, same doc §2).

**Blast radius (prod, SELECT only, 2026-11-15).** 352 live receipts, 3 break G4. 120 committed captures: one has a
borrowed total cleared (`vdxrw`, whose re-OCR reads the TOTAL as `× 13.62` for 313.62); none would be shown with
impossible figures.

| Receipt | Store | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1794697475248_k06zo` | Costco Candiac #556 | 2026-11-14 | not looked up | lines 192.89, tax 0.00, total 7.45 (borrowed); 6 lines lost to the curl; one coupon lost → a false drop (30 credits) | **repaired 2026-11-16** from the photo (21 lines, 265.94); false drop refunded 2026-11-16 (30 credits), apology notice #10 pending approval |

The other two receipts that broke G4 were replayed and have other causes: `nomr1` is RC-58; `cj1k9` is not a receipt
(a mailbox import of a locked store's email body, Bugs #368), to be rejected.

## RC-58 · A line added by hand that the paper does not print (open, 2026-11-16)

**Shape (nomr1, Rimouski #1720, 2026-10-31).** Scanned right and admin-reviewed the same day: 6 lines, SOUS-TOTAL 71.44,
TAXE 6.44, TOTAL 77.88, 6 items sold. On 2026-11-12 a seventh line was added on the phone, `9626920`, 2 × 45.99, filed
under a synthetic `ln:` product. The receipt then read lines 117.43 against its total 77.88.

**What goes wrong.** Nothing in the phone's receipt editor compares an edit with the receipt's own figures: an edit that
makes the total fall below the lines (G4) is saved without a word.

**Proposed change (not made).** The receipt editor shows the ground-rules notice live (`receiptFiguresNotice`) and asks
before saving an edit that breaks a figure rule, without refusing it (the shopper may be fixing a total the scan got
wrong).

| Receipt | Store | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1793483582333_nomr1` | Costco Rimouski #1720 | 2026-10-31 | not looked up | a 2 × 45.99 line added 2026-11-12 | **repaired 2026-11-16** to the paper (6 lines, 77.88); the claimed line kept |

## RC-59 · An item number left in the name: the row no longer opens with it (fixed, Priceback #608, 2026-11-20)

**Printed shape.** An ordinary item row — `313740 KS MOUCHOIRS 22.99 F` — read with something glued in front of the
number, so the row no longer opens with it:

| What is glued in front | Seen as | Receipt |
|---|---|---|
| the "Bas du panier" banner's stars (a tighter row reading of the rework) | `********* 313740 KS MOUCHOIRS` | os1f1 c880 |
| banner stars and a pen's dash | `***** - 17253 PARM 30 MOIS` | p2s1a c87 / c88 |
| a pen's arrow (RC-60) | `→→→→ 4546783 MERRELL C`, `-4546783 MERRELL C` | azj5y c856 |
| a tax-flag letter | `E 854342 MDIET COKEM*` | tl5wo (US, refused today) |
| a multi-buy row woven into it | `2 @ 5558566 10.99 ORG JUICE` | raprj |

**What goes wrong.** The engine reads an item row as `^\d{3,8} NAME price`. With a prefix the row is read as a nameless
line: sku null and the number stays in the name. In os1f1 the reading that won was one of the rework's re-clustered
rows (`reworkAgainstSelfChecks`, tolerance 0.5, no deskew): `********* 313740 KS MOUCHOIRS 22.99 F`; the default rows
and the flat text both read it right. On the server, `lib/receiptDatabaseFill` then found the number from the digits in
front of the name (RC-53), but as a **database guess** (`skuFromDatabase`): never priced nor watched until an admin
reviews the receipt, so every such receipt waited for a person. Old builds (≤ 3.6.4) and `main` up to this hotfix.

**Proof.** The two exported captures replayed through `main` reproduce the stored lines exactly (`313740 KS MOUCHOIRS`
sku null; `-4546783 MERRELL C` and `→→→→ 4546783 MERRELL C` sku null, `TUFF LEGGING <`). Removing only the prefix
from the row (stars, arrow, dash) gives the number on that line. Catalogue check on 2026-11-20: no Costco receipt name
(EN or FR) and no printed line starts with 3+ digits, apart from this bug.

**Fix.** `shared/costcoNameRepair.js` (`repairCostcoLineNames`): a line with no item number whose name opens with 3–7
digits that the receipt's own text prints at the head of that row takes them as its number; the prefix is noise.
Guards (unit words, coupons, fees, refunds, two digits, eight digits, a price right after the number, a bare number on
the row above): `Technical/Receipt_Handwriting_And_Item_Numbers.md` §2. Runs in `parseCostcoWarehouseReceipt`'s
names-only post-step (after every reading decision) and on the server for installed builds
(`lib/legacyItemNumbers.repairNamesWithItemNumbers`, before the catalogue check). Corpus: 6 lines moved, name + sku
only, on 4 captures of 225; no price, quantity, count or total anywhere.

| Receipt | Store | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1794579130317_os1f1` | Costco Sherbrooke #1367 | 2026-11-13 | not looked up | `313740 KS MOUCHOIRS` sku null | repaired on the desk 2026-11-13; *covered by #608* (c880 fixture) |
| `r_1794523074348_azj5y` | Costco Boisbriand #546 | 2026-11-12 | not looked up | both MERRELL rows sku null (RC-60's arrows) | reviewed on the desk 2026-11-13 (2 × 27.99 under 4546783); *covered by #608* (c856 fixture) |
| `r_1791814977185_p2s1a` | Costco Boisbriand #546 | 2026-10-10 | not looked up | `- 17253 PARM 30 MOIS` sku null | stored as 17253 (hand repair); *covered by #608* (c87, c88 fixtures) |
| `r_1790986971714_tl5wo` | US receipt | 2026-10-03 | before 3.0 | `E 854342 MDIET COKEM*` on an `ln:` product | refused today as an untracked country; the shape is pinned in the unit tests |
| `r_1794079633850_raprj` | Costco | 2026-11-07 | not looked up | `2 @ 5558566 10.99 ORG JUICE` on an `ln:` product | still stored as read (an `ln:` line); the shape is pinned in the unit tests |

## RC-60 · A shopper's pen marks read into a name (fixed, Priceback #608, 2026-11-20)

**Printed shape (azj5y c856, Boisbriand #546, 2026-10-21, $187.62).** The shopper drew arrows in front of three rows,
ticked two prices with `C` and one with `<`, and drew a long diagonal line across the receipt. Vision read the arrows
as `→→→→` and `-`, the ticks as `C` and `<`, and mostly read through the diagonal line.

**What goes wrong.** Nothing in the Costco noise vocabulary knew a pen: the marks stayed in the names (`TUFF LEGGING
<`) and, in front of an item number, hid the number (RC-59). The catalogue learned the wrong name too: product
4546783's French receipt name is `MERRELL C`.

**Fix.** `stripHandMarks` (same module): arrows anywhere, a lone `<` `>` `«` `»` `|` `¦` word, and dashes / tildes /
`=` / ticks in front of an item number leave the name. Never a letter (the `C` tick cannot be told from a printed
`VITAMIN C`; the item number decides the product, sweep rule 4), never a backslash (`BRIE 2 CR\ME` is a misread `È`),
never a period before digits (`.5L`), never a single `*` (`*ECOFRAIS`). Production scan (SELECT, 2026-11-20): the only
other marked names are `BARRE | DEL` (p90yj, a stroke; now `BARRE DEL`) and `BRIE 2 CR\ME` (kept).

| Receipt | Store | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1794523074348_azj5y` | Costco Boisbriand #546 | 2026-11-12 | not looked up | `→→→→ 4546783 MERRELL C`, `-4546783 MERRELL C`, `TUFF LEGGING <` | reviewed on the desk 2026-11-13; *covered by #608* |
| `r_1794680748129_p90yj` | Costco | 2026-11-14 | not looked up | `BARRE \| DEL` (sku read) | name only; *covered by #608* for new uploads |

**Not removed (on purpose):** the `C` tick (stays as `MERRELL C`); a note written on its own row (no case yet). See
`Technical/Receipt_Handwriting_And_Item_Numbers.md` §5.

## RC-61 · The same lines paired differently: the flat text won the tie by reading the counter (fixed, Priceback #621, 2026-11-21)

**Printed shape (fpxon, Rimouski #1720, 2026-10-29, $151.94).** A curled photo. The rows are clean:
`2049299 JERKY CHIEN 24,99 FP / 1792990 KS PAD - JLA 21,99 FP / 310062 PEPSI 17,29 FP`. Vision's flat text streams
the names one row out of order, then the prices: `2049299 JERKY CHIEN / 310062 PEPSI / 1792990 KS PAD - JLA /
24.99 FP / 21.99 FP / 17.29 FP`.

**What goes wrong.** `chooseBetterParse` (`src/services/costcoReceiptParser.js`) parses both ways. Both readings close
to SUBTOTAL / TAX / TOTAL to the cent (a permutation of amounts sums the same), so the score ties; the next tie-break,
"the reading that read more of the paper's counters", picked the flat text, because only it read
`NOMBRE D'ARTICLES VENDUS = 7`. A count of lines cannot tell two pairings of the same lines apart. The stored lines
said PEPSI 21.99 and KS PAD 17.29; Admin · Potential price drops then offered PEPSI 21.99 → 17.99 (a Drummondville
receipt of 11-17) as a $4 drop. The Gemini re-read (reader `gemini_reread`, auto-approved 4 s after upload) kept the
same pairing.

**Proof.** Replaying both production captures (c1113, c1114) with the code of `main` reproduces the stored lines
exactly; the geometry rows of the same captures read the paper; with only the tie-break changed, both captures read
KS PAD 21.99 and PEPSI 17.29, as printed, and still close to the cent.

**Fix (Maxim: "find the root cause … and fix it", then "approved").** `sameLinesPairedDifferently(geom, flat)`: the
same item numbers, names, amounts and quantities as multisets, paired differently → the rows' reading wins, and the
counters the flat text read (items sold, total discount) come along. Different lines still go by the counters, as
before. Proven on all 182 committed fixtures (every store), parsed before and after: only fpxon c1113 / c1114 moved.
Costco freeze re-pinned with the reason; goldens of the two new captures written; Best Buy untouched. Test:
`__tests__/costcoSameLinesPairing.test.js`.

**Old builds.** The parser runs on the phone: installed builds keep the old tie-break until the next build. The desk
guard below does not catch a pairing; a person still reviews a Potential card before any send.

| Receipt | Store | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1795273694799_fpxon` | Costco Rimouski #1720 | 2026-11-21 | not looked up | PEPSI 21.99 / KS PAD 17.29 (paper: 17.29 / 21.99); fake Potential drop PEPSI 21.99 → 17.99 | datafix proposed, waiting for Maxim's go; parser *fixed by #621* |

## RC-62 · A multi-buy `2 @` under a pen stroke: one unit at twice the price (open, 2026-11-21)

**Printed shape (8csiu, Nepean #540, pay station, 2026-11-04, $71.62).** `1901560 CHALE THROW … 29.94` with
`2 @ 14.97` printed faintly above it; a long pen stroke crosses that row. Vision reads `- 14.97`; the paper's own
counters say 5 items sold.

**What goes wrong.** The stored line is quantity 1 at $29.94 (reviewed by hand on 2026-11-13, so the parser is not the
last word here: today's parser reads this photo much worse — the stroke breaks the rows). On Potential price drops the
Chalet throw at $14.97 (two social posts) became a fake 50% drop on that line.

**Not fixed in the parser (image problem, design rules: special cases are image problems).** Mitigation on the desk:
`lib/potentialDropLists.possibleMissedQuantity` — a line of one unit at exactly k × the card's price (2 ≤ k ≤ 12) gets
the badge **PAID = k × THIS PRICE · CHECK THE QUANTITY** (`possibleQuantity` on each line of `GET
/api/admin/potential-drops`). The items-sold check (5 printed, 4 units read) already marked the receipt.

| Receipt | Store | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1794589210252_8csiu` | Costco Nepean #540 | 2026-11-13 | not looked up | CHALE THROW 1 × 29.94 (paper: 2 @ 14.97); fake Potential drop 29.94 → 14.97 | datafix proposed (quantity 2), waiting for Maxim's go; desk badge in #621 |

---

## RC-63 · Labels cut at the left edge and amounts read as a separate column: payment and summary rows become the items (open, 2026-11-21; case repaired 2026-11-22)

**Printed shape (gwltb, Rimouski #1720, QC, French, 2026-11-21).** Three items, each with a MULTIPLE coupon:
`1640008 PANTALON CAT 24.99 FP` / `0000396753 / MULTIPLE 5,00-FP`, then `1640007 PANTALON CAT` the same, twice.
SOUS-TOTAL 59.97, TAXE 8.98 (TPS 3.00 + TVQ 5.98), `**** TOTAL` 68.95, NOMBRE D'ARTICLES VENDUS = 3, TOTAL RABAIS
15,00. All of these check out against each other: 3 × (24.99 − 5.00) = 59.97, 59.97 + 8.98 = 68.95.

Vision's text (`raw_ocr`) has three shapes, and the parser cannot handle any of them:

1. **Labels cut at the left edge.** `NNAIE` (MONNAIE), `sterCard` (MasterCard) next to `51.34`, `ES` / `RTICLES VENDUS-`
   (NOMBRE D'ARTICLES VENDUS), `i et à bient` (Merci et à bientôt). The noise vocabulary only matches whole words, so
   none of these fragments is removed.
2. **The amounts come out as a separate column.** The item rows have no amount. The six amounts (`24.99 FP`, `5,00-FP` ×3)
   arrive after SOUS-TOTAL, joined to the register stamp (`24.99 FP 17:31:04 1720 8 530 224`).
3. **The totals block comes out as columns too.** Its labels come first (`SOUS-TOTAL`, `TAXE`, `**** TOTAL`) and its values
   after (`59.97`, `8.98`, `68.95`).

**What was stored.** Two lines: `sterCard` $51.34 and `RTICLES VENDUS- Unknown item` $24.99 (no item numbers), with
total $87.76 and tax $11.43. None of these amounts is on the paper as an item, the subtotal, the tax or the total. The
$11.43 is 14.975 % of the lines' $76.33 (Quebec's combined rate), and the total is lines + that tax. That tax was
calculated by someone or something, not read from the paper: where it was calculated is **not traced yet**, and rule 4 of
the design rules forbids it. The warehouse is stored as **#1446 Anjou**. The paper prints #1720 (header `#1720` and the
register stamp `1720 8 531`), and the warehouses table has 1720 = Rimouski. The header's city `Rimouski` is also stuck to
the first item's name in replay B below.

**Proof (replay with today's `parseCostcoReceipt`, text only, 2026-11-21).**

| Input | Items | Tax / total read |
|---|---|---|
| `raw_ocr` as stored | `sterCard` 51.34, `RTICLES VENDUS- Unknown item` 24.99: **exactly the stored lines** | 24.99 / 24.99 |
| A · whole labels restored (only shape 1 neutralised) | none: the payment and summary rows are dropped as noise, as they should be | 24.99 / 24.99 |
| B · A + each amount back on its row (shapes 1 and 2 neutralised) | 1640008 19.99, 1640007 × 2 39.98 = **59.97, the printed SOUS-TOTAL to the cent** | 59.97 / 119.94 |
| C · amounts back on their rows, labels left cut (only shape 2 neutralised) | the three items + `sterCard` 51.34 | 59.97 / 176.28 |

So the items close once shapes 1 and 2 are neutralised, and the figures close once shape 3 is too. Each of the three is
a root cause in its own right. **Limit of the proof:** the phone also had Vision's word coordinates (`annotation.words`),
and those are not stored. The geometry path is not replayed here, so it is not known whether the geometry could have put
the rows back together, or whether the photo itself is in two parts. The photo
(`prod/receipts/001608.…1813/r_1795303592862_gwltb.jpg`) has not been looked at.

**Proposed changes (document only, not built; the Costco parser needs Maxim's go):**

1. *Noise vocabulary (shape 1).* A row whose only text is the end of a known noise label, at least 4 letters long
   (`sterCard`, `RTICLES VENDUS`, `NNAIE`), is noise, in EN and FR. This goes in the noise vocabulary
   (`shared/costcoReceiptNoise.fr.js` and the EN set), not in extraction. Risk: a real item name that ends like a
   label. Check it against the whole corpus.
2. *Block boundaries (shape 2).* After SOUS-TOTAL, a run of `amount FP` / `x,xx-FP` amounts with no labels, whose count
   matches the item rows and coupon rows above it (3 + 3 here), is the price column of those rows. Pair them in order,
   and only when the pairing adds up to the printed SOUS-TOTAL to the cent. Use the geometry first, and fall back to the
   text only under that proof.
3. *Totals section (shape 3).* A labels-then-values totals block may be zipped in printed order **only** when the result
   proves itself (SUBTOTAL + TAX = TOTAL, and TPS + TVQ = TOTAL TAXES). Without that proof the figures stay unread
   (rule 2 of One reading of the paper: never re-zip a label run). This is Maxim's decision.
4. *Warehouse.* Find out why `#1720`, printed in the header and the stamp, was saved as #1446. It may be the shopper's
   home warehouse winning over the printed one.
5. *Tax.* Trace what produced the $11.43 (the 3.6.4 phone, the scan review or the server) and make sure a tax is never
   derived from the lines.

| Receipt | Store | Scanned | Build | What | Status |
|---|---|---|---|---|---|
| `r_1795303592862_gwltb` | Costco Rimouski #1720 (stored #1446 Anjou) | 2026-11-21 | iOS 3.6.4 (build 63) | 2 junk lines (`sterCard` 51.34, `RTICLES VENDUS` 24.99), total 87.76 / tax 11.43 (paper: 3 × PANTALON CAT 24.99 − 5.00, subtotal 59.97, tax 8.98, total 68.95) | **Repaired 2026-11-22** (Maxim: "fix the receipt with the paper lines yourself"): spec `--write` on the deployed `b4131c1f`, 3 lines / 68.95 / tax 8.98, warehouse → #1720 (receipt + its 3 price points). See the runbook log |

---

## RC-64 · A number the paper printed right, "corrected" to a sibling size by the catalogue check (fixed, 2026-11-23)

**Printed shape (dcm7j, Lévis #1186, 2026-11-14).** `1640007 PANTALON CAT 24,99 FP`, printed clean and read right.
Costco lists the sizes of one item on consecutive numbers: CAT Men's Bonded Lined Canvas Pant 1640005 (30) …
1640011 (42). costco.ca's product page names only one of them (1640005). Same-Day names every size, and the savings
harvest wrote each as an official product with its own price (since 2026-11-09).

**What goes wrong.** On save, the catalogue check (`lib/receiptCatalogMatch.correctLines` →
`productCatalogRepo.receiptLookup`) calls a number real only when a **catalogue** lists it (`catalog_items`, 35 days).
1640007 is listed by none, so it is treated as a misread. 1640005 is one edit away, its name fits "PANTALON CAT" and
its price agrees, so the line is moved to size 30 (`sku_read` = 1640007). The weekly fold pass
(`suspectProducts`) already trusted Same-Day and savings, so the two halves disagreed on what a real number is.

Introduced by #495 (`308c693d`, 2026-10-27, migration 0037), server side: every scan saved since then.

**Proof.** Prod read, 2026-11-23: 1640007 has 9 `savings_harvest` points and an official saving, no catalogue item.
With the new rule it is known (kept as printed); the real misreads of the same period (`381385`, `8339100`, `500665`:
no product, or none with an official listing) are still corrected.

**The fix.** One definition, `productCatalogRepo.officiallyListedSql`: a number Costco publishes = a fresh catalogue
listing **or** an official saving (trust ≤ `OFFICIAL_MAX_TRUST`) **or** a tier-1 price point (`priceEvidenceSql`:
Same-Day in-store, flyer, verified tag, admin entry). The receipt check (`receiptLookup.known`) and the weekly fold
(`suspectProducts`) both read it. Test: `catalogHarvestDb.test.js` "a number Costco publishes officially is real even
when no catalogue lists it (a size variant)".

**Prod blast radius (read 2026-11-23).** 4 live lines were moved off a number Costco publishes. None has been told a
drop or claimed.

| Receipt | Store | Scanned | What | Status |
|---|---|---|---|---|
| `r_1794688560207_dcm7j` | Costco Lévis #1186 | 2026-11-14 | PANTALON CAT printed 1640007 (size 34) → moved to 1640005 (size 30) | repaired 2026-11-23 (desk line-editor engine, back to 1640007) |
| `r_1793732083123_iiead` | Costco | 2026-11-03 | BC CREW printed 2039721 → moved to 2039720 (Small) | repaired 2026-11-23 (back to 2039721; OCR `2039721 BC CREW`) |
| `r_1793911452810_3xtvv` | Costco | 2026-11-05 | PROSCIUTTO printed 3491555 (Sliced 18-Month Prosciutto) → moved to 349155 (Fratelli Beretta) | repaired 2026-11-23 (PDF: `3491555 PROSCIUTTO`, coupon `397253/3491555`) |
| `r_1794632314163_5put6` | Costco | 2026-11-14 | PROSCIUTTO printed 3491555 → moved to 349155 | repaired 2026-11-23 (PDF: `3491555 PROSCIUTTO`, coupon `397253/3491555`) |

A related case, not this root cause: `r_1795449940077_3n19q` (St-Jérôme #529, in review) has a third CAT pants line
whose number sits on a fold (`PANTOLON CAT`, no number read). The photo shows the top half of `…0008`: 1640008
(size 36), the same shopper's size on 2026-11-11. Repaired 2026-11-23 (Maxim's go).

## RC-65 · A weighted pack bought several times: `N @ price/kg` above the line, read as one pack (fixed, 2026-11-25)

**Printed shape (pip81, Vaudreuil #1213, PDF, 2026-10-28).** A product sold by weight, bought as several packs, prints
its pack count and its **price per kg** above the line, not a unit price:

```
3 @ 15,69                     ← 3 packs, $15.69/kg
55503 POITRINE DÉS 99,19 N    ← the 3 packs' total (≈ 6.32 kg)
397558 POITRINE DÉS 15,00-
```

3 × 15.69 = 47.07, not 99.19. The paper counts 3 items for this line (`NOMBRE TOTAL D'ARTICLES VENDUS = 24`; every
other line adds to 21).

**What goes wrong.** The Costco parser believes an `N @ unit` row only when N × unit is **exactly** the line's amount:
`restoreMultiBuyOrder` (`QTY_ROW`) and the final audit `auditCostcoItemsAgainstText` (`AUDIT_QTY_LINE`,
`src/services/costcoReceiptParser.js`). A per-kg price never passes it, so the line is stored as **quantity 1** at
$99.19. The figures still close to the cent (the amount is right); only the units are wrong. The items-sold check
(`shared/receiptChecks` `items_sold`) then fails 24 vs 22, which held the receipt from the App-approved list.

The exact-product guard is load-bearing: two prod PDFs (`r_1794006913406_c6xeg`, `r_1792365550305_i5erv`) have an
`N @` row that does not belong to the line below it (the PDF's text order), and quantity 1 was right there (their
printed counts match). So "always believe `N @`" would break them.

**It is not the TPD lines (Maxim's theory, checked 2026-11-25).** The PDF prints all 10 of its TPD lines with their own
item number (`392136 SUNRISE POUL 3,00-`, …). Counting them gives 32 (22 + 10), not 24. Across prod: 35 receipts with TPD lines
and a printed count, 33 match the products alone, **none** match products + TPD. Fees (eco fee, deposit) are not
counted either: 15 of 19 receipts with fee lines match the products alone (the other 4 are misread counts, not fees).

**Proof.** Replay with the stored lines: units 22, printed 24. Change only POITRINE DÉS's quantity to 3: units 24,
items_sold passes, every other check unchanged (totals untouched: the line amount is the same).

**Proposed parser change (not built; Maxim builds it later, roadmap RP-1).** When an `N @ unit` row sits directly above
a priced item line and N × unit is not the amount, take N packs **only when the printed items-sold count proves it**:
the printed count minus the lines' units is exactly N − 1. Line total unchanged; unit price = amount / N.
Mark the line sold by the pack (`priceDropRepo.soldByThePackIn`, rule 8: its drop is the official saving, never a
per-pack shelf price). Costco parser: Maxim's go and the Costco hash freeze in the same PR, proven on the whole corpus.

**Prod blast radius (read 2026-11-25).** One receipt of this shape in prod (regex over every live `raw_ocr`: an
`N @ x` row above an item whose amount is not N × x, three hits, two of them the text-order cases above).

| Receipt | Store | Scanned | What | Status |
|---|---|---|---|---|
| `r_1795557087728_pip81` | Costco Vaudreuil #1213 (PDF) | 2026-11-24 | POITRINE DÉS `3 @ 15,69` / 99,19 stored as 1 pack; printed 24, lines 22 | *covered by the 2026-11-25 fix* (the next build reads 3 packs, 24 of 24); stored row left as read, App-approved under the PDF rule |
| `r_1791590373883_i7aiw` | Costco Lévis #1186 (PDF) | 2026-10-08 | BOEUF RAGOUT `2 @ 24,99` / 81,36 read as 1 pack; printed 70, lines 69 (the long-pinned "documented unit gap" of the corpus) | *covered by the 2026-11-25 fix*: 70 of 70, the corpus's last items-sold gap on a right parse |

**Built 2026-11-25 (Maxim: "go for it … make sure there is 0 regression risk").** `src/services/costcoWeightedPacks.js`,
run by `receiptParser.parseReceiptText` after the Costco parser (none of the frozen files). The rule above, plus a
physical guard: each pack weighs 0.2–10 kg at the printed price per kg (pip81 2.1 kg, i7aiw 1.6 kg); a row above another
line (1.99 at 15.69/kg = 0.04 kg) is never its count. Quantities only: no amount, TPD, total or tax moves. **Proof:** the
phone parse of 809 captures (every committed fixture + the production export), before and after: exactly pip81 and
i7aiw moved (quantity 1 → 3 and 1 → 2), nothing else. The ungated rule would also have "fixed" c6xeg and infju, whose
`N @` row belongs to another line; the printed count refuses both. Tests: `__tests__/costcoWeightedPacks.test.js`, the
prod-capture ground truth (pip81 c1225 committed, i7aiw's `parserUnits` gap removed).

**Maxim's second theory (2026-11-25: "the count of SKU lines in the PDF, not the OCR raw text").** On pip81's PDF: 16
product lines with an item number, 18 with the two fee lines, 28 with the 10 TPD lines; the paper prints 24. Only the
units (each line's quantity) give 24, on every receipt checked (293 of 314 stored receipts; the 21 others are reading
errors). The app already counts units; what was wrong was a quantity.

## RC-66 · A screenshot of the Costco app's receipt: no store detected, the generic reader drops every TPD (fixed, 2026-11-25)

**Printed shape.** The Costco app shows a warehouse receipt under *Account › Orders and Purchases*. A shopper
screenshots it: the screen's title (`Orders and Purchases` / `Commandes et achats`), the warehouse bar (`at Vaudreuil |
Delivering to …`), the receipt body, and the app's tab bar (`Explore · Shop · Account · Warehouse · Cart`). No `COSTCO`,
usually no header, no items-sold count; a TPD prints as `392204 / 2785602 100.00-` (no `TPD` word). A receipt longer than
the screen comes as two screenshots.

**What goes wrong.** `detectStore` finds no store (no `COSTCO`), the RC-63 claim needs a register stamp, so
`parseReceiptText` hands the text to `parseGenericReceipt`: every TPD dropped (the lines stored at their shelf price, a
false drop candidate each), the first row lost, a total that is not the paper's (zgcwd 552.10 for 460.69). The purchase
type stays `unknown`, so the server's Gemini re-read (`aiReadRefusal`: Costco in-warehouse only) never runs either.

**Proof.** The same captures with Costco forced through the Costco parser: zgcwd, wdg2o, o6k25, r5mp3 close to the cent
(TPDs applied, first row kept); the two-part receipts close when joined (ift49 + lu84o = 443.97, n42sv + blv3e = 177.48).

**Fix (2026-11-25, Maxim: "cant it be based on the template … to detect if it is a costco receipt screenshot from the
app?").** `shared/costcoAppScreenshot.js`, one definition: the app's screen (title or warehouse bar) AND its tab bar
(3+ labels, the Warehouse tab among them, EN or FR) AND 2+ item rows. The template is read as text: the app renders it,
so Vision reads it whole (colours would not survive dark mode or a crop). Used by:
- the phone: `receiptParsers.claimDetectedStore` claims Costco for it when no store was detected; `receiptParser` files
  it a warehouse purchase (`screenshotPurchaseType`);
- the server (installed builds): `POST /api/receipts` stores a Costco screenshot sent as `unknown` as `warehouse`, which
  opens it to the server's proven Gemini re-read;
- the two-part merge, `backend/lib/screenshotReceiptMerge.js` (RC-66b below).

Measured on 809 captures before and after: 775 identical; the 34 that moved are all app screenshots, all read better.
On the 796 production captures the detector names 31, all app screenshots: no false positive. **Open:** the French
screenshot (`2r69p`, Candiac, TPD rows repeat the name: `396742 SALADEANETH2 2,00-`) still reads 1 line of 13 through the
Costco parser (no worse than the generic reader); the Costco parser does not know that layout. A row whose price prints
above its name (`29.99` / `2334476 TH 2PC PJ`) is named `Item #2334476`.

**RC-66b · One receipt, two screenshots.** `planMerge`: two live screenshots of one shopper, scanned within an hour,
neither corrected nor reviewed nor with history; exactly one prints the totals (the bottom part), and its own lines do
not close; the top's last k lines are the bottom's first k (same number, same shelf amount; k ≥ 0, longest first); the
merged lines add up to the printed SUBTOTAL to the cent and SUBTOTAL + TAX = TOTAL. The bottom part keeps the receipt
(merged lines through `badScanRepair` mode `screenshot`, both parts' text, `warehouse`); the top part is deleted
`merged` (migration 0065) with its price points and its staged-only drops, in one transaction. Runs after every upload
(Admin switch `RECEIPT_SCREENSHOT_MERGE`, on). A drop the sweep only staged (pending, unreviewed, told nobody) is not
history for this mode: it goes with its line and the sweep stages it once on the corrected line. Datafix CLI:
`backend/scripts/fixScreenshotReceipts.js` (same proof, same apply path). **Since 2026-12-22 (Priceback #981)** the top
part is folded by the rule every merge shares (`lib/receiptPartsFold`, `Technical/Receipt_Merges.md` §4):
- its lines are deleted for good (before, only soft-deleted);
- its photos and watch entries move to the bottom part;
- its device's misread crowd copies and its junk products go.

| Receipt | Store | Scanned | What | Status |
|---|---|---|---|---|
| `r_1795577427681_zgcwd` | Costco (shopper's home Anjou #1446), iOS 3.6.4 | 2026-11-25 | 13 generic lines, 552.10; paper 409.73 + 50.96 = 460.69, 2 TPDs, KS WATR500 + fees lost | Repaired 2026-11-25 (`fixScreenshotReceipts`, 16 lines, 460.69) |
| `r_1795582017661_wdg2o` | Gloucester #1362, iOS 3.6.4 | 2026-11-25 | 5 lines, 2 TPDs lost, TH 2PC PJ lost | Repaired 2026-11-25 (6 lines, 105.68 + 6.69) |
| `r_1795577563763_ift49` + `r_1795577546522_lu84o` | Anjou #1446, iOS 3.6.4 | 2026-11-25 | one receipt in two screenshots (17 s apart); 7 TPDs lost; lu84o tax stored 49.70 (paper 52.27); SOFT CR CHSE and BATISTE staged as drops on both parts | Merged 2026-11-25 into lu84o (21 lines, 443.97 + 52.27 = 496.24); ift49 deleted `merged`; the 5 staged drops cleared |
| `r_1794611155067_n42sv` + `r_1794611285838_blv3e` | Pointe-Claire #528 | 2026-11-13 | one receipt in two screenshots; reviewed by hand as two receipts (SPINACH counted twice, MARBLE CHEDD missing) | Merged 2026-11-25 into blv3e (13 lines, 177.48 + 3.59 = 181.07, 14 articles as printed); n42sv deleted `merged` |
| `r_1792260873573_yvflx`, `r_1792667298198_o6k25`, `r_1794610958240_r5mp3`, `r_1793546065284_2r69p` | various | 2026-10 / 11 | app screenshots read by the generic reader | reviewed by hand earlier (o6k25, r5mp3 match the Costco parse); 2r69p deleted by the shopper; yvflx is a bottom part with no top |

## RC-67 · An unpriced item row stripped as a street address (fixed, 2026-11-25)

**Printed shape.** An item whose price Vision put on its own line, and whose name ends like a street: `3406306 GRAINS DE
CH`, `2184440 FRITES DRIVE`, `2074458 PANETTONE CH`, `1950599 ASSIETTES LN`, `TSHIRT RD`, `ADVIL 280 CT`.

**What goes wrong.** After the parse, `parseReceiptText` removes the warehouse header from the stored text with
`stripWarehouseInfo` (`shared/ocrCleanup.js`). Its street-address rule
`/^\s*\d{1,6}(?=.*[a-z])…\b(?:st|…|ch|chemin|…|dr|drive|…)\b\.?\s*$/i` was meant to skip ALL-CAPS rows (the lowercase
lookahead), but the `/i` flag makes `[a-z]` match capitals: the guard never worked. The item is parsed (its line keeps
its number), but `receipts.raw_ocr` loses the row, so the desk's `skus_on_paper` check cannot find the number. 9 rows
in 592 receipts. Making the guard real would keep 100 real ALL-CAPS store addresses in the items text.

**Fix.** `receiptParser.readItemRowMatcher`: a row that starts with an item number the parser read AND shares a word
with that item's name is never stripped. The address rule itself is unchanged (an address that starts with a read number
but names something else still leaves). Proven on 809 captures: only item rows came back to the stored text (11
captures), nothing else moved. Test: `__tests__/receiptItemRowsKept.test.js` (lz1hk c1212).

## RC-68 · A levy code read inside a product name: REDFINE SET filed as a fee (fixed, 2026-11-25)

**What goes wrong.** `isIgnoredItemName` (`receiptParsingShared.js`) matched the levy codes `crf` / `edf` / `ehf` as
substrings, so `2006543 REDFINE SET` ×3 was a fee: never watched, never counted (fvrlm, Candiac: 12 of 15 articles). Gemini
was told the same in 2026-11-18 (normalizeProposal already decides by `feeLines`). In production no fee line ever printed
the codes inside another word. **Fix:** whole words only, and two words join the list: `PROPANE LITR` (the register does
not count propane sold by the litre; ey9rp) and `*E OFRAIS` (the eco fee with its C read as a space; unlinked c603).
Proven on 809 captures: only those fee flags moved. Costco hash re-pinned.

## RC-69 · "Fix automatically" replaced an item number with nothing (fixed, 2026-11-25)

**What goes wrong.** The desk's proof (`receiptAutoFix.checkProposal` `skus_on_paper`, blocks Apply) looks for each
number in the stored text. When the text lost the row (RC-67), kept another scan's text (`q0t7w`: lines of scan 1,
text of scan 2 which misread the number) or printed it with a dot (`2051.308`, read whole by the parser), the parser's
own reading **failed** while an AI answer that left the number blank **passed** (nothing to check), so the merge
preferred dropping the number. **Fix (server, every build):** a number the scan's stored lines carry counts as read
(`storedSkusRead`, desk confidence and Fix automatically, not after a shopper's correction, never a number the database
filled); a number printed with a dot or comma before 3 digits is read whole (a price's 2 decimals never join); and an
answer line with no number takes the stored line's number when exactly one stored line has its amount and quantity
(`keepStoredItemNumbers`). An invented number is still refused. Tests: `backend/tests/receiptAutoFixSkuRead.test.js`.

## RC-70 · A `/MULTIPLE` coupon row with trailing noise is dropped (fixed, Priceback #799, 2026-11-29)

**Printed shape.** Vaudreuil #1213 (the RC-1 warehouse), Quebec, 10-digit coupon number, then OCR/pen noise after the
word, with the amount streamed two rows lower:

```
2120014 BFG 14" w
0000402611 /MULTIPLE AADE
...
15.99 F
4.00-F
```

**Code.** `handleCostcoTpdLine`'s MULTIPLE rule (`src/services/costcoReceiptParser.js:1164`,
`/^\s*(?:\d{6,})?\s*\/\s*MULTIPLES?\s*(?:\$?(\d{1,5}\.\d{2})\s*-?\s*[A-Z*]{0,2})?\s*$/i`) allows at most two trailing
letters (a tax flag). `AADE` is four, so the row is not a coupon and its `4.00-` is lost: BFG 14" stays at 15.99.

**Proof.** The regex alone: `"0000402611 /MULTIPLE AADE"` → no match; `"0000402611 /MULTIPLE"` → match. The paper's
TOTAL RABAIS is $30.40; the stored coupons sum to $26.40; the missing $4.00 is this one. With it applied, the GST lines
sum to $437.11 and 5% = $21.86, the printed T.P.S. to the cent.

**Proposed fix (not applied, needs Maxim's go-ahead, Costco parser):** move this shape into the noise vocabulary
(strip trailing non-amount letters after `MULTIPLE` before the rule, the RC-59 pen-is-noise principle) rather than
widening the flag class. Prove on the corpus.

**Fix (Priceback #799, 2026-11-29).** `dropNoiseAfterMultipleCoupon` (`src/services/costcoReceiptParser.js`), at the head of the warehouse preprocess: 1–6 letters right after the `MULTIPLE` keyword go when the row then ends or goes on to a signed amount. The geometry row was `9999999999 / MULTIPLE AADE 4,00 - FP` (noise between the keyword and the amount), so both shapes are covered; a flag after an amount (`/ MULTIPLE 5.50 A`) stays. The flag class was not widened.

| Receipt | Warehouse | Purchase | Effect | Status |
|---|---|---|---|---|
| `r_1795902684598_oqqbn` | Vaudreuil #1213 | 2026-11-22 | BFG 14" 15.99 instead of 11.99 (+$4.00) | Repaired 2026-11-28 by SQL (`2026-11-28-oqqbn.sql`); covered by #799 |

## RC-71 · An item row whose price is glued to a leading tax flag (`P11.99`) is dropped (fixed, Priceback #799, 2026-11-29)

**Printed shape.** `1954199 KIBON 1.5KG P11.99`: Quebec's `P` (T.V.Q. only) read in front of the price, no space.

**Effect.** The row has no price token the reader accepts, so the line is dropped: −$11.99 and one unit (stored 55 of
the paper's `Nombre d'art. 56`). The price is confirmed by Kibon 1954199 at 11.99 on another Quebec receipt
(2026-11-19).

**Proof still owed:** replay through the shopper's build's parser (reader 2) to show this is the parser, not the
reader's merge. **Proposed fix:** the denoise step splits a lone leading flag letter off a price (`[FPN]?(\d+\.\d{2})`
at the end of an item row), in the Costco parser only.

**Fix (Priceback #799, 2026-11-29).** `splitPriceGluedToName` (same file, same place): on a row that opens with an item number and has no slash, a two-decimal amount touching a letter at the end is split off (`P11.99` → `P 11.99`, `PAN11.99`, `nee15.99`). The three captures read the flag differently (`PA`, `P`, `PAN`), so the split is on any letter, not a flag list. Proof: 778 captures (committed corpus + 591 local prod captures) parsed before and after; only the three oqqbn captures moved; closing receipts 356 → 356. The reader-2 replay is no longer owed: the shopper's capture (c1315) reproduces the drop in the parser alone.

| Receipt | Warehouse | Purchase | Effect | Status |
|---|---|---|---|---|
| `r_1795902684598_oqqbn` | Vaudreuil #1213 | 2026-11-22 | KIBON 11.99 missing (−$11.99, −1 unit) | Repaired 2026-11-28 by SQL (`2026-11-28-oqqbn.sql`); covered by #799 |

**Reconciliation of `r_1795902684598_oqqbn` (2026-11-28).** Paper: SOUS-TOTAL 989.67, TAXE 64.32, TOTAL 1053.99, RABAIS
30.40, 56 items. Stored lines 971.68 (−17.99). Closed to the cent from the photo (R2, 2026-11-28): RC-71 −11.99, RC-70 +4.00, and **BISC SABLÉS 1855174 printed 15,99, stored 5.99 (−$10.00)**: the shopper's red-pen note ("печенья") runs into the leading "1" of the price, so the digit was lost. That is the RC-59 family (a pen is noise) on the price column, not the name: case added below. 971.68 + 11.99 − 4.00 + 10.00 = 989.67, the printed SOUS-TOTAL. Repaired 2026-11-28 by SQL (`backend/data/bad-scan-repairs/2026-11-28-oqqbn.sql`), closes to 1053.99, 56 units; the BFG queue row (the coupon already received, read as a drop) rejected. Was: add KIBON 1954199 11.99; BFG 14" 2120014 to 11.99 (was 15.99, coupon 4.00); BISC SABLÉS to 15.99.

**RC-59 case (pen over a price digit):** `r_1795902684598_oqqbn`, Vaudreuil #1213, 2026-11-22, BISC SABLÉS 15.99 read 5.99. Proposed: a price whose leading digit touches handwriting is checked against the item's known price at that warehouse (the missed-quantity check's lookup) before balancing gives up. Open. #799 covers the capture where the digit survived glued to the pen (c1314 `nee15.99`); in c1315 / c1316 the `1` is not in the OCR text at all, so only the known-price check can recover it. **Built, shipped OFF (Priceback #801, 2026-11-29):** `backend/lib/receiptPriceDigitRepair.js` corrects a line whose pre-coupon cents are the item's known price at that warehouse with 1–2 leading digits lost, only when the lines then close to the printed SUBTOTAL to the cent (badScanRepair mode `price`). Switch `RECEIPT_PRICE_DIGIT_REPAIR` on Admin · Receipt reading; Maxim turns it on after the measure.

---

## Earlier root causes (before this register)

Recorded in their own docs; listed here so the register is complete. Add new cases of these under a new `RC-n`
section when they recur.

| Root cause | Cases | Fixed in | Doc |
|---|---|---|---|
| Tilted/curled photo: every price a row off its item; 5 coupons lost | `r_1791561933778_ec7p8` (Kanata #541) | #413 (Bugs #314) | `Bad_Scan_Receipt_Repair_Runbook.md` log |
| Quebec totals block ended by a tender line (`Comptant`) and the stamp; eco fee read `NECOFRATS` / `0,96 FF` | `r_1791573195154_8y5tt` (Boisbriand #546) | #416 (Bugs #315) | `Technical/Costco/French_Quebec_Receipts.md` |
| `/api/ocr` read 2 of 3 PDF pages | `r_1791590373883_i7aiw` (Lévis #1186) | #416 (backend) | same |
| Fee lines lost by the 3.0.5 binary | `r_1791587435861_g01kg` (Drummondville #1127) | parser on `main` | same |
| Older parser (< 3.0.5): quantity misread, coupons and fees lost, fee read as item, back-computed tax | 9 receipts of Bugs #311 (`94g20`, `5mwuj`, `nhngb`, `f3ivl`, `qvs25`, `5clwk`, `n12jm`, `amlyo`, `i0bha`) | 3.0.5 parser (except the RC-1 coupons of `qvs25`, `5clwk`) | `Bad_Scan_Receipt_Repair_Runbook.md` log |
| Not a Costco receipt saved as "Costco online" | 7 receipts of `000195.…0626` | #420 (Bugs #316) | same |

## RC-72 · No warehouse number on the paper: a new shopper's receipt is filed under the province's first warehouse, #1446 Anjou (fixed, Priceback #844, 2026-12-03)

**Printed shape.** A Costco app screenshot (RC-66) prints no warehouse number. One has the warehouse's street
address in its header (`1160 RUE DE LA CONCORDE / LEVIS, QC`), and another has none. The app's own bar reads
`à Levis`.

**What goes wrong.** `src/services/receiptWarehouseDefault.resolveReceiptWarehouse` (introduced in 65b6d76a, #405,
first shipped in v3.0.6) takes the first answer in this order: selected → detected (a known *number* only:
parser, header, footer stamp) → "Your Costco warehouse" → nearest (only with location already granted) →
**province: `searchWarehouses("", province)[0]`**. That is the first Québec row of the alphabetical list, #1446
Anjou. A shopper who signs up and scans within minutes has no preferred warehouse and has granted no location, so
every receipt without a number goes to Anjou, and the review screen shows it preselected. Two things the app
already had were not used:
- the account's **postal code / city** (here G6K 0A5, Lévis): the nearest warehouse by postal code is #1186 Lévis;
- the **printed address/city** in the header, which matches exactly one known warehouse.

RC-63 met the same fallback (gwltb, filed under Anjou before the footer stamp was read).

**Proof.** Account created 2026-12-04 00:21 UTC, first scan at 00:25. No preferred warehouse and no location
granted, so the province step was the first to answer. Both receipts were stored with warehouse 84 (#1446).

**Fix (Priceback #844, ships in the next app build).** Both changes below, plus Maxim's rule that a warehouse the
paper does not print is confirmed by the shopper before tracking, like an assumed date (`isWarehouseUnconfirmed`,
the Confirm bar on the review screen). The two changes, both in the warehouse default, never in the parser:
1. Match the header's printed address/city to a known warehouse when no number was read. One definition beside
   `detectedKnownWarehouse`.
2. Before the province step, use the nearest warehouse to the account's postal code (no permission needed). Only
   when nothing else answers, take the province's first warehouse.

**Cases.**

| Date | Receipt | Filed | Should be | Fixed by |
| --- | --- | --- | --- | --- |
| 2026-12-03 | `r_1796344074096_qa59r` (header prints the Lévis address) | Anjou #1446 | Lévis #1186 | desk Edit details, 2026-12-03; covered by #844 |
| 2026-12-03 | `r_1796343935867_u7z8k` (no header; app bar `à Levis`, shopper in Lévis) | Anjou #1446 | Lévis #1186 | desk Edit details, 2026-12-03; covered by #844 |


## RC-73 · Pay-station receipts: the banner glued to the first item, a void of several units, damaged amounts and totals (fixed, Priceback PR "RC-73", 2026-12-06)

**Printed shape.** A Quebec pay station (`POSTE DE PAIEMENT`, `LIBRE-SERVICE`) prints its banners right above the
first item: `POSTE DE PAIEMENT`, the member line, then `***DEBUT PRÉ-LECTURE ARTICLES***`. The items follow as a
pre-scanned block, often column-split (names first, amounts after `***FIN PRÉ-LECTURE***`). A void prints its
quantity row first: `ANNUL / 4 @ 74.99 / 328888 WAYSPA / 299.96-`. On these photos the TOTAL row prints damaged:
`73795`, `73,795`, `91,95%` (the point read as a digit, the `$` as `%`). The payment prints `MONTANT: 73.95 $`.

**What goes wrong** (Maxim, 2026-12-06: *"receipt with the header <Poste de paiement> had problems too in the
first product"*; *"fix the parser and then rerun the receipt until it is accepted"*). Seven shapes, all on the
same family of receipts:

1. **The banner in the first item's name.** The geometry rows glue the banner's words to the first item:
   `434267 POSTE DE PAIEMENT KS GREC YOG`, `ARTICLES CAMEMBERT EX`, `PRE - BLEUETS`, `DEBUT WAYSPA`; and a void's
   marker after a name, `POINSETTIA ANNUL`. The flat text prints each row clean.
2. **A void of N units** (`cancelAnnulledLines`) wanted the item right under `ANNUL`; the `N @ unit` row in between
   left the block as printed, so the voided scans were billed (3fb45: 3 × 74.99 kept).
3. **The first scan's price read `74 99`** (point as a space): the scan lost its price.
4. **A coupon's cents read `3,0U-`** (a 0 as U): never taken off.
5. **A named coupon under a wrapped name** (`POMMES / 214203 AMBRO 9,99 N / 000100 POMMES / 392183 AMBRO 3,00-`):
   `rewriteNamedCouponLines` wanted the coupon directly under the item.
6. **Woven coupon rows on a tilted photo.** The self-weld split (RC-51) read only `7.99`, never a French `7,99`; a
   reference cut by one digit (`/ 35823`) was not the item's number; and a neighbour's coupon woven into a name
   (`0000403615 132584 PITA / 358234 BLANC 5,99 2,00-`) had no reader at all.
7. **The TOTAL row damaged past reading** (`73795`, `91,95%`): unread, so the quality check called a right parse
   `totals_unread` ("Would refuse"), and the reading confidence left `total_on_paper` unverified.

**Proof.** Each capture replayed with the shipped parser reproduces the stored lines exactly (3fb45 c1556: 6 lines,
261.09; 2zjae c1470: 37 lines, 629.28 for a printed 626.28). With the fix, both photos of 3fb45 close to the cent
(105.06 + 5.99 = 111.05), 2zjae closes (626.28 + 25.91 = 652.19), the eleven banner names lose the banner, and the
three damaged TOTAL rows read 73.95 / 91.95 from the amount paid (only when SUBTOTAL + TAX equals it to the cent).
The 203 committed captures, all stores, parsed before and after: only the 14 new RC-73 captures moved.

**Fix.** Every rule needs the paper's proof; without it the line stays as printed.
- `shared/costcoNameRepair.stripRegisterBanner`: a banner word leaves a name only when the receipt prints a banner
  row AND the item's own row prints its number followed by the name without it (so `FIN DU MONDE` stays).
- `costcoReceiptParser.cancelAnnulledLines`: `ANNUL / N @ unit / <sku> NAME / N × unit-` removes the N most recent
  scans of that item at that price (one-row scans, a column-split run, or a run whose amounts a tilt welded onto
  the wrong rows) only when N × unit is exactly the voided amount and all N are found.
- `restoreSpaceReadDecimal`: `74 99` is 74.99 only when the same item number prints that amount elsewhere.
- `restoreLetterCentsDiscount`: an O or U in the cents of a row-ending discount is a 0.
- `rewriteNamedCouponLines`: the coupon's own wrapped half (the same letters the item wrapped above it) may sit
  between; decimal commas read; the coupon is written with a point.
- `splitSelfWeldedCouponRows` reads decimal commas and a reference cut by one digit;
  `splitInterleavedNeighbourCoupon` splits a neighbour's coupon out of a name when the reference is an item row.
- `shared/costcoReceiptSections.readTotalsSection`: RC-57's payment exception also reads a TOTAL row whose point
  was read as a digit, or whose punctuation is damaged, and the payment's `MONTANT: 73.95 $` is an amount paid.
- `shared/costcoReceiptNoise.fr`: the count trailer `NOMBRE TOTAL ARTICU PRE-LECTURE=3` (a cut word).
Pinned by `__tests__/rc73PayStationReceipts.test.js` and the 14 captures in `receiptProdCaptures.test.js`
(their names pinned too). `costcoReceiptParser.js` re-pinned in `costcoPathImmutability.test.js`.

**Cases.**

| Date | Receipt | Shape | Stored | Paper | Fixed by |
| --- | --- | --- | --- | --- | --- |
| 2026-12-01 | `r_1796593314713_3fb45` (Pointe Claire #528, c1556 / c1557) | 1, 2, 3, 6 | 6 lines, 261.09 (3 voided WAYSPA billed; a HUMMUS, a PITA and a coupon lost) | 9 lines, 105.06 + 5.99 = 111.05 | the fixed parser's reading applied 2026-12-06 (runbook); covered by this PR |
| 2026-11-05 | `r_1796463417370_2zjae` (Sainte-Foy #516, PDF c1470) | 4, 5 | 629.28 (POMMES AMBRO 9.99, its 3.00 coupon lost) | 626.28 + 25.91 = 652.19 | the fixed parser's reading applied 2026-12-06 (runbook); covered by this PR |
| 2026-11-09 | `r_1796497622578_2qaoq` (Gatineau #542, c1500 / c1504 / c1505) | 1, 7 | `POSTE DE PAIEMENT KS GREC YOG` | `KS GREC YOG`, TOTAL 73.95 | names only, covered by this PR |
| 2026-11-27 | `r_1795832017144_a2tqp` (St Hubert #1359, c1296) | 1 | `POSTE DE PAIEMENT ADIDAS ENFAN` | `ADIDAS ENFAN` | covered by this PR |
| 2026-11-28 | `r_1795901207014_86bki` (Sherbrooke #1367, c1312) | 1 | `ARTICLES CAMEMBERT EX` | `CAMEMBERT EX` | covered by this PR |
| 2026-11-12 | `r_1794500885859_sm19u` (Pointe Claire #528, c825) | 1 | `PRE - BLEUETS` | `BLEUETS` | covered by this PR |
| 2026-12-04 | `r_1796497591528_lwt27` (Gatineau #542, c1499 / c1503) | 1 | `POSTE DE PAIEMENT SPEED CHAMPS` | `SPEED CHAMPS` | covered by this PR |
| 2026-11-19 | `r_1796497708540_2z3ur` (Gatineau #542, c1502 / c1506 / c1507) | 1, 7 | `POSTE DE PAIEMENT PJS LNH`, TOTAL `91,95%` / `91995` | `PJS LNH`, 91.95 | covered by this PR |

**Stored names (datafix, 2026-12-06, names only).** Production held the banner in seven receipt lines and one
catalogue register name, cleaned by id with the old value as a guard: receipt_items 3725 `POSTE DE PAIEMENT K.S.
ESSUIE`, 6118 `PRÉ - KS PLZA MOZ`, 7196 `POSTE DE PAIEMENT FFLAKES JUMB`, 7693 `PRE - BLEUETS`, 11771 `POSTE DE
PAIEMENT ADIDAS ENFAN`, 11828 `ARTICLES CAMEMBERT EX`, 12866 `POSTE DE PAIEMENT KS GREC YOG`; products 116786
(2017382) `receipt_name_fr` `POSTE DE PAIEMENT ADIDAS ENFAN` → `ADIDAS ENFAN`. No figure moved. Left for a person:
item 12383 of `r_1796396812732_2sfe5`, `Articles vend 647465 AVOCATS` with no item number (a footer counter glued in
front of the number: a separate shape, not this one).


## RC-74 · A running items-sold count printed mid-receipt ended the item list (fixed, Priceback #897, 2026-12-09)

**Printed shape.** Business Centre registers print a bottom-of-basket block in the middle of the receipt, with a
running count, and then keep printing items:

```
1691714 EAU ESKA               5,49
        CONSIGNE QC            3,50
********* Bas du panier ***********
***** Compte bas du panier 0 *****
NOMBRE D'ARTICLES VENDUS= 3
 2 @ 118,90
8882024 TIMBRES2024          237,80 FP
1377112 NAT PLUS 2%            6,39
...
        SOUS-TOTAL           372,79
```

English: `TOTAL NUMBER OF ITEMS SOLD = 6` among the items (Gloucester BCTR #802).

**What goes wrong** (Maxim, 2026-12-09: *"a very good receipt quality was scanned and wasnt parsed properly (2 or 3
items only) … yesterday few similar cases"*). The cleanup already removed the basket banner and its count, but not
the items-sold row printed with them. Two readers took that row as the receipt's own counter:

1. `costcoItemBlockEnd` (`src/services/costcoReceiptParser.js`) fenced the item block at the **first** row matching
   `FOOTER_CHECK_ROW_RE`, so everything below the basket block was cut. Introduced with the footer fence (#512).
2. `readItemsSold` (`shared/costcoReceiptSections.js`) read the first `ARTICLES VENDUS` row anywhere as the
   receipt's items-sold count (3), which the parse's self-check and unit cap used.

The auto-fix and the desk then started from a 6–7 line reading. On j2roc the second `NAT PLUS 2%` came back from the
auto-fix with no printed name (the shopper's pen stroke crosses it), shown as UNKNOWN.

**Proof.** The production captures replayed with `main` reproduce the cut: j2roc c1650 6 lines (sum 38.77, the lines
above the basket block), c1651 7 lines; de7go c1602 6 lines. With the fix: j2roc both captures 14/15 lines,
**372.79 = SOUS-TOTAL to the cent**; de7go 17 lines; hktsi c1311 closes (129.97 + 9.30 = 139.27). Every committed
capture parses byte-identically (no golden snapshot line moved).

**Fix (Priceback #897).** One rule in the sections module: `segmentCostcoLines(...).countFloor` = the first SUBTOTAL or
grand-total row. A count row above it is a basket count: not the fence (`costcoItemBlockEnd`), not the items-sold count
(`readItemsSold`), and removed from the item block by the Costco denoise step `dropBasketCountRows`. A frame with no
totals row keeps the old behaviour. `TOTAL TAX` / `INSTANT SAVINGS` rows still fence as before.

**Ships with:** the next app build (the item parser runs on the phone). The server's printed-figure checks use the new
`readItemsSold` once #897 is deployed.

**Prod blast radius** (stored `raw_ocr` with an items-sold row before the subtotal, 2026-12-09): 4 receipts.

| Receipt | Warehouse | Date | Lines kept | Status |
|---|---|---|---|---|
| `r_1796818020659_j2roc` | St Hubert BCTR #801 | 2026-12-08 | 6–7 of 14 | Fixed by hand on the desk 2026-12-09; covered by #897 |
| `r_1796680389363_de7go` | Gloucester BCTR #802 | 2026-12-07 | 6 of 22 | Fixed by hand on the desk; covered by #897 (17 lines; a crumpled price column is a separate residual) |
| `r_1795899487871_hktsi` | (id 3) | 2026-11-28 | 2 of 3 on the re-read | Covered by #897 |
| `r_1796169115378_w0ng5` | (id 98) | 2026-12-01 | 14 of 14 | Not affected: parses the same on `main` and with #897, closes (165.10 + 4.94 = 170.04) |
## RC-75 · A French pre-scan slip read as English: comma amounts dropped, no tax estimated (fixed, Priceback PR "RC-75", 2026-12-09)

**Printed shape.** The self-checkout pre-scan slip prints the items and their tax codes and nothing else: no
subtotal, tax, total, date or footer.

```
EF Membre 112003026958
***DEBUT PRé-LECTURE ARTICLES*********
1802194 SONOMA CRISP        17,99 FP
0000404979 / 1802194          6,00-FP
518247 MELANGE PRIN          3,99
...
***FIN PRé-LECTURE ARTICLES***********
NOMBRE TOTAL ARTICLES PRé-LECTURE=20
```

**What goes wrong** (Maxim, 2026-12-09: *"almost every savings has been skipped, the quality of the image is very
good … even the taxes should have been estimated"*). Two separate gaps:

1. **Language.** `localizeReceiptOcr` (`shared/receiptLocale.js`) needs two French markers. It was given the text
   after the compliance cleanup, which had dropped the `Membre` line, and the slip's own words matched no marker
   (`NOMBRE TOTAL D'ART…` is not `NOMBRE TOTAL ARTICLES PRÉ-LECTURE`). It was read as English, the notation pass never
   ran, and every amount Vision kept with its comma was invisible. On o7p9i that was `6,00-FP`, both `3,00-FP`,
   `2,00-`, `8,79` and `3,99`: 4 of 5 coupons ($14 of $16), MELANGE PRIN, and two units. Vision returned the other
   amounts with a point, so the slip still looked mostly read.
2. **Tax.** `detectTaxCodeFormat` (`src/services/costcoTaxReader.js`) knew the Québec key only from the printed tax
   block (`T.P.S.`, `T.V.Q.`, `FP=LES DEUX`). A slip prints none, so no format, so `fillMissingTax` never ran even
   though four lines print `FP`.

**Proof.** The phone's parser on capture c1673 reproduces the stored scan exactly: 17 lines, $196.59 (the quality
check's `linesSum`). Neutralising only the input (comma decimals turned into points, parser unchanged) gives both captures
20 units, 18 lines and all 5 coupons: $208.36. With the fix and no input change, both captures give $208.36 + tax
$6.73 (TPS 2.25 + TVQ 4.48 on the FP base 44.92) = $215.09. The paper's lines are $208.40: a pen stroke crosses CEMOI's
last digit, which both captures read as 12.95 instead of 12.99. That is a photo problem, not the parser.

**Fix.**
- `PR[ÉE]-LECTURE` joins `FR_MARKERS` (English prints `PRE-SCANNED`).
- `localizeReceiptOcr({ …, paperText })`: the language is also detected on the OCR as received, before any cleanup.
  `parseCostcoReceipt` passes `received.text`. Either text with two markers makes it French.
- `detectTaxCodeFormat(text, province)`: a paper with **no** tax or subtotal row is read in the key of its printed
  warehouse's province, and only when a price carries that key's code (`FP` in Québec, `H` in an HST province). A paper
  that prints a tax block keeps its old verdict (an earlier version also read Ontario receipts with a tax block and moved
  their item classes, so it was narrowed).
- `fillMissingTax`: when the tax came from the codes alone, no total is printed and the parse's total is only the lines'
  sum, the total becomes lines + tax. A printed total is never moved.
- Corpus: the Gloucester #1362 English slip (`PXL_20260604_173020729`) now gets its HST estimate (105.45 × 13 % =
  13.71, total 232.44). No other capture moved. The corpus marks a slip `paperTotals: false`, so the printed-total
  score and the quality-check corpus checks skip it, and a test checks that a slip claims no printed total and carries
  the codes' tax in its total.

**Ships with:** the next app build (the parser runs on the phone). `backend/shared/receiptLocale.js` is the
generated copy: on the server only `receiptLabelLanguage` reads the markers, so a French slip's names are now filed as
French.

**Open (Maxim).** The quality check still says *refuse · totals_unread* for a slip (it prints no totals by
design). The gate is off; whether a slip should be accepted when its lines add up is Maxim's call.

**Prod blast radius** (stored `raw_ocr` with `PRÉ-LECTURE` and no subtotal/total row, 2026-12-09): 2 receipts.

| Receipt | Warehouse | Date | What was lost | Status |
|---|---|---|---|---|
| `r_1796858933627_o7p9i` | Québec #503 | 2026-12-09 | 4 of 5 coupons, MELANGE PRIN, 2 units, the tax | Fixed by hand on the desk 2026-12-09 (CHAUSSETTE saved as 18.98; the paper is 2 × 12.99 − 6.00 = 19.98; tax saved 0.00, the codes give 6.73); covered by RC-75 |
| `r_1792239035073_tm3wi` | (id 99) | 2026-09-27 | nothing: its OCR has no comma amounts | Not affected |

## RC-76 · The Costco app's online-order screen read by the invoice pass: a wrapped name cut, a second order lost, type "unknown" (fixed, Priceback PR "costco-app-online-orders", 2026-12-11)

**Printed shape.** A screenshot of *Orders and Purchases* → an online (costco.ca) order in the Costco app. One block per
order, no `<item number> <NAME>` row, no tax, no order date:

```
Estimated Delivery Wednesday, December 16
Ground: Free
Shipping Terms
Mytagalongs Set of 8 Packing Cubes, Hunter
Green
Item 1962917
$39.99
Quantity 1
Buy Again
Total
$39.99
```

**What goes wrong.** With Costco picked, `parseCostcoReceipt` step 3 sent it to `parseCostcoOnlineReceipt` (the generic
engine's NAME → `Item #` → PRICE three-line rule), which reads only the line right above `Item`: the wrapped name became
its last line, `Green`. On a screen with two orders the second item was lost and the total was the last `Total` read
($39.99 for a $29.97 + $39.99 screen). The result's type stayed `unknown`. With no store picked, nothing claimed Costco
(no `COSTCO`, and `isCostcoAppScreenshot` needs `<number> <NAME>` item rows).

**Proof.** The phone's parser on `main` (`a1b02412`) over the stored OCR gives the stored lines: kkcry 1962917 "Green"
39.99; w6yso 1994670 Puma 29.97 only (the stored total $29.97 is the review screen's; the parse said $39.99).

**Fix.** `isCostcoAppOnlineOrder` (`shared/costcoAppScreenshot.js`: the app's title / warehouse bar / tab bar + the
shipping block + `Item <n>` + `Quantity n`) is the one definition for the phone (registry claim, the Costco parser's
step 3) and the server (`screenshotPurchaseType` → `online` for installed builds that send `unknown`). Its own reader,
`src/services/costcoAppOnlineOrder.js`: every complete item (a name of up to 3 lines read upwards to a boundary, the item
number, the price, the quantity); an order cut off by the screenshot gives no line; total = the read orders' `Total`s
(never below the lines, G4); tax and date unread. Golden, the ground-rules corpus and every committed capture unchanged;
the Costco parser hash re-pinned for the 3-line dispatch.

**Prod blast radius.** The two receipts below (one account, scanned 2026-12-11 03:06 UTC).

| Receipt | Case | Repair |
|---|---|---|
| `r_1796958365377_w6yso` | Two orders on one screen (Puma kids set $29.97, packing cubes $39.99); the cubes are the whole of kkcry | Kept the Puma line only (Maxim: "take the one that is not in the 2nd receipt only"); type → online, warehouse cleared |
| `r_1796958424765_kkcry` | Name saved "Green" | Line and product 359040 renamed "Mytagalongs Set of 8 Packing Cubes, Hunter Green"; type → online, warehouse cleared |

**Open.** The parser reads every order on a screen, so a shopper who screenshots overlapping orders files the same line
on two receipts. Whether to drop a line another receipt of the same account already holds is a business rule, not decided.

## RC-77 · A TPD coupon whose slash Vision read as "X" was not applied (fixed, Priceback #908, 2026-12-11)

**Printed shape.** A Costco instant-savings row prints `<coupon number> / <item number>` under its item. Vision read the
slash as a capital X:

```
2065716 HOLIDAY CAT        16.99 F
0000406624 X 2065716        4.00-F
```

**What goes wrong.** The Costco coupon reader knows the ref only with a `/` (or `TPD/`), so `0000406624 X 2065716` is not
a coupon reference: the `4.00-F` row is never tied to HOLIDAY CAT, and the line keeps $16.99. The receipt's lines then add
up to exactly $4 more than its printed SOUS-TOTAL.

**Proof.** The quality check stored the phone's reading: 27 lines, $736.35 against the printed $732.35 (`gapPct` 0.49 %,
under the 25 % tolerance, so the scan was accepted). On the stored flat OCR, the parser on `main` (`359614ef`) leaves
HOLIDAY CAT at 16.99; changing only that row's `X` to `/` (parser unchanged) applies the coupon: 12.99 / 16.99, $4.00
less. The flat text alone does not replay the phone's full reading (the phone also had the word geometry; the Vision
response is in R2, capture #1729, and was not pulled: no Railway CLI on this machine). The photo itself is sharp (tilt
2.7°, 0.3 % faint): this is a misread glyph, not a bad photo.

**Prod blast radius.** 2 receipts carry `<coupon> X <item>` in `raw_ocr`; only one lost its coupon.

| Receipt | Case | Repair |
|---|---|---|
| `r_1797003981982_mchpq` | scanned 2026-12-11 (warehouse id 103), HOLIDAY CAT 2065716 kept 16.99, its $4.00 coupon lost | Fixed by Maxim on the admin desk (12.99 / 16.99); lines now 732.35 + 83.08 = 815.43 |
| `r_1794845098901_x221t` | `0000399278 X 14015` (SAUMON FUME) | None needed: stored 18.99 / 23.99, lines close to the total |

**Fix (Maxim: "ok do it", Priceback #908).** `resolveSlashlessCouponRefs` (the RC-2 rule) reads an X / x / `×`
standing alone between a coupon number and an item number as the slash, under its same guards (coupon-shaped number,
item number printed on an item row of this receipt, a minus on the amount). Golden, ground-rules corpus and every
committed capture unchanged; `__tests__/costcoCouponXSlash.test.js`. The proposal as first written: in the Costco
coupon-reference reader, read an
`X` (and `x`, `×`) standing alone between a `0000nnnnnn` coupon number and an item number as the slash, only when the item
number matches an item row above it. Prove on the corpus that no other line moves.

## RC-78 · Lévis #1186: a pen dash before two amounts and a multi-buy "@" read as "2" scrambled a readable receipt; the installed builds kept the old parser (fixed, Priceback PR "receipt-reading-confidence", 2026-12-13)

**Receipt.** `r_1797180415700_f8fle`, Lévis #1186, bought 2026-11-29 09:41, scanned 2026-12-13 in four captures
(c1854–c1857; c1855 is an abandoned first scan). The photo is blurry but readable. Printed: SOUS-TOTAL 447.53, TAXE 47.82,
TOTAL 495.35. Stored: 21 lines, total 528.86, quantities missing (Maxim: *"missing items, bigger total, missing
quantities"*).

**Printed shapes.**

```
1335978 MOLSON ULTRA  - 35.49 FP      ← the shopper's pen: a dash before the amount
* ECOFRAIS            _ 0.72 FP      ← and an underscore
4 @ 9.99                              ← read "4 2 9.99" (c1856) and "4 29.99" (c1857)
1072225 PAINS QUINOA    39.96
```

**What goes wrong.**
1. A Costco register prints a negative with a TRAILING minus only (`15.64-`). The geometry reader took the leading pen
   dash for part of the row and lost the second MOLSON ULTRA and the second `*ECOFRAIS` (−$36.21). The geometry reading
   no longer closed, so the scrambled flat reading won.
2. `splitMultiBuyMarker` knew the multi-buy marker as `@` or `8`, never a `2`. PAINS QUINOA lost its item number and its
   quantity 4.
3. **Installed builds keep their parser.** The parser runs on the phone and there is no OTA on the current EAS plan, so a
   parser fix reached only the next build's scans. This receipt, and every waiting one, would have stayed wrong.

**Proof.** The production captures (prod-captures `r_1797180415700_f8fle__c1854…c1857`) replay the stored reading. With
the two fixes, c1854, c1856 and c1857 parse to 22 lines, 447.53 + 47.82 = 495.35 to the cent: both MOLSON ULTRA (one at
19.85 after its 15.64 coupon), both deposit fees, PAINS QUINOA 4 × 9.99. c1855, the abandoned first scan, is unchanged
(15 lines, 356.21).

**Fix (Maxim: "optimize the reader … we need a better and stable parser").**
- `dropPenDashBeforeAmount` (Costco preprocess): a `-` `_` `~` `–` `—` standing right before an amount that carries no
  trailing minus is ink. A dash inside a word (`SOUS-TOTAL`), a trailing minus and a dash before anything that is not an
  amount stay as printed.
- `splitMultiBuyMarker`: the `@` read as a `2`, standing alone or glued to the unit, under the same guard
  N × unit = the row's amount (4 × 9.99 = 39.96, never 4 × 29.99).
- Golden: 4 of 230 fixtures moved, each the receipt being fixed (8egnk c1750, f8fle c1854/c1856/c1857); 226 identical.
  Ground-rules corpus and every committed capture: unchanged. `__tests__/costcoParserPenAndCouponShape.test.js`.
- **The server reads waiting receipts again with the newest parser** (`backend/lib/receiptServerParse.js`, Admin ·
  `RECEIPT_SERVER_REPARSE`, on). `scripts/buildServerParser.js` bundles the app's own `parseReceiptText` into
  `backend/lib/appReceiptParser.bundle.js` (`__tests__/serverParserBundle.test.js` proves the bundle is current and
  parses the fixtures exactly as the app does). After an upload, and in the hourly approval sweep for receipts waiting
  with a failed check (once per parser build, `auto_review.reparsedWith`), the server parses the scan's kept Vision
  response again. It applies the reading only when the stored reading does not prove and the new one does (lines + tax =
  total, figure rules, the printed SUBTOTAL or TOTAL). It goes through `badScanRepair` mode `reparse`: no admin marks; a
  drop the sweep only staged (pending, or superseded by the sweep itself) goes with its line; a drop a person reviewed,
  told or claimed refuses the receipt whole. The reader becomes `parser`. Never on a PDF, a refund, a receipt a person
  reviewed or one its shopper corrected.

**A fix on the desk did not raise the confidence** (Maxim: *"the auto-fix or the manual fix just did find it and added
it, it should update the confidence"*). A line typed on the desk is not in the stored OCR text, so `skus_on_paper` /
`prices_on_paper` and the drop's line checks kept failing it. Fix: `receipt_items.desk_confirmed_at` (migration 0090),
stamped on every live line when an admin saves a BALANCED reading (lines + tax = total; Maxim chose "only balanced
saves"). A "Save anyway", a re-read and a quantity or price repair confirm nothing. `receiptAutoFix.linesOnPaper` counts a
confirmed line as printed.

**Two more copies folded into one rule.**
- `services/savings/dropVerifier` judged the drop's line with its own copy of the paper rule, by the paid price only: a
  coupon's line read "price not printed" on a proven receipt. It now calls `linesOnPaper`, the rule behind the badge.
- `grouping_kept` judged the STORED reading against itself: a receipt that prints one item on two lines at one price
  (31juf SIFTO, f72bi BAGUETTINES) failed its own badge. The stored reading is the grouping; a proposal that splits a
  grouped line is still refused.

**After the fix (read-only simulation on production, 2026-12-13).** The server re-parse takes c1857: 22 lines,
495.35, 18 of 19 checks. The one left is `items_sold`: the photo stops at the payment block and no count is printed on
it. The learned tier approves it (the desk's history accepts an unread count).

| Receipt | Case | Repair |
|---|---|---|
| `r_1797180415700_f8fle` | Lévis #1186, pen dashes + `4 @ 9.99` read `4 2 9.99`; stored 21 lines / 528.86 for 495.35 | Maxim's desk "Save anyway" for PAINS QUINOA 1 → 4 only (kept in review on purpose); then the deployed app's server re-parse (see the runbook log) |

**Open (not repaired here).** Other production receipts the corpus search found with a pen dash before an amount:
`xg7nw`, `ye9ir`, `8csiu`. Also `9fytt` (half its items missing, another cause) and `v7a1w` (a three-part Costco app
screenshot, reviewed).

## RC-79 · Costco's coupon numbers moved from 39xxxx to 40xxxx: the coupon rules dropped them, and screenshots lost their savings (fixed, Priceback PR "receipt-reading-confidence", 2026-12-13)

**Printed shape.** Since about 2026-11-14 Costco's instant-savings coupons carry 6-digit numbers `40xxxx` where they used
to be `39xxxx`. The paper prints them zero-padded (`0000401386 / 1335978 15.64-`), the Costco app bare
(`401377 MULTIPLE 5.00-`, `400762/2092969`). In December the 40xxxx numbers are most of the coupons on production
receipts.

**What goes wrong.** Every coupon rule was written for the old numbering (`3\d{5}` or `39\d{4}`): the padded coupon
number welded before an item row (`dropCouponNumberBeforeSku`), the slashless reference (RC-2), the slashless MULTIPLE
row, the interleaved neighbour's coupon, and the coupon-reference rows of `shared/ocrCleanup`. A 40xxxx coupon was not a
coupon: the saving was lost and the line kept its regular price. On a Costco app screenshot (no geometry to fall back
on) the shopper's savings were lost until a fix.

**Case.** `r_1797029727766_8egnk` (Costco app screenshot): `401377 MULTIPLE 5.00-` dropped, LIL CRITTERS kept 17.99
instead of 12.99, lines 226.07 for a printed SUBTOTAL 221.07. After the fix: 221.07, LIL CRITTERS 12.99 (orig 17.99).

**Fix.** One coupon-number shape, `shared/ocrCleanup` `COUPON_NUMBER_SOURCE` = `(?:3\d|4[0-4])\d{4}` (and
`PADDED_COUPON_NUMBER_SOURCE`), used by every coupon rule. Two places keep `39\d{4}` on purpose: `nextIsReference` and
the self-weld strip, where a 40–44xxxx number is just as likely an item number. Golden: see RC-78 (the same 4 fixtures).

**Screenshots and PDFs: approved at high confidence when they prove** (Maxim: *"these type of screenshots and PDF always
approved with accuracy to be high confidence app approved"*). In 30 days 21 Costco app screenshots were scanned and none
was app-approved: a screenshot has no date stamp and no items-sold count. `receiptAutoApproval.isApprovableScreenshot`
(full tier) approves a Costco app screenshot when its lines add up to the printed SUBTOTAL (reconciles, ground_rules and
subtotal_on_paper pass), its TOTAL and TAX are the screen's or are not on it, no blocking check failed, it is not a copy,
and every database fill is sure. A PDF already had its rule (`isApprovablePdf`). Case: `r_1797193430802_2xpnc` (lines
43.95 = SUBTOTAL, + 2.08 = TOTAL 46.03), held only for its date stamp; approved by the new rule.

**The learned tier, wider but logical** (Maxim: *"all of them but it should be logic"*), `receiptApprovalLearning`:
- `date_on_paper:unverified` is accepted by rule, without history: the shopper confirms the date in the app.
- A total printed elsewhere on the paper (`total_on_paper` unverified, printed more times than the lines carry it:
  `shared/receiptChecks` `printedTimes` / `lineTimes`) anchors the lines; the unread total and tax are then accepted with
  it.
- A database fill holds the receipt only when it is not sure (`databaseFillsVerdict`): an item number guessed from the
  name is sure only when that product's catalogue name is the printed name.
- Still required: lines + tax = total, the figure rules, and a printed anchor.

**Judgements are versioned.** `auto_review.rules` (`RULES_VERSION`, 2026-12-13). The sweep judges once more every receipt
held under older rules, so receipts already waiting (2xpnc) are approved without anyone touching them. 8 receipts were
waiting on 2026-12-13.

| Receipt | Case | Repair |
|---|---|---|
| `r_1797029727766_8egnk` | Costco app screenshot, `401377 MULTIPLE 5.00-` lost; lines 226.07 for SUBTOTAL 221.07 | Reviewed by a person before the fix, still stored at 226.07 (LIL CRITTERS 17.99). The server re-parse never touches a reviewed receipt: open, Maxim's call |
| `r_1797193430802_2xpnc` | Costco app screenshot, proven, held for its date stamp only | None needed: the screenshot rule approves it |

## RC-80 · The Costco app's page behind a screenshot's receipt was read into its rows: two lines lost, the flat reading won, and both named coupons were lost (fixed, Priceback PR "receipt-reading-confidence", 2026-12-13)

**Printed shape.** The Costco app shows a receipt as a white panel over its *Commandes et achats* / *Orders and
Purchases* page. At the screen's edges, beside the panel, that page's own text shows through: `Vo` and `tra` (of *Vos
transactions*) on the left at x ≈ 50–100, `e 7` on the right at x ≈ 1100–1150, while the receipt's numbers start at
x ≈ 285 and its amounts end at x ≈ 1048 (1200 px screenshot).

**What goes wrong.** The geometry rows took those fragments as part of the receipt: `647229 MOELLEUX BLA 8,49 N e 7` was
no item row any more, and `Vo 46,99` / `6126124 HUGG 2T3T FI` / `tra 2` no longer met as one row. The geometry reading
lost those two lines (12 lines, both named coupons applied: MAYO MAG 7.99, BATISTE 14.99). The flat reading had all 14
lines but no named coupon (it sees `402104 MAYO MAG` and `2,50-` on separate lines). Neither read a printed total (the
screen stops at TOTAL PARTIEL), so `chooseBetterParse` fell through to its last tie-break, the line count, and kept the
flat reading: 166.78 for a printed TOTAL PARTIEL 160,28. The second capture also lost CAROTTES (159.79, confidence 0.3).
A screenshot that loses its savings is exactly what Maxim asked to fix (*"the screenshot is almost always losing all the
savings TPD until a fix automaticaly action is done, i want this fixed"*).

**Proof.** Instrumented the chooser on c1850: geometry 12 lines (MOELLEUX and HUGG missing), flat 14, both scored 0
against an unread total, flat chosen on its count. With only the backdrop words removed from the input (parser
untouched), the geometry reading has all 14 lines and is chosen: 160.28 to the cent on both captures.

**Fix.** `costcoReceiptParser.dropAppBackdropWords(annotation, rawText)`, applied once at the top of the Costco warehouse
parse, so every reading (rows, the rework passes, the printed total for the checks) uses the same words. Only on a Costco
app screenshot (`shared/costcoAppScreenshot.isCostcoAppScreenshot`: the app's screen, its tab bar and item rows), and
only beside the receipt's rows (from its first amount to its last, ± one glyph height): a word is the page, not the
receipt, when it lies wholly right of every amount by more than a glyph height, or carries no digit and lies wholly left
of every number by more than a glyph height. A multi-buy count (`2 @ 5,79`), a tax flag, the status bar and the tab bar
are kept; a word without a box is kept; nothing dropped returns the annotation untouched. Costco-only (the shared
geometry is not changed). Corpus: 3 of the 25 app screenshots carry such a word (the two Candiac captures and
`Screenshot_20260525-004615`, whose `F` / `pp` are dropped and whose reading is byte-identical); golden: all 212 entries
on `main` identical. Tests: `__tests__/costcoParserPenAndCouponShape.test.js` (RC-80 block), mutation-checked.

| Receipt | Case | Repair |
|---|---|---|
| `r_1797177931831_v7a1w` (Candiac #556, French app screenshots, 6 captures) | c1850 166.78 and c1851 159.79 for TOTAL PARTIEL 160,28; MAYO MAG 2,50- and BATISTE 4,00- lost | Reviewed by a person at 160.28 before the fix (stored right). Covered by this fix: both captures now read 160.28 with both coupons |

**Open cases found on the same captures (documented, not fixed: each needs its own change and Maxim's go):**
- `r_1797136355552_79hko` (Ajax #159, the app's large text): every figure is right (98.79 / 6.34 / 105.13), but each name
  wraps over two rows around its item number. `SALMON 33.03` / `27852 FILET N` reads SALMON *without its item number
  27852*, and `PODS` (TIDE's second half) joins the next line as `PODS BROCCOLI`. The geometry rows carry no row heights
  once joined, so deciding which item a bare name half belongs to (the nearer number row) needs word geometry in the
  Costco parser. A line without an item number keeps the screenshot from the full approval tier (`skus_present`).
- `r_1797029727766_8egnk`: `8004041 KS B100 29.99 B` is named `Item #8004041`. The shared engine's `isSuspiciousName`
  wants one word of three letters or more; `KS B100`, `KS B12`, `KS C500` have none. Item number and amount are right.
  The function is shared by every store (and frozen for Costco), so a Costco rescue belongs in the Costco name post-step,
  not in the shared check.
- `r_1797180415700_f8fle` c1855: the same photo as c1854 at 2000 px reads 356.21 (15 lines) where the 1200 px copy reads
  447.53 to the cent. Not yet traced. Production is right: the server re-parse takes the newest capture that proves
  (c1857).

## RC-81 · Two trips the same day were called copies: the copy rule measured a 1-item receipt against itself, and the desk doubted a printed date (fixed, Priceback #919, 2026-12-13)

**Printed shape.** Two real register receipts of one shopper, warehouse 75, 2026-12-13: a 24-item trip (register 16:23,
`Items Sold: 24`, SUBTOTAL 413.16, TAX 7.34, TOTAL 420.50) and, three minutes later, a 1-item trip (register 16:26,
`Items Sold: 1`, PUMPKIN SEED 16.99 with a 4.00- coupon, TOTAL 12.99). The same PUMPKIN SEED at 12.99 is on both. Both
parsed right: 18 of 19 checks each, every figure on the paper.

**What goes wrong.** Not the parser: the copy rule. `backend/lib/duplicateReceipt.comparePapers` (2026-11-11) measures
the lines two receipts share, in order, on the SHORTER receipt, because the shorter one may be a crop of the longer
(the 2026-11-11 screenshot: 9 of 12 lines, no totals). For 1 or 2 lines it asks only that every line be shared and the
date be the same. The 1-item receipt shares its 1 line with the 24-item one on the same day, so each named the other
as a possible copy, `not_a_copy` failed both readings and the app approved neither. Nothing asked whether the shorter
receipt could be a crop at all: this one prints its own count, subtotal and total. The desk then showed the "Purchase
date check" (`receiptDateFit`, computed for every receipt with a possible copy and every Costco app screenshot), which
questions a date the register printed, or one the shopper confirmed in the app before tracking.

**Proof.** Both receipts' stored text, totals and lines (fixture
`backend/tests/fixtures/receipt-copies/two-trips-warehouse-75.json`) run through `shared/receiptChecks`: `items_sold`,
`reconciles` and `total_on_paper` pass on both. `comparePapers` gives `{ sharedLines: 1, ofLines: 1 }` on the shorter
yardstick and `null` measured on the longer one (1 of 20 lines). On prod, the query below found this pair only.

**Fix.** `duplicateReceipt.readsWhole`: a reading is whole when its paper proves it holds every line, with the one set
of checks (`shared/receiptChecks`): the printed items-sold count equals its units (`items_sold`) or its lines make the
printed SUBTOTAL (`subtotal_on_paper`; a Costco app screenshot prints no count); neither of those two fails; the ground
rules pass; and the amounts are the printed SUBTOTAL's, or lines + tax close on the printed TOTAL. `comparePapers`:
when BOTH readings are whole and the shorter has 1 or 2 lines (the rule with no order evidence, the date alone), the
share is measured on the LONGER receipt. 3 lines or more shared in order stay a copy whatever the footer says: the order
is the evidence, and the text comes from the phone, so a crop sent with a made-up count and total cannot clear itself
(raised by the commit's security review). `copiesForReceipts` reads the papers (text, totals, every live line) only for
the pairs its first pass found; a failed read keeps every pair.

Every 1-item case (Maxim: *"but if the receipt has only 1 item? you have to evaluate not rules without potential
bugs"*), each pinned in `backend/tests/receiptCopies.test.js`:

| Case | Verdict |
|---|---|
| Two trips, both whole, one item in common (this case) | Two papers |
| One 1-item paper uploaded twice | A copy |
| A 1-line crop of a longer receipt (no totals, no count: never whole) | A copy, as before |
| One read right, a second read of the SAME paper with a garbage line or two (not whole) | A copy. The first draft asked only the shorter receipt to be whole and missed this one (the drop charged twice); both must be |
| A 1-item Costco app screenshot whose line makes the printed SUBTOTAL | Whole (no count needed) |
| A stored TOTAL misread, but the count and the printed SUBTOTAL prove the line | Whole: the lines are proven |
| A quantity or price misread (the count or the SUBTOTAL fails) | Not whole |
| Two whole 1-item trips: the same item, the same price, the same day | A copy. Nothing on the lines tells them apart; a person sees the two register times and keeps both |
| The same item on another day | Never a copy on 1 line, whole or not |

Seven mutations of the rule (one whole enough, the relaxation on 3+ lines, count only, no contradiction guard, no ground
rules, amounts unproven, lookup failure uncaught) each turn a test red.

`receiptDateFit.dateInDoubt`: the date check is computed only when a copy of the paper carries ANOTHER date and this
receipt's own date is not the one its paper prints (`date_on_paper` passes): the case it was built for (one screenshot
uploaded twice with two dates, 2026-12-03). A screenshot alone, or copies on the same day, no longer show it.
`receiptAutoApproval.RULES_VERSION` 2026-12-13b judges waiting receipts again, so the two receipts are re-judged after
the deploy.

**Find the pattern.**
```sql
WITH lc AS (SELECT r.id, r.user_sub, r.warehouse_id, r.purchase_date,
                   (SELECT count(*) FROM priceback.receipt_items i
                     WHERE i.receipt_id = r.id AND i.deleted_at IS NULL AND i.ignored = false) AS n
              FROM priceback.receipts r WHERE r.deleted_at IS NULL)
SELECT a.id AS short_id, a.n, b.id AS long_id, b.n FROM lc a JOIN lc b
    ON a.user_sub = b.user_sub AND a.id <> b.id AND a.purchase_date = b.purchase_date
   AND a.warehouse_id IS NOT DISTINCT FROM b.warehouse_id AND a.n BETWEEN 1 AND 2 AND b.n > a.n
 WHERE NOT EXISTS (SELECT 1 FROM priceback.receipt_items x WHERE x.receipt_id = a.id AND x.deleted_at IS NULL
                     AND x.ignored = false AND NOT EXISTS (SELECT 1 FROM priceback.receipt_items y
                       WHERE y.receipt_id = b.id AND y.deleted_at IS NULL AND y.ignored = false
                         AND y.product_id = x.product_id AND round(y.line_total * 100) = round(x.line_total * 100)));
```

| Receipt | Case | Repair |
|---|---|---|
| `r_1797209170285_killv` (1 item, $12.99) / `r_1797207671866_e9hgy` (24 items, $420.50), warehouse 75, 2026-12-13 | Each badged a possible copy of the other; `not_a_copy` failed both; the desk doubted the printed date | None by hand. Covered by #919: no longer copies; the sweep re-judges both under 2026-12-13b |

## RC-82 · Sherbrooke #1367: the TOTAL's amount was dropped with the Executive reward's tender row, every reading was judged against $158, and the worst one won (fixed, Priceback #924, 2026-12-14)

**Printed shape.** Costco Sherbrooke #1367, 2026-12-10, one long French paper photographed whole (1200 × 5853, iOS
app 4.2.0 build 78): 44 lines, `SOUS-TOTAL 614.92`, `TAXE 47.69`, `**** TOTAL 662.61`, paid `Remise Exécutif 158,07`
(the Executive reward) and 504,54 by Mastercard. The `**** TOTAL` label is printed small in its black box; its amount
sits half a row lower, nearer `Remise Exécutif` (yMid 4959.5 against the label's 4929 and the reward's 4972). The same
paper also carries a fold mark through the price column (`1167759 PLATEAU CREV 23,99 FI`), a pen stroke on a fee amount
(`* ECOFRAIS L0,72 FP`), and a shopper's thumb over the left edge near the bottom: `49 SPANAKOPITA` (965949),
`911 / 965949` (coupon 0000401911), `241` and `36241 BUFFALO CORD` (2036241), `006 BIO FT BANAN` (1716006),
`345530 BIO GRAINES` (1345530), `53 PANTALON C&O` and `57 VOL-AU-VENT`.

**What goes wrong.**
1. `shared/ocrCleanup` clusters the words into rows. The 662.61 joins the `Remise Exécutif` row, a tender, and is dropped
   with it. The rows keep a label-only `**** TOTAL`.
2. `extractPrintedTotal`'s next-line borrow (RC-57 family) takes the next bare amount under that label: 158.07, the reward.
3. `chooseBetterParse` and the second pass (`reworkAgainstSelfChecks`) score every candidate reading as
   `|lines + tax − 158.07|`. The reading that LOST the most lines scores best: 34 lines, 483.48, stored and sent to review
   (reconciles: fail, subtotal_on_paper: fail).
4. Separately, the damage above cost four more amounts in the readings that kept their lines: PLATEAU CREV's 23,99 (no
   tax-flag rule knew `FI`), the second ECOFRAIS (`L0,72` matched no fee row), one SPANAKOPITA and its 4,00 coupon (the
   cut `911` blocked the self-weld split), and the coupons all landed on the one row that carried 965949.

**Proof.** The receipt's own Vision response (`ocr_captures` 1884, standard read) replayed through v4.2.0's parser gives
the stored 34 lines exactly. Moving only the 662.61 word onto its label's row: the best reading becomes 578.22 (39
lines). With the four damage repairs as well, 41 lines, **614.92 + 47.69 = 662.61 to the cent**. The flat text alone
closes its totals block (614.92 + 47.69 = 662.61), which is what the fix anchors on.

**Fix** (`src/services/costcoReceiptParser.js`, shared Costco path; Maxim's go: *"ok do the fix, then the parser should
fix it itself"*):
- **One anchor.** `checksAnchor`: when the paper closes its final totals block on its own (`paperClosedTotals`: SUBTOTAL,
  TAX and TOTAL each read from the paper by `shared/receiptPrintedFigures`, and SUBTOTAL + TAX = TOTAL to the cent), from
  the rows or else from the flat text, that block is the anchor `{ total, tax }`. Otherwise exactly as before
  (`printedTotalForChecks`, each reading's own tax). Closing to the cent cannot be faked by a scrambled order, and a
  borrowed payment amount never closes.
- **Judged by the lines.** `judgedWithAnchorTax`: each reading is scored with the paper's tax in place of its own guess
  (t7iig c260's geometry reading took the subtotal as its tax). A scoring copy only; the reading is never changed.
- **A totals figure is not a line.** `readsTotalsFigureAsLine` / `anchorScore`: a reading that prices a line at the
  paper's SUBTOTAL or TOTAL beside other lines is refused (8y5tt c44, a cut photo: `24 1018199561TQ0001 DEUX` at
  541.95, the printed SUBTOTAL).
- **Damage repaired before extraction**, each on one row shape: `TAX_FLAG_WITH_FOLD_MARK` (a tax letter followed by
  `I`, `l` or `|` after an amount keeps the letter), `dropLetterGluedToFeeAmount` (a fee row of `FEE_LABEL`'s vocabulary
  with one letter glued to its amount), `dropCutCouponNumberTail` (a 3–6 digit token inside a minus row, not the first
  word, that a coupon number printed in full on the paper ENDS with, and that opens no row), `completeCutItemNumbers` (a
  2–6 digit item number takes the ONE longer number on the paper that ends with it, on a row with exactly the same name).
- **Catalogue completion** (`backend/lib/receiptCatalogMatch`, `productCatalogRepo.completeLookup`): a 3–6 digit number
  no catalogue lists, with no alias and no one-edit correction, is completed on one of two pieces of evidence, else kept
  as read: **sibling**, a same-named line of the receipt carries a longer number whose leading digits + the digits read
  name a product of the store whose name fits (241 / 36241 + `2036242 BUFFALO CORD` → 2036241 `BUFFALO CORDUROY PANT`);
  **suffix**, exactly one catalogue item ending with the digits read was printed with this very text on receipts (006 →
  1716006 `BIO FT BANAN`, 345530 → 1345530 `BIO GRAINES`). A catalogue-name fit alone never completes a suffix (about 30
  to 40 numbers share three last digits). The line keeps `sku_read`; `catalogMatch.evidence` says `sibling` or `suffix`.
- **The server re-parse fixes the stored receipt** (`lib/receiptServerParse`, PR #919): its repair now saves with the
  catalogue check (`catalogCheck: mode === "reparse"`, as a scan's upload does), and takes the scan's 2-digit item
  numbers (`validateSpec`: the reparse mode refused `53` and `57`, which refused the WHOLE reading). The bundle
  (`backend/lib/appReceiptParser.bundle.js`) is rebuilt from the new parser.
- `scripts/lib/receiptPiiScrub.js` keeps 40xxxx coupon numbers (it used the old 3xxxxx list: the export masked
  `0000401911` to `9999999999`, so the fixture no longer read as the phone read it). It now reads the parser's own
  `PADDED_COUPON_NUMBER_SOURCE`.

**Corpus.** Golden: 6 of 232 fixtures moved, each closer to its paper; 226 identical. tv798 c265 686.24 → **750.79,
exact** (was RC-12 parser_gap, now `ok`); tv798 c266 735.84 → 753.83 (paper 750.79, still a gap); f8fle c1855 356.21 →
446.81 (paper 447.53, still a gap, now accepted by the quality check and flagged by the reading confidence); 8y5tt
c44 / c45 (cut photos) read 8 and 7 lines instead of 0 and 1, and c44 no longer takes its SUBTOTAL as a line;
PXL_20260702 gains FINE-FILT's item number 435259. New fixtures: vj7mi c1884 (`ok`, 614.92) and c1885 (the same photo at
high resolution, 608.44: the SALADE LONG / BOUCHEE PITA rows weld; open).

**Not fixed, on purpose.** `53 PANTALON C&O` and `57 VOL-AU-VENT`: no product of the store ends with those digits and
names that item, so they stay as read. The cleanup still drops the TOTAL's amount with the tender row; the anchor makes
that harmless whenever the paper's totals block closes, and changing the cleanup's row rule would move every receipt's
rows.

**Find the pattern.**
```sql
-- A waiting Costco receipt whose stored total is a payment amount, not the lines + tax.
SELECT r.id, r.total, r.tax,
       (SELECT sum(i.line_total) FROM priceback.receipt_items i WHERE i.receipt_id = r.id AND i.deleted_at IS NULL) AS lines
  FROM priceback.receipts r
 WHERE r.deleted_at IS NULL AND r.store_code = 'costco' AND r.admin_reviewed_at IS NULL
   AND r.raw_ocr ~* '(Remise\s+Ex[ée]cuti|CC\s+REWARD)'
   AND r.auto_review->>'level' = 'low';
```
On 2026-12-14, three live receipts carried a reward tender; vj7mi was the only one that failed.

| Receipt | Case | Repair |
|---|---|---|
| `r_1797198709294_vj7mi` (Sherbrooke #1367, 2026-12-10, $662.61) | Stored 34 lines, $483.48; truncated item numbers 241 / 36241 / 006 / 345530 / 49; CLAMATO's 2,50 TPD lost (its coupon 0000405978 is a 40xxxx number: RC-79, fixed by #919); 4 more amounts lost to the damage above | None by hand. Covered by #924: the server re-parse applies capture 1886 (41 lines, 614.92 + 47.69 = 662.61) after the deploy, and the catalogue check completes the cut numbers |

## RC-83 · "RONA" inside "CORONA CERO" and "PRONAMEL": Costco screenshots filed as Rona and refused (fixed, Priceback #926, 2026-12-15)

**Printed shape.** A Costco app receipt screenshot whose top lost the word COSTCO (only "LEVIS #1186", the items).
Lines such as `3663109 CORONA CERO` (a beer) or `5592654 PRONAMEL` (a toothpaste).

**What goes wrong.** `detectStore` strategy 5, `getStoreByKeyword` (`src/constants/stores.js`), tested
`text.toUpperCase().includes(keyword)`. "RONA" is a substring of both words: the receipt was Rona, a store not supported
yet, and the app refused it.

**Proof.** Prod captures 1409/1410/1415/1416 (one shopper) and 1823/1824/1963/1964 (another), 2026-11-26 … 12-14: all
Costco app screenshots, all "rona" with the old bundle, all Costco (claimed by `isCostcoAppScreenshot`) with the fix.

**Fix.** A keyword matches as a whole word only (no letter or digit on either side). `storeKeywordWholeWord.test.js`.

## RC-84 · The Costco app's French online-order screen was not an online order (fixed, Priceback #926, 2026-12-15)

**Printed shape.** The app in French: `Remis le 01/12/2026`, `Commande passée, novembre 28`, `Expédié, novembre 29`,
`Livré, décembre 01`, `Article 3064552`, `999,99 $`, `Quantité 1`.

**What goes wrong.** `ONLINE_ORDER_MARKER` (`shared/costcoAppScreenshot.js`) knew the English shipping lines only, and
`\b` cannot close a word that ends in "é". The reader's amount pattern knew `$999.99` only. No store → "store not
supported" (capture 1976, Maxim's own Roborock order, 2026-12-14).

**Fix.** `ONLINE_ORDER_MARKER_FR`; amounts `999,99 $` and `1 299,99 $` (`costcoAppOnlineOrder.js`); "Tracking #…" and the
French status lines end a name. Fixture `receipts-costco-app-online/french-order-roborock.txt` (tracking and postal code
replaced). Also fixed the English captures 1748/1749, whose name carried "Tracking #…".

## RC-85 · A Costco receipt without "COSTCO" whose header names the warehouse was no store (fixed, Priceback #926, 2026-12-15)

**Printed shape.** The photo starts under the logo: `WHOLESALE` / `Quebec #503`, `Cosrto STC WHOLESALE` / `Terrebonne #525`,
`GATINEAU #542`, then Costco items and coupon rows (`0000394413/1717599`).

**What goes wrong.** `claimsCostcoWithoutWord` (RC-7x, gwltb) needed the register stamp's warehouse; these photos cut the
footer. The receipt was no store → refused. Four shoppers' scans were never saved.

**Fix.** `headerKnownCostcoWarehouse`: a header `<city> #<n>` whose number is a known warehouse AND whose printed name
contains that warehouse's city. Identity (stamp OR header) and a Costco-only line are both still required; the coupon row
joins the Costco-only lines. Corpus: 15 nameless Costco captures now Costco; c42/c43 (Boisbriand #546) re-pinned (their
photo stops before the totals: tax unread, quality `totals_unread`, correct).

## RC-86 · costco.ca "Order Details" invoice PDF: 0 lines, the Discount lost (fixed, Priceback #926, 2026-12-15)

**Printed shape.** The costco.ca order page saved as PDF: `Item Quantity Status Total Price`, `<name> 1 Delivered $ 999.99`,
`Item # 3064552 ( H )`, `Discount $ 300.00`, the four tax rows, `Order Total $ 790.99`.

**What goes wrong.** The generic online pass read no line (the name, the item number and the price are three rows) and
took $1,090.99 as the total. `r_1797370197972_xq69r` was stored with 1 line at $699.99, no item number, no original price
(the AI reader's figures). The only costco.ca invoice among 172 prod PDFs; the other 121 Costco PDFs are warehouse
receipts and are untouched.

**Fix** (Costco parser, Maxim's go): `src/services/costcoCaOrderInvoice.js`, called from `costcoReceiptParser` step 3 for
a PDF only (needs PDF words, the exact `Order Details` row, the table header and an `Order Total` row). Item number,
paid = total − Discount (originalPrice = total), tax code, tax = GST+HST+PST+QST, Order Total (G4 fallback), order date;
Cancelled/Returned lines skipped. Now: 1 line `3064552` $699.99 (was $999.99), tax 91, total 790.99, reconciles.
Open: the order number reads null (minor).

**The drop that was never found (2026-12-16).** The receipt was uploaded at 21:29Z on 2026-12-15, before #926 merged
(23:48Z), so its stored line kept no original price, and both price points read a regular price of 699.99. Repaired by
hand the next day (`receipt_items` 16168, `price_points` 831797/831798; backups `backup.roborock_fix_20261216_*`). The
missing drop had a second cause outside the parser: PriceBack read no costco.ca online saving at all. The coupon reader
skipped "Online Only" tiles, and the "$450 OFF" under a product's price comes only from Costco's display-price service
(`gdx-api.costco.com …/display-price`), which nothing read. Fixed in Priceback #930 (see
`Technical/Savings_Harvest_Schedule.md` §8). The $450 had ended by then (the service showed $999.99 with no discount in
ON, QC, BC and AB on 2026-12-16), so there is nothing to tell for this line.

| Receipt | Store | RC | Status |
| --- | --- | --- | --- |
| `r_1797370197972_xq69r` | costco.ca | RC-86 | covered by #926; stored line repaired by hand 2026-12-16 (original 999.99, paid 699.99, price points' regular 999.99) |
| capture 1976 (not saved) | Costco app FR | RC-84 | covered by #926 |
| captures 1409/1410/1415/1416, 1823/1824/1963/1964 | Costco app | RC-83 | covered by #926 |


## RC-87 · A long receipt scanned as two pages is stored as two purchases (open, 2026-12-16)

**Printed shape.** A Quebec Business Centre receipt with 40 to 70 lines, too long for one photo, put on a flatbed
scanner as two pages. Page 1 runs from the header to the middle of the item block. Page 2 repeats the last 2 to 9 rows
of page 1, then runs to the totals, the payment block and the footer. The shopper writes "2 pages" and the total by
hand. Some page 2s also start with a coupon row whose item is on page 1 (`1555495 DOVE ORIG` 12 @ 19,99 on page 1,
its `0000xxxxxx / 1555495 72,00-FP` on page 2).

**What goes wrong.** Each scan is a separate receipt, so one purchase becomes two:
- Page 1 has no totals block. It is stored with a guessed total, or with a total from another figure on the page.
- Page 2 has the full TOTAL, so its stored total is the whole purchase while its lines are only half of it.
- Page 2 sometimes stores its TAXE as the total (`dh14x`: total 96,36).
- The overlap rows are counted twice.
- A coupon on page 2 whose item is on page 1 has no line to attach to.
- Two purchases means two scan charges, two sets of price points and two sets of watched lines. The verified sweep
  stages drops from the misread half-lines (`9cngm` DIJON 1 @ 50,94 → 48,94, a false drop).

**Proposed fix (needs Maxim's go; Costco parser).** Detect the pair at scan time and offer to join them on the review
screen, instead of filing two receipts. Signals:
- same account, scans a few minutes apart;
- page 1 has no totals block and no footer;
- page 2 has no header and its first rows repeat page 1's last rows (SKU + amount);
- one register stamp (date, time, warehouse, transaction #), printed on page 2 only.

Then join the lines, drop the repeated rows and attach the page-2 coupon to its page-1 item, before the usual checks
against page 2's SOUS-TOTAL / TAXE / TOTAL. Second step: a long-receipt hint on the camera screen ("too long? take two
photos, we'll join them"), see `Technical/Receipt_Photo_Quality_Gate.md` §hint.

**By hand since 2026-12-22: the desk's Merge** (Priceback-Admin #53, `Technical/Receipt_Merges.md` §3).
- Pick the two pages on Receipt review, then *Merge 2 receipts…*. The lines are joined in scan order, method `joined`,
  against page 2's printed TOTAL and TAXE.
- The repeated rows are **not** dropped, so the preview reads "does not add up". Either delete them on page 2 first
  (line editor), or *Merge anyway* and fix the lines on the merged receipt.
- The automatic detection above is still open.

**Cases (all repaired by hand 2026-12-16: lines on page 1, page 2 retired as `admin_rejected`).**

| Page 1 (kept) | Page 2 (retired) | Store / date | Printed TOTAL | Overlap repeated on page 2 |
|---|---|---|---|---|
| `r_1797456252968_2tjx4` | `r_1797456327549_dh14x` | Anjou BCTR #1447 · 2026-12-12 | 2 349,40 | 2BITE BROWNI, ORVILLE XTRA (crossed out by hand) |
| `r_1797456551009_kawmk` | `r_1797456594376_uc33l` | Anjou BCTR #1447 · 2026-12-05 | 2 007,33 | the two 7-UP blocks |
| `r_1797456778301_9cngm` | `r_1797456823301_2itfm` | Terrebonne #525 · 2026-11-28 | 1 812,07 | OLIVES … CRAQUEL DARE (5 rows + coupon) |
| `r_1797456864089_sojbk` | `r_1797456938691_h51l6` | Anjou BCTR #1447 · 2026-11-28 | 1 956,42 | none; DOVE's coupon printed on page 2 |
| `r_1797457402181_e0k5h` | `r_1797457435851_ymjnk` | Anjou BCTR #1447 · 2026-11-21 | 2 132,53 | the `8 @ 9,99` row of CHEERIOS MIE |

Related cases: two receipts whose second page was **never scanned** (`r_1797456381252_mds1k` Terrebonne 2026-12-12, no
TAXE, so stored tax 0; `r_1797456436129_vkqjn` Terrebonne 2026-12-08, last line CAFE KCUP 1 059,80 cut off). The
handwritten total proves both (`mds1k`: the FP arithmetic gives the tax 40,69 to the cent).

## RC-88 · One Quebec Business Centre shopper, 20 scans: the line misreads (open, not yet replayed, 2026-12-16)

The account scanned 24 photos in one hour on 2026-12-16 (19 purchases, Anjou BCTR #1447, Terrebonne #525,
Trois-Rivières #518). Big Business Centre baskets: 12-unit `N @ price` rows, many coupons, CONSIGNE/ECOFRAIS fee pairs
under every drink, ANNUL blocks, F/P/FP tax flags. 10 of the 19 purchases were stored wrong. Every repair was read from
the photo and closes to the printed (or handwritten) total to the cent.

**Not yet proven.** These are the shapes seen on the photos. They have **not** been replayed through the shopper's
build. Replay is the first step of the parser work: reproduce the stored lines, then neutralise each shape. Where an
existing RC looks like the same mechanism, it is named, but it is unconfirmed.

| # | Shape on the paper | Stored as | Receipts | Looks like |
|---|---|---|---|---|
| a | `6 @ 8,49` above `23106 DIJON MOUTAR 50,94` | qty 1 @ 50,94; a false drop 50,94 → 48,94 was staged | `9cngm` (every `N @` row on the page), `2tjx4`, `mds1k` (ROULEAUX qty 11) | RC-29, RC-62 |
| b | A price shifted one row down: the item loses its price and the next row (a fee or another item) takes it | `PEPSI 0,96` + `ECOFRAIS 80,45`; `RITZ BITS 13,17` (A&W's unit price), A&W lost; `*ECOFRAIS 138,99`, AIRPODS 5 lost | `lhz4r`, `sojbk`, `m5h0c` (another shopper) | RC-8 / RC-63 family |
| c | `18 @ 7,99 / 18439 CRISCO 1.36 143,82` | CRISCO 1,36: the size in the name taken as the price | `e0k5h` | new |
| d | A coupon row lost or not applied: `/MULTIPLE 28,00-`, `20 @ 15,00 300,00-`, `12 @ 6,00 72,00-FP` | paid = original, no coupon | `e0k5h` MANGUE OASIS, `vkqjn` CAFE KCUP, `sojbk` DOVE, `mds1k` 4 coupons | RC-1, RC-28, RC-70 |
| e | `ANNUL` of one unit and its coupon reversal | void not applied, or half applied (PITA 67,90 instead of 69,90) | `mds1k` PAILLE LEGUM, `vkqjn` BOUCHÉE PITA | RC-31 |
| f | The items-sold count, then one more single line, then the totals | `1039061 AUGER BLANC 7 423,98`: the TOTAL 1 423,98 glued to the line, with a leading 7 from the receipt edge | `klpyc` (stored total 8 265,31) | RC-74 |
| g | Handwriting `21 Nov` at the top of page 2 | an item at 9,99 | `ymjnk` | RC-60 |
| h | `144480 ACTIVIA` | SKU 144, name `80 ACTIVIA` | `9cngm` | RC-59 |
| i | `TAXE 20,90` row | an item `TAKE 20,90` | `m5h0c` (another shopper) | RC-34 |
| j | Same-SKU rows printed separately (Diet Pepsi ×3, each with its fees) | one line qty 3. This is the convention, and it keeps the receipt correct, but it decides the drop's desk (see `Operations/Bugs_Common_Fixes.md` #417) | `2tjx4`, `kawmk`, `sojbk` | n/a |
| k | Price glued to the name on a phone photo | `TOSTITOS R 104.86` (name only; the price was right) | `uwulv` | RC-60 family |
| l | Footer with the date out of frame | purchase date = scan date | `mdcgw` (stored 2026-12-16; not verifiable, left) | RC-72 (date twin) |

**Wrong evidence the misreads left behind:** crowd copies 839627 (Pepsi 0,96 at Trois-Rivières), 838962…838989,
839038, 839046, 839382, removed by the repairs. Staged drops on misread lines (Dijon 50,94 → 48,94, PAILLE LEGUM
counted twice) were removed before the repairs. Backups are listed in the ledger.

## RC-89 · A Costco PDF receipt screenshotted page by page from the iPhone's print preview: three receipts, two pages interleaved on each (fixed, Priceback #981, 2026-12-22)

**Printed shape.** The shopper opens the Costco app's PDF receipt, presses Print, and long-presses one page at a time
in the iOS print preview. Each screenshot shows:
- the page long-pressed, large;
- the page behind it, about half the size, partly hidden;
- the print sheet's page menu in the system font ("Commencer à la page 2", "Arrêter après la page 2", "Ignorer la
  page 2", "Aller à la première page", "Aller à la dernière page");
- a "Page 2 sur 4" pill, the phone's status bar and the sheet's own text ("Options", "Sélection automatique du flux").

There is one scan per screenshot, so one receipt per page. No page carries the whole paper.

**What goes wrong.** Read whole, a screenshot is two pages interleaved, plus a menu.
- The parser paired prices with the wrong rows.
- It took Costco coupon numbers (39xxxx / 40xxxx, RC-79) for item numbers. Each one became a junk product.
- Every part was stored with its lines' sum as the total and a tax of 0.00. Pages 1 and 2 print no totals block. Page 3
  prints the real TOTAL 1 325,06 and the TAX 115,17, far above its own 5 lines.
- Overlapping rows were stored on two parts, because each part also read the page behind it. The three parts stored 75
  lines worth 1 857.15 for a paper of 50 lines and 1 209.89.
- Three scans were charged, three sets of price points and watched lines were written, crowd copies were filed from the
  misreads, and 4 drops were staged on misread lines.

**Proof.**
1. **Replay:** each capture run through the app's own parser (`lib/appReceiptParser.bundle.js`, as on main `b4f51d25`)
   reproduces its part's stored lines exactly, amount for amount and in order:
   - `ye5cj`: 34 lines, 813.23, from its 1 200 px capture;
   - `zmouu`: 36 lines, 917.05, from its 2 000 px capture;
   - `gez0r`: 5 lines, 126.87, from either capture.

   The item numbers match too, including the coupon numbers stored as item numbers: 402589, 401344, 399986, 402106,
   403840, 401242.
2. **Neutralise:** keep only the large page's words, laid out as the PDF (`lib/printPreviewPages`). Read as a PDF by the
   same parser, the three pages give **50 lines, 1 209,89 + 115,17 = 1 325,06, 48 articles**. Those are the same 50 lines
   a person read off the photos.

**Code.** Nothing mishandles a known shape. The input was never handled: `parseReceiptText` reads whatever text it gets,
and every scan is filed as its own receipt. There is no introducing commit. First seen 2026-12-22.

**Blast radius.** Prod, last 120 days, read-only: 3 of 941 receipts carry two or more menu rows ending in "page N", and
they are exactly this case. No committed capture is taken for a page (247 captures: 228 receipts, 4 refunds, 15 Best
Buy).

**Fix (Maxim, 2026-12-22: "3 and a button on admin web desk to select multiple receipt to merge").**
- **Automatic merge** (`lib/printPreviewReceiptMerge`, Admin `RECEIPT_PRINT_PREVIEW_MERGE`, on). After an upload, the same
  shopper's print-preview parts within an hour are merged only when their pages run 1…k and, read as the PDF, prove on
  the paper. The part with page 1 keeps the receipt (repair mode `reparse`). The others are folded into it
  (`lib/receiptPartsFold`): deleted `merged`, their photos moved over.
- **The desk's Merge** (Priceback-Admin #53) for everything else.
- No parser rule changed. Full description: `Technical/Receipt_Merges.md`.

| Receipt | Store | Scanned | What | Status |
|---|---|---|---|---|
| `r_1797936221963_ye5cj` (page 1) + `r_1797936253948_zmouu` (page 2) + `r_1797936285220_gez0r` (page 3) | Sherbrooke #1367, purchase 2026-11-26 | 2026-12-22 05:43–05:44 Toronto | one receipt as three receipts: 75 lines, 1 857.15, tax 0.00 on each, coupon numbers as items, 4 drops staged on misreads | Merged 2026-12-22 into `ye5cj` by datafix (spec `backend/data/bad-scan-repairs/r_1797936221963_ye5cj.json`; backups `backup.rcpt_merge_20261222_*`): 50 lines, 1 209.89 + 115.17 = 1 325.06, 48 articles, 7 photos; `zmouu` and `gez0r` deleted `merged`; marked reviewed |

## RC-90 · An age stamp read without its Â, and a coupon number split in two words (fixed, Priceback #982, 2026-12-22)

**Printed shape.** St-Hubert #1359, French paper: `BULLES NUIT 24,99` with the register's `ÂGE VÉRIFIÉ` stamp on its
row, and its coupon `0000405835 / 1882439 5,00-`. Vision read the stamp `GE VÉRIFIÉ` (the Â lost) and the coupon number
as two words, `0000405 835 / 1882439 5,00-`.

**What goes wrong.**
- **The stamp:** the banner scrub's age-stamp entry (`shared/ocrCleanup` `BANNER_NOISE_RES`, `(?:\bAGE|ÂGE)\s+V[ÉE]RIF…`)
  needs the A or the Â. `GE VÉRIFIÉ` stayed and welded into the name: `BULLES NUIT GE VÉRIFIÉ`.
- **The coupon:** no coupon rule reads a padded number split in two, so the row folded into nothing and the $5.00 was
  never taken off.

`r_1797966311011_f5fhy` was stored with lines 267.87 for SOUS-TOTAL 262.87, BULLES NUIT at 24.99 under that name.

**Proof.** Captures c2343/c2344 replayed on `main` reproduce the stored lines. Each shape neutralised alone moves only its
own part: joining the number folds the coupon, and restoring the Â fixes the name. Both together: 262.87 + 13.98 = 276.85,
to the cent, 21 articles. On `main`, c2344 also lost LE PAULIN's coupon to the same split; that is fixed too.

**Fix** (Costco parser + shared cleanup, Maxim's go, "fix the three parser bugs"):
- **`shared/ocrCleanup` (+ backend copy):** a bare `GE` followed by the WHOLE stamp word (`VÉRIFIÉ`/`VERIFIE`/`VERIFIED`)
  is the stamp. `GE LIGHT BULB`, `BRIDGE VERIFIED` and `GE VERIF` stay.
- **`costcoReceiptParser.joinSplitCouponNumber`:** joins the two parts only when the joined number is the padded coupon
  shape, a slash and an item number follow, and a minus amount is on the row or under it.
- **`shared/costcoReceiptNoise.fr`:** the same paper's basket-count misreads (`Corpte`, `Corate`, a row cut to
  `mpte total bas du panier-3`).

**Blast radius (committed corpus).** 3 lines moved, all `PEPITO 5L äGE VÉRIFIÉ` → `PEPITO 5L` (oqqbn c1314–c1316, the same
stamp). No price moved.

| Receipt | Store | RC | Status |
| --- | --- | --- | --- |
| `r_1797966311011_f5fhy` | St-Hubert #1359 (QC) | RC-90 | covered by #982; repaired by hand 2026-12-22 (line 18996 19.99, original 24.99, name BULLES NUIT; price point 913349 19.99/24.99 on sale; crowd copy 913342 deleted; product 438791 renamed) |
| `r_1795902684598_oqqbn` | Costco (QC) | RC-90 (stamp only) | covered by #982 (name only) |

## RC-91 · A voided fee was still billed (fixed, Priceback #982, 2026-12-22)

**Printed shape.** Surrey #55: the shopper voided `1998022 BRAUN HAND B 89.99` at the till. The paper prints the void
block `VOID / 1998022 BRAUN HAND B 89.99-`, its coupon `0000406482/1998022`, and `VOID / ECO FEE ADS 0.85 -` against the
original `ECO FEE ROS 0.85 GP` (the same label read two ways).

**What goes wrong.** `cancelAnnulledLines` cancels a voided item and a voided coupon, but has no fee-row void. The eco
fee stayed on the receipt: `r_1797991567139_b4g6q` was stored with lines 320.68 for SUBTOTAL 319.83.

**Fix** (`cancelVoidedFee`, called from `cancelAnnulledLines`): a voided fee cancels the most recent earlier fee row of the
same amount, on one row or as a label row over an amount row. Fees are matched by the one fee-word list
(`shared/feeLines` `FEE_WORDS`), never by the words after it. With no amount read or no such row, nothing is cancelled.
c2380 now reads 319.83 + 3.00 = 322.83, 19 items.

**Open.** c2379 is the same paper at 1200 px: the middle of the item column scrambles (BRAUN's 89.99 lands on its eco fee,
339.87 of lines). It stays a flagged parser gap (confidence 0.55). The server re-parse proves with c2380.

| Receipt | Store | RC | Status |
| --- | --- | --- | --- |
| `r_1797991567139_b4g6q` | Surrey #55 (BC) | RC-91 | covered by #982 (c2380); repaired by hand 2026-12-22 (eco fee line 19103 soft-deleted, marked reviewed) |

## RC-92 · Desk queue of 2026-12-27: readable receipts stored wrong (replayed; parser fix in Priceback #991, 2026-12-27)

Eight receipts waited on the desk. Three were right as stored (`ko6rd`, `msern`, `fsx70`). Five were not. Every repair was
read from the photo and closes to the printed total to the cent, with the printed item count where the photo shows one.

**Replayed 2026-12-27** from the stored Vision answers, through the parser of `main` (`e05070b7`, build 81).

| # | Shape on the paper | What the parser did (proven) | Fix (#991) | Receipt |
|---|---|---|---|---|
| a | `**** TOTAL 52,87` in white on a black bar; Vision reads `152.87` / `552.87` | `total` was right, but the **printed** total kept the extra digit, and the review screen locks it | The amount paid replaces a TOTAL with one extra digit in front, only when it is SUBTOTAL + TAX (`costcoReceiptSections`, `extraLeadingDigit`) | `86ln5` |
| b | The totals block sits one row below its labels, and TOTAL loses its point (`11075`) | The TAX (6.16) was read as the TOTAL | The block is read one row up, only when the sum is printed below it (`digitsBelow`) | `7x13i` |
| c | `2 @` cut off at the left edge | The unit price stayed inside the row, so quantities and prices were wrong. The cut banner `BRE TOTAL / ARTICLES PRÉ-LECTURE` also ended the item block, and coupon `00408327` lost its slash | `restoreCutMultiBuyRows` (only when 2 to 20 whole units close the row exactly), `dropPreScanCountRows`, `unweldSkuSlashName` | `hbbzl` |
| d | A second receipt's right edge in the photo | Its amounts were paired with this receipt's rows | `dropNeighbourPaperWords`: words left of every item number, never on a row with `@`, 3+ foreign amounts | `4vbj5` |

Corpus: the 232 older captures parse identically, line for line. Tests: `__tests__/costcoRc92.test.js`.

**Not reproduced.** The replay gives other wrong lines than the ones stored for `hbbzl` (QUALICAT 14.00, PEPSI 17.00) and
for `4vbj5` (one line). The shapes above are proven; the exact stored lines are not explained.

**Not parser faults, left open:**
- `97pqq`: `108183` for `1068183` is Vision's reading of a smudge. It belongs to the server's catalogue check (RC-82 family).
- `msern`: the header is smeared. The receipt reads right when Costco is picked, and wrong without the pick.
- `ko6rd`: one frame has an unread white-on-black price, another reads TOTAL as `774,777` (RC-57 shows 774.77).
- `hbbzl`: one capture is a partial frame.

| Receipt | Store | Status |
| --- | --- | --- |
| `r_1798403791568_86ln5` | Sainte-Foy #516 | repaired 2026-12-27: total 52.87. *Covered by #991* |
| `r_1798410558056_7x13i` | Quebec BC #1775 | repaired 2026-12-27: 8 lines, 104.59 + 6.16 = 110.75, 9 items. *Covered by #991* |
| `r_1798420781767_hbbzl` | Boucherville #532 | repaired 2026-12-27: 25 lines, 432.71 + 27.16 = 459.87, 32 items; queue row 18577 superseded. *Covered by #991* |
| `r_1798421418201_97pqq` | Anjou #1446 | repaired 2026-12-27: item number only. The photo stops at the TOTAL, so its date (2026-12-24) is not verifiable. Not covered. Its sideways photo (c2610) also had six prices one row off: RC-95 |
| `r_1798423140889_4vbj5` | Terrebonne #525 | repaired 2026-12-27: 6 lines, 88.94 + 9.73 = 98.67, 6 items. *Covered by #991* |

**A bad print, same evening (not a parser case):** `r_1798425562065_r9g4a`, Drummondville #1127. The first six rows are
squashed on the paper, so Vision read 99.04 as 93.01, 0.95 as 0.93, 26.99 as 26.37 and 8.49 as 8.19, and the 7.00 Splenda
coupon's item number as 333360. Repaired: 190.31 + 10.48 = 200.79, 9 items, savings 46.00. Not replayed.

## RC-93 · A coupon amount read without its decimal point: `300-` for `3.00-` (replayed; parser fix in Priceback #997, live 2026-12-28)

**Shape.** Under `5000195 CA.BS COOKIE 11.99`, the coupon row `0000404659 TPD/5000195` with its amount read `300-`.

**Effect.** Without a decimal point no rule takes `300-` for money, so the coupon is never applied: the line stays at 11.99
instead of 8.99, and the lines close $3.00 above the printed subtotal (354.17 for 351.17). The line, stored at its
pre-coupon price, also looked like a price drop: the sweep queued the shopper's own coupon as a drop to 8.99 (queue 18314).
It was superseded when the desk corrected the line; nobody was told and nothing was charged.

**Proof.** An excerpt of the stored text (`receipts.raw_ocr`), four items and their coupons with totals made up to match,
through the parser of `main` (`9f183c72`, build 82): the coupon is lost. The same rows with `3.00-` close to the cent. 14 ways to print the amount (`3,00-`, `3 00-`, `3. 00-`, …) through
`shared/ocrCleanup` and `shared/receiptLocale`: none comes out as `300-`, so the point was most likely already missing in the
text Vision returned. **Replayed whole later the same day** (captures c2476 and c2477): c2476 through the parser of v4.2.2
gives the stored reading exactly (22 lines, 21 units, 354.17), and 351.17 with the fix. c2477 also has the 9.99 of 680 KRAFT
TRANCH read as 8.99, so it stays 1.00 short (RC-95, *Not fixed*).

**Blast radius.** 1 of 926 Costco receipts with stored text.

**Fix.** `restorePointlessCouponAmount` (`costcoReceiptParser.js`, in `preprocess`). 3 or 4 digits are read as cents only under
their own coupon row (`<coupon> TPD/<sku>` or `<coupon> / <sku>`), with a discount's trailing minus, and with the item the
coupon names above it, priced over the amount. Anything else stays as printed. The server re-reads with the same parser
(RC-78), so installed builds get it with the backend deploy. Corpus: the 239 stored fixtures parse identically before and
after. Tests: `__tests__/costcoRc93.test.js`.

| Receipt | Store | Status |
| --- | --- | --- |
| `r_1798165196866_54hyf` | Vaudreuil #1213, 2026-12-22 | corrected on the desk 2026-12-25: 351.17 + 27.16 = 378.33, 21 items. *Covered by #997* |

**`r_1797560718969_az5f3`** (Vaudreuil #1213, 2026-11-28, scanned 2026-12-18), left open here at first, is RC-95: replayed and
fixed. Its stored reading (14 lines, 17 units, 284.28) is still not explained. 16 releases from v3.5.0 to v4.2.2 read its two
captures as 273.79, 267.79, 310.26 or 312.65, never as 284.28.

**Ink over the paper, no parser change: `r_1798487428074_30o3m`** (Sherbrooke #1367, 2026-12-20, scanned 2026-12-28).
Replayed on its 8 captures through the parser of `main` (`eba444cc`). Of the 4 captures of 2026-12-27, c2543 and c2545 give all the
coupons and both SALADE LONG; only CREME 10% stays wrong (2.98 for 2,95, a pen line through the last digit). c2542 and c2544 also
lose the coupons of PEPSI and DYNAMIC DUO and the line BAGUETTE LEV, and Vision read POPPY LIMON 9,99 as 2.99. On the stored scan's
captures Vision lost the first wiper coupon's minus (`4,00 FP`, pink ink) and the slash of `0000401453 / 100778`, so those coupons
are not applied. Repaired by hand 2026-12-28.

Capture c2734 also gives one SALADE LONG for the two printed. **A word that is not on the receipt joined the row:** `FAS`, printed
on the table beside the paper, is level with the second one, so the parser gets `136729 SALADE LONG 8.99 FAS` and drops the line.
Proof: with that one word taken out, both are read, and the 14.53 still too much is exactly what is named above: the wiper
coupons (12.00), the MUNCHIES coupon (2.50) and CREME (0.03). The parser of RC-95 reads the 8 captures as before.

## RC-94 · A scan read right to the cent was refused for its photo (fixed: limits on production and Priceback #998, 2026-12-28)

Not a parser fault: the refusal rule. **Shape:** a photo tilted 7 to 15°, a little faint, or taken at an angle. **Effect:** Start
tracking was refused with "What we read doesn't match your receipt", which was false. In 90 days that was 15 of the 32 photo
refusals. **Cause:** `shared/receiptQualityGate` judged the photo's measures alone and never asked whether the reading was
right, with limits stricter than the parser needs. **Fix:** wider limits, and a reading that proves itself is never refused for
its photo (`shared/receiptChecks.provesItself`). Measurements, limits, side effects and how to undo:
`Technical/Receipt_Photo_Quality_Gate.md`, *Good scans were refused*.

| Receipt | Store | Status |
| --- | --- | --- |
| `r_1798463318826_j574b` | Chicoutimi #536, 2026-12-28 | two of its three photos (9.5° and 9°) refused although read right; the third was kept (134.21 + 13.77 = 147.98). *Covered by #998* |

## RC-95 · A price given to the wrong row: rows rebuilt by height (fixed, Priceback #999, live 2026-12-28)

**Shape.** Good photos, every name and amount read by Vision, and still wrong lines. Three things put a price on the wrong row:
- A tilt or a curl that changes down the page: the right end of a row is higher or lower than its left end.
- A straight page printed tight: `0000401397 / 2633625 6.00-` has no letters, so it was taken for a stray cell.
- One damaged row: a misread coupon number, an amount half hidden by a pen, a thumb or a fold.

**Effect.** Prices one row off, items and coupons lost, or a coupon taken off the next item. Sometimes two prices are only
swapped: the totals then agree, and no printed figure can show it.

**Cause.** `receiptGeometry.reconstructRowsFromAnnotation` (`src/services/receiptGeometry.js`, commit `0e257842`, 2026-06-03,
first tag v2.8.2) builds rows from height alone, in two steps. It groups words of about the same height, then **folds a row
without letters into the nearest named row**, which can be the next item. RC-12 (v3.0.6) stopped that fold on tilted pages
only. Vision's flat text does not help: it lists the two columns in blocks.

What the live parser was given for `pjx21` (Gloucester Business Centre #802), a perfectly straight photo:

```
2633625 / CHARMIN 1720359 29.99 2.50- H      <- DARE CRACKER's coupon folded into CHARMIN
350480 / GIO 2633625 PACK 16.99 6.00- H      <- CHARMIN's coupon folded into GIO PACK
```

**Proof.** 108 scans of 40 receipts were exported and replayed. `szwwr` c2383 through the live parser gives the phone's own
reading (9 lines, 67.41). Then only the input was changed, never the parser: on 47 scans that the live parser misread, each
amount was put level with its own label and the rows were set apart.
- **16 of the 47 then read right on the live parser.** Height was the only problem.
- **The other 31 also have one damaged row**, which the live parser loses even on a clean page:

| Damage on the paper or in Vision's reading | Example | Receipts |
|---|---|---|
| Coupon's item number misread, split or cut | `/ 55603` for 55503; `/ 0256` for 10256; `/ 21 8631` for 2118631; `..ULTIPLE` for `/ MULTIPLE`; the slash lost | `lk6xt`, `69z97`, `y6r2g`, `ubs67`, `d1lpv`, `lz1hk` |
| Amount half hidden, or welded to its tax flag | `13.9` and `4.0` beside a thumb; `4.6`; `17.291` | `4xv4z`, `2jymm`, `op9am` |
| A `MULTIPLE` coupon on many units, judged on its whole amount (`handleCostcoTpdLine`, `cce42fbc`, v3.6.2) | `20 @ 2.50`, coupon 50.00, for an item at 11.49 | `4n1xc`, `9mi3z` |
| Stray bracket after the coupon's number | `0000408266/37501 )` | `tmg6z` |
| Tax flag misread | `14.83 EP` | `b0h8m` |
| More items printed after a first totals block | | `j48t9`, `t8bov` |

**Fix.** `src/services/costcoColumnPairing.js` (new, Costco only). It reads the item table as the two columns it is. Labels keep
their printed order, amounts keep theirs, and each amount takes one label. Inside one column a tilt never changes the order.
It answers only when the paper proves the pairing:
- every item and coupon has its amount, and a minus never falls on an item;
- the distance between the columns never jumps by a row (0.75 row at most; right pairings reach 0.66 on 159 captures);
- the lines make the printed SUBTOTAL to the cent, and SUBTOTAL + TAX = TOTAL.

An amount half hidden gets its missing digits back, and one digit misread under a pen is corrected (`az5f3`: 39.99 read as
89.99), only when exactly one value closes the receipt and, for a misread digit, the printed item count and total discount agree.

The parser uses it in two places (`readPairedColumns` in `costcoReceiptParser.js`): as one more candidate of the second pass,
which runs only when the reading so far contradicts the paper; and to choose between two readings of the same lines paired
differently (RC-61). Two coupon rules came with it: a `MULTIPLE` coupon under `20 @ 2.50` is judged per unit, and a stray bracket
after a coupon's number is dropped.

**Measured.**

| Scans | Live parser right | New parser right | Made worse |
|---|---|---|---|
| All 108 exported (40 receipts) | 25 | 83 | 0 |
| of which 23 (9 receipts) opened only after the code was final | 0 | 12 | 0 |
| `lk6xt`: one receipt its shopper scanned ten times | 0 | 10 | 0 |

"Right" means every amount and every total, against the lines reviewed on the desk, or against the photo where those were wrong.
Of the 242 older fixtures 233 read the same and 9 moved: 6 that did not close now do, 2 had two prices swapped, 1 has the same
lines. Forced on all 259 captures with word positions, the pairing answered 159 times and was never wrong. Parsing takes about
20 % longer (on a PC, median 48 → 59 ms, slowest 1.24 → 1.42 s). Tests: `__tests__/costcoColumnPairing.test.js`, 15 of these receipts line by line; every
rule was broken on purpose to see a test fail.

**On production the gain is much smaller.** The hourly job reads the never-saved scans again (`unsaved_scans`). At 16:45 on 2026-12-28 it
had read 300 of them with this parser: none got worse, and 6 more now prove themselves, of the 68 Costco scans that have items, a date
and a total. The exported scans above all belong to receipts a shopper managed to save; these do not. One of the 6 is a paper of
834.68 refused five times in three minutes on 2026-11-04 (203.40 read of 729.16); its shopper never saved a receipt.

**Still not read: 187 never-saved Costco scans of 111 people**, 37 of whom have no receipt: 67 without one item, 43 without a date, 77
whose lines do not make the total. **Looked at one by one on 2026-12-29:** *Study · 185 Costco scans*, after RC-96.

**Not fixed.**
- **25 of the 108 scans are still misread.** On most, Vision returned no amount or no name for a line, or got more than one digit
  wrong, so no pairing can be proven: `op9am` c2178, c2180 and c2181 (28° and folded), `udg85` ×4, `6to1z` c589, c590 and c592, `imxxl`
  c562 and c563, `lz1hk` c1212 and c1214 (both read right since RC-97), `0i71g` ×2, `ojk8r` ×2, `bwj7w` ×2, `44y8h`, `z90dt` c2203, and the three below.
- **The 0.75 row limit cannot be raised.** `op9am` c2181 is paired right and jumps 0.92 of a row; `lz1hk` c1212 is one row off at 0.88.
- **`bwj7w`**: LUMIFY 36.99 read as 316.99. The repair replaces a digit or, since RC-103, drops the first one, and this photo does not
  show the printed item count that would prove it.
- **A word right of the price loses the line**, on 2 of 302 captures: a word on the table (`30o3m` c2734, end of RC-93) and six `H` tax
  flags read as one sideways word (`bwj7w` c2177). Neither scan closes without it. Proposed, not made: drop such a word before
  the row is parsed.
- **A pen mark right after an amount hides it from the pairing**: `5.99 )`, the edge of a circle drawn around the price (`30o3m`
  c2542). Accepting the mark was tried and changes none of the 302 captures, so it was left.
- **One digit misread with several candidates**: `54hyf` c2477 (eleven), `fcx78` c2199 (four), `2jymm` c882 (two). Left as read, and
  flagged. Another photo of each reads right.
- **Right but not provable by the server.** 8 of the 64 readings made by the pairing are right, but the shared check, which reads
  the flat text only, cannot find their totals (`lk6xt` six times, `v0leb` c883, `imxxl` c559). The phone accepts them. The server
  does not approve them by itself.

**Stored receipts found wrong on the way** (compared with the photos). **All corrected on 2026-12-29**, see the runbook:

| Receipt | Stored | Paper |
| --- | --- | --- |
| `r_1797100221514_pjx21` | 1487739 KS WRAP 17.49; 1720359 DARE CRACKER 11.99 | 19.99; 9.49 (11.99 less 2.50) |
| `r_1798034781970_szwwr` | 1448438 SWEETSIXTEEN 4.19; 500 SUCRE 6.39; 347937 POULET ROTI 7.00; two lines that are not on the paper, "DEPOSIT" 2.50 and "UNKNOWN FEE" 0.59 | 8.49 (10.99 less 2.50); 4.19; 7.99; no such lines |
| `r_1795534841422_lz1hk` | 1717599 BOUNTY 26.49 | 25.99 (32.49 less 6.50) |
| `r_1797268502553_9sgfp` | 1897722 named "W Membre" 29.99 | OKEEFES |

The first two add up to the right total, so no check can flag them. No shopper was told a drop on these lines: their three queue
entries were rejected or superseded. `lz1hk` counts one false missed drop of 0.50 (BOUNTY).

**Cases** (scans read right, before → after; the figures are the paper's):

| Receipt | Store | Paper | Before → after |
| --- | --- | --- | --- |
| `r_1793480874546_lk6xt` | Nepean #540, 2026-10-31 | 172.60 + 7.99 = 180.59 | 0 → 10 of 10 |
| `r_1794585119257_v0leb` | Gloucester BCTR #802, 2026-10-24 | 209.39 + 3.38 = 212.77 | 0 → 4 of 4 |
| `r_1797100221514_pjx21` | Gloucester BCTR #802, 2026-12-12 | 270.46 + 9.61 = 280.07 | 0 → 4 of 4 |
| `r_1798073366368_ubs67` | Boucherville #532, 2026-12-19 | 32.13 + 4.34 = 36.47 | 0 → 4 of 4 |
| `r_1797622606891_op9am` | Gloucester #1362, 2026-12-18 | 264.46 + 18.81 = 283.27 | 0 → 3 of 6 |
| `r_1796754030074_4xv4z` | Vaudreuil #1213, 2026-12-08 | 271.85 + 23.59 = 295.44 | 0 → 3 of 3 |
| `r_1796671770834_n0iob` | Trois-Rivières #518, 2026-12-07 | 228.64 + 14.37 = 243.01 | 1 → 3 of 3 |
| `r_1796618865912_2vqnn` | Gloucester #1362, 2026-12-06 | 167.78 + 0.00 = 167.78 | 1 → 3 of 3 |
| `r_1797560718969_az5f3` | Vaudreuil #1213, 2026-11-28 | 282.64 + 21.38 = 304.02 | 0 → 2 of 2 |
| `r_1794837470975_y6r2g` | St-Hubert #1359, 2026-10-22 | 109.19 + 6.89 = 116.08 | 0 → 2 of 2 |
| `r_1795638177587_69z97` | Gloucester #1362, 2026-11-25 | 94.11 + 6.04 = 100.15 | 0 → 2 of 2 |
| `r_1797179000857_d1lpv` | Candiac #556, 2026-12-12 | 109.52 + 0.00 = 109.52 | 0 → 2 of 2 |
| `r_1797457348538_4n1xc` | Anjou BCTR #1447, 2026-11-21 | 978.23 + 28.73 = 1,006.96 | 0 → 2 of 2 |
| `r_1798034781970_szwwr` | St-Hubert #1359, 2026-12-03 | 83.89 + 5.46 = 89.35 | 0 → 2 of 2 |
| `r_1797045224988_b0h8m` | Vaudreuil #1213, 2026-12-07 | 246.02 + 22.55 = 268.57 | 0 → 2 of 2 |
| `r_1798151360808_j48t9` | Québec #503, 2026-12-24 | 79.35 + 7.51 = 86.86 | 0 → 2 of 2 |
| `r_1795534841422_lz1hk` | Pointe-Claire #528, 2026-11-21 | 391.01 + 16.32 = 407.33 | 0 → 2 of 4; 4 of 4 since RC-97 |
| `r_1797268502553_9sgfp` | Sainte-Foy #516, 2026-12-09 | 106.35 + 7.93 = 114.28 | 0 → 2 of 2 (4.2.0 to 4.2.4: the member row's words as the first name, a line lost, the tax "TAKE" billed) |
| `r_1797862032897_tmg6z` | Sherbrooke #1367, 2026-12-19 | 335.57 + 1.25 = 336.82 | 1 → 2 of 2 |
| `r_1798421418201_97pqq` | Anjou #1446, 2026-12-24 | 267.89 + 5.39 = 273.28 | 3 → 4 of 4 (c2610, sideways: six prices one row off, same total) |
| `r_1797457151460_9mi3z` | Anjou BCTR #1447, 2026-11-25 | 555.62 + 83.20 = 638.82 | 0 → 1 of 1 (a total written by hand beside the paper) |
| `r_1797703418222_t8bov` | Candiac #556, 2026-12-17 | 420.19 + 26.45 = 446.64 | 0 → 1 of 1 (a note written by hand was billed as two items) |
| `r_1797692986737_z90dt` | Gatineau #542, 2026-12-18 | 336.86 + 8.09 = 344.95 | 0 → 1 of 2 |
| `r_1794583073641_2jymm` | Sherbrooke #1367, 2026-11-12 | 257.52 + 8.35 = 265.87 | 0 → 1 of 2 |
| `r_1793499515638_imxxl` | Vaudreuil #1213, 2026-10-22 | 360.89 + 17.13 = 378.02 | 0 → 1 of 3 (deleted by the shopper) |
| `r_1793554859063_6to1z` | Nepean #540, 2026-10-26 | 190.16 + 12.05 = 202.21 | 0 → 1 of 4 (deleted by the shopper) |
| `r_1791573195154_8y5tt` | Boisbriand #546, 2026-10-09 | 541.95 + 31.09 = 573.04 | c45, sideways |
| `r_1791776785814_3mq8x` | Sherbrooke #1367, 2026-10-09 | 431.84 + 13.39 = 445.23 | c84 |
| `r_1792722373237_t7iig` | Rimouski #1720, 2026-10-02 | 38.98 + 5.84 = 44.82 | c259 |
| `r_1792728211191_tv798` | Windsor #534, 2026-10-03 | 750.79 + 45.35 = 796.14 | c266 |
| `r_1794360709869_68zqn` | Vancouver #552, 2026-11-10 | 248.77 + 21.00 = 269.77 | c771, c772: two prices swapped, same total |
| `r_1797180415700_f8fle` | Lévis #1186, 2026-11-29 | 447.53 + 47.82 = 495.35 | c1855 |
| `r_1797991567139_b4g6q` | Surrey #55, 2026-12-22 | 319.83 + 3.00 = 322.83 | c2379 |

## RC-96 · Swapped prices that make the total were "already proven", so the newest parser was never asked (fixed, Priceback #1000 and #1001, live 2026-12-28)

**Shape.** A receipt with prices on the wrong lines whose sums are all right: lines = SUBTOTAL, + TAX = TOTAL. Only the printed
items-sold count disagrees, because a fee's price is on a product or a product is filed as a fee.

**Cause, in order** (`y2sds`, replayed on its captures):
1. The phone's parser (v4.2.4, before RC-95) read six lines of eight on the curled slip (c2754): MACARONS 0.75 and CONSIGNE QC 18.99
   swapped, BIO FT BANAN with KS TOM SOUP's 11.99, PAUL BRASSAC and its ECOFRAIS glued together.
2. The server's AI re-read added the two missing amounts (0.12, 3.39) around the swapped ones. The count only informs that proof.
3. `backend/lib/receiptServerParse.reparseReceipt` (#919) then stopped at `already_proven`: `provesItself` judges the sums. The
   parser on the server, which had RC-95 and reads this receipt right, was never run. The desk showed `items_sold:fail`.

**Fix.** A stored reading that adds up and **fails** the printed count is read again, and replaced only by a reading that proves
itself and makes the count. An unread count changes nothing. `provesItself` and the parser are unchanged.
**Second fix (#1001).** `badScanRepair` carried a fee line's "not watched" onto the product it became, as if the shopper had turned
the watch off: PAUL BRASSAC came back without price-drop tracking. A fee's "off" is no longer carried.

**Proof.** Replay test on c2754 with the real parser and the real desk checks: `already_proven` before, the paper's eight lines after.
On production the sweep that follows the deploy corrected the receipt by itself: 18 of 18 checks, approved, queue empty.

**Blast radius.** Three other receipts of 2026-12-28 waited with `items_sold:fail` and had not been re-read: `j90av`, `6ua5k`,
`hwg5n`. All three were already reviewed by hand; whether the re-read would have corrected them was not replayed.

**c2755, the same slip at 2000 px:** fixed on 2026-12-30, RC-101 below.

| Receipt | Store | Paper | Stored → corrected |
| --- | --- | --- | --- |
| `r_1798495608933_y2sds` | Lévis #1186, 2026-12-28 | 86.55 + 1.52 = 88.07, 6 articles | 9.99 (as a fee), MACARONS 0.75, CONSIGNE 18.99, KS TOM SOUP 3.39, BIO FT BANAN 11.99 → 9.99, 18.99, 0.75, 11.99, 3.39 |

## Study · 185 Costco scans that never became a receipt, looked at one by one (2026-12-29)

Maxim, 2026-12-28: *"most of them are good and high quality … find why was these refused and fix it too"*, then *"yes for all"* to
exporting them. They are the Costco scans of `unsaved_scans` that RC-95's parser still could not prove (RC-95, *Still not read*): 185
scans of 112 people. Every photo was looked at, then the export was deleted. None is kept as a fixture: they show member numbers. The
tests use the printed rows only (`costcoUnreadScans`, `costcoCouponPlacement`, `costcoRc98Rc99`).

| What the scan is | Scans |
| --- | --- |
| **Good paper, our fault: fixed. 23 the parser's (RC-97 to RC-105), 5 the server's own check (RC-106), 1 a TOTAL without its first digit (RC-109)** | **29** |
| **A photo lying on its side, shrunk before it was read: fixed on the phone, RC-107** | **15** |
| Only the bottom of a receipt (payment, barcode): no item in the photo | 43 |
| Not a purchase receipt: 15 online orders, 6 gas, 4 refunds, 3 price tags, 3 product pages, a shipping label, a pharmacy slip | 33 |
| Crumpled, folded or wavy paper | 24 |
| A screenshot of one part of a longer app receipt (8), or cut on the right (7) | 15 |
| The photo stops after the total: no date | 10 |
| Blurred or too small | 9 |
| A person can read it, the parser still cannot: c2338, c1282, c2580, c423, c1330 | 5 |
| A TOTAL of 54.27 read "524": no rule gives it back (c1162, RC-109) | 1 |
| Read right, not provable: its totals are printed above their labels (c801, like `lk6xt`) | 1 |

So 51 of the 185 can be read by a person. The other 134 could not have become a receipt, whatever the parser.

**RC-100 and RC-101 are not here.** Another branch uses these numbers: a pen across SUBTOTAL (`nocfu`) and a tie between two column
readings (`y2sds` c2755, RC-96 *Open*). RC-104's label rule already reads `nocfu`; the tie is left to that branch.

## RC-97 · A coupon belongs to the item right above it (fixed, Priceback #1004, 2026-12-29)

**Shape.** The register prints a coupon under the item it reduces. Five ways the parser lost that:
1. One offer covers two products and prints the name of one: `/ PEPSI 4.00-` under PEPSI ZERO, then again under 7-UP ZERO.
2. `/ MULTIPLE` under an item whose number was not read.
3. A coupon whose number is no item's: one digit of either number misread, or the slash lost (`6651913 7.00 - F`).
4. An item's number that lost a digit at the photo's edge or in a fold: `717599 BOUNTY` over `/1717599`.
5. The Costco app, and the website's *In-Warehouse Receipt* page, wrap a long name over two rows: one half has the number, the other the price.

**Effect.** The coupon went to another item, or to none. In shapes 1 and 2 **the lines still make the total**, so no check can see it. Two
never-saved scans that "proved themselves" would have been saved with a wrong price on two lines each: 9992 (Sainte-Foy #516: PEPSI ZERO and
7-UP ZERO are 13.99 each; read as two PEPSI for 9.99 and a 7-UP at 17.99) and 9852 (Laval #505: PARADOR BOEU 6.79 and CAPE COD 7.99; read 8.79 and 5.99).

**Cause.** `handleCostcoTpdLine` gave a named coupon to the last item with that name, and a `MULTIPLE` to the last item with a number. A
number that names nothing was dropped with its amount.

**Fix.** The item right above decides, read from the row itself (`itemRightAbove`, `costcoReceiptParser.js`).
- A named coupon goes to it once the item it names has had its own (`itemOfNamedCoupon`). A `MULTIPLE` no longer needs its number.
- A coupon that names no item is put under it (`costcoCouponPlacement.js`, new). This is tried only when the reading disagrees with the
  paper, and kept only when the lines then make the printed total to the cent. Never on a fee, on an item that has its coupon, or on one that
  costs less.
- The wrapped names are joined when each half lacks what the other has (`rejoinWrappedAppNames`). On those two screens only, never on paper.

**Checked**, because a sum cannot. The photos of 5 of the 8 scans where the fix places a coupon were compared line by line: every price and
coupon is the paper's. The other 3 add up to their printed totals. On the 466 receipts saved in 35 days, none has a coupon on another product.

## RC-98 · One screen of the Costco app in French was read as English (fixed, Priceback #1004, 2026-12-29)

**Shape.** A sharp screenshot of the French app, with `TOTAL PARTIEL`, `TAXES`, `TOTAL` and no other French word. **Effect.** Two French
words are needed to read a text as French, and one was found. `6,99` stayed a comma amount, so no line had a price: no item at all.
**Fix** (`shared/receiptLocale.js`). `TAXES` at the head of its line counts as French. A text with three comma amounts or more, and more of them
than with a point, is French whatever its words. The two-word rule for the rest is unchanged.

## RC-99 · No date in the photo, but the number under the barcode has it (fixed, Priceback #1004, 2026-12-29)

**Shape.** The app prints the date below the totals, off the screen. On paper it is white on black, and its 6 reads 5: a receipt of 2026 became
one of 2025, so expired. **Fix** (`costcoBarcodeNumber.js`, new). The 23 digits under the barcode are the register's own stamp: `22`, warehouse (4),
register (3), transaction (4), `YYMMDDHHMM`. They give the date or the warehouse the printed lines do not. They replace a printed date only when
the paper also prints the stamp's day, or the same day and minute in another year. Never used when incomplete, impossible, in the future, or
when the photo shows two of them.

## RC-102 · A purchase taken for a refund (fixed, Priceback #1004, 2026-12-29)

**Shape.** `231.54` with, on the next row, the dashes that open the payment (Nepean #540, a clean PDF). Or a coupon's `3.00-` that Vision lists
right under SUBTOTAL (Vaughan #547). **Effect.** The total becomes `231.54-` and the receipt a refund, which is never tracked. **Cause.**
`\s*` between an amount and its minus also matches a line break (`collapseDoubledAmountMinus`, `isRefundReceipt`). **Fix.** A minus is an
amount's only on that amount's own line, and a paper that prints the amount paid without a minus is a purchase (`paidWithoutMinus`). The
register's own refund words still come first.

## RC-103 · A mark at the edge of an amount or a number (fixed, Priceback #1004, 2026-12-29)

| Mark | Read | Paper | Where |
| --- | --- | --- | --- |
| The next row's first dot, glued across the line break | `676857` + `.3.00-` = `6768573.00-` | `/ 676857 3.00-` | `dropTrailingRefSlash`, `dropStrayMarkBeforeMinusAmount` |
| A fold read as a letter after the tax flag | `4.00-FI`, `10.99 Fl` | `4.00-F`, `10.99 F` | `TAX_FLAG_WITH_FOLD_MARK`, the pairing's `AMOUNT_TAIL` |
| Another paper's print beside the prices | `21.99 FP 19` | `21.99 FP` | the pairing's `TAIL_REACH`: a flag starts within 2 letters |
| A tick in front of a price | `912.99` | `12.99` | `repairMisreadDigit` may drop the first digit, on RC-95's proof |
| A bracket set apart by a space, in worn print | `3065 ) BANANES` | `30669 BANANES` | `dropSkuStrayBracket`: the name is kept, the number stays as read |
| A mark in front of the item number | `# 2040481 JOGGEUR LOLE` | `2040481 JOGGEUR LOLE` | `splitItemNumberFromName` (`shared/costcoNameRepair.js`) |
| The member row's code, level with the first item | `7Z 6854002 LEGGING LEM` | `6854002 LEGGING LEM` | the same, only when the paper prints the row without the code |
| The first item's price, level with the member row (a curled paper) | `DN Membre 16.69` over `2412713 BUBLY PMFL` | `2412713 BUBLY PMFL 16.69` | `moveMemberRowAmount`: that row never prints an amount |

The printed total discount, one of the proofs of RC-95's digit repair, is now found however many rows Vision puts between it and its label
(`printedDiscountTotal`).

## RC-104 · The totals block with a damaged label or amount (fixed, Priceback #1004, 2026-12-29)

**Shape.** `SUBIOTAL 121.10` under a pen; `SOUS-TOTA_`, `SUBTOTA` at the paper's edge; `281.92]`; `1 319,99` in two words. **Effect.** The
SUBTOTAL was billed as an item, or the block had no TOTAL. **Fix.** One tolerant label, defined in the sections (`damagedSubtotalWord`,
`shared/costcoReceiptSections.js`) and called by the parser and the pairing, which each had their own: alone on its line with its amount, two
letters wrong at most (`TOTAL` is three away; no other line of 600 captures comes that close). One mark after an amount is not part of it. The
pairing reads a thousands separator.

## RC-105 · Another receipt's total beside this one (fixed, Priceback #1004, 2026-12-29)

**Shape.** The Costco app on a tablet keeps the list of orders on screen behind the open receipt: `Total 187.13` beside a receipt of 72.40.
**Cause.** The engine takes the text's last "Total". `takeTaxFromClosedTotalsBlock` corrected the total only when the tax was wrong too. **Fix.**
A block that closes gives its TOTAL even when the tax was right already. **Side effect, wanted:** a reading whose lines do not add up no longer
closes on a total no paper prints (`fcx78` c2199: 787.01 → 786.96). It now shows as not adding up.

## RC-106 · The server judged another text than the one it saves (fixed, Priceback #1004, 2026-12-29)

`unsavedScans.readsWell` checked the scan's raw text, but the receipt is saved with the app's cleaned one (`raw_ocr`) and judged again on that. A
receipt the parser read right could then fail its proof: five of the 29 below, one of them a perfectly clean paper (c1194, 18 lines, 366.17).
**Fix.** One function, `savedText`, for both.

## RC-107 · A photo lying on its side was shrunk by its width (fixed on the phone, Priceback #1004, 2026-12-29)

**Shape.** The app's own crop of a long receipt photographed sideways: a strip 4.5 to 7.5 times longer than wide, lying down. **Effect.** The phone
sends a photo 1200 px wide. The width of a strip that lies down is its length, so its letters reached Vision tiny: 1200 × 202 px for a whole
receipt. One shopper tried six times in a row. **Fix.** The first reading says which way the words run (`turnDeg`, `shared/receiptQualityGate.js`).
The second reading, which a doubtful photo gets already, turns the photo upright before resizing it to 2000 px (`straightenFor`,
`ocrService._visionFetch`). No extra reading, so no extra cost.
**Not proven on these 15 scans:** only the shrunk copies exist. All 15 give a direction, none of the other 170 does, and two of them turned by it
are upright.

## RC-108 · A product scanned twice: its second coupon went to the product in between (fixed, Priceback #1007, 2026-12-29)

**Shape.** `LIL CRITTERS 17.99`, its coupon, `JNYCOTONBRA 16.97`, `LIL CRITTERS 17.99`, its coupon again (`ee922`). **Effect.** The second 5.00
is taken off JNYCOTONBRA: 11.97 for 16.97, and one LIL CRITTERS stays at 17.99 for 12.99. **The total is right all the same**, so the reading
"proves itself". **Cause.** The engine joins a second scan to the first line (same number, same price). The end of its list is then the product
in between, and that is where the coupon rule looked for "the item parsed last". The published 4.2.4 does it too. **Fix.** The engine says which
line it filed last (`filedAt`: `extractItems`, `receiptParsingShared.js` → `handleCostcoTpdLine`, `costcoReceiptParser.js`).

| Receipt | Store | Paper | Before → after |
| --- | --- | --- | --- |
| `r_1798463569783_ee922` c2682 | Chicoutimi #536, 2026-12-16 | 213.38 + 29.26 = 242.64 | two wrong prices, total right → as on the paper (stored right) |
| `r_1797905598093_6bwen` c2324 | Boucherville #532, 2026-12-20 | 889.42 + 102.28 = 991.70 | PEPSI 13.99 + 17.99 → 2 at 13.99; other misreads on wavy paper, still not proven |
| `r_1798487428074_30o3m` c2732 | Sherbrooke #1367, 2026-12-20 | 329.06 + 24.73 = 353.79 | text alone: the second BFG 26" gets its coupon |

Best Buy's own discount rule also looks at the end of the list (`bestBuyReceiptParser.js`). Another store, not touched.

## RC-109 · A TOTAL read without its first digit (fixed, Priceback #1007, 2026-12-29)

**Shape.** `**** TOTAL 280.45` for 1,280.45: the first digit is lost in a fold or in the black bar. **Effect.** Lines above that amount are thrown
out (c467: 3 of 5 left) and nothing closes. **Rule (Maxim, 2026-12-29: *"yes for all"*).** The TOTAL is then the amount paid printed below the
block, only when that is exactly SUBTOTAL + TAX: the exception of 2026-11-13 (design rule 10), until then for a digit misread or added.
**Fix.** `readTotalsSection`, `shared/costcoReceiptSections.js`.

| Receipt | Store | Paper | Read |
| --- | --- | --- | --- |
| c467, never saved | Oshawa #1128, 2026-10-16 | 1,134.64 + 145.81 = 1,280.45 | 280.45. Reads whole now, 36 units |
| `r_1796768188157_vscrh` c1621, c1622 | Rimouski #1720, 2026-12-06 | 999.99 + 149.75 = 1,149.74 | 149,74 |
| `r_1797443546682_00r8u` c2049 | Candiac #556, 2026-12-16 | 114.08 + 13.92 = 128.00 | 28,00 |
| `r_1798119920719_bo4ns` c2441 | Lloydminster #1790, 2026-12-18 | 131.35 + 2.65 = 134.00 | 34.00 |

The three saved receipts are stored right: another scan of each read the TOTAL whole. **Not covered:** c1162 (St. John's #1324, 50.97 + 3.30 =
54.27) reads "524", which is not 54.27 without its first digit.

**Measured, RC-108 and RC-109 together.** 906 scans of the 533 receipts saved in 35 days: 900 the same, 6 moved, each to its paper; 2 more prove
themselves, none is lost. The 398 open never-saved scans: 397 the same, 1 more proves itself, none is lost.

## RC-100 · A pen across SUBTOTAL splits the word, and the subtotal is stored as an item (fixed, the rule of RC-104, Priceback #1004, 2026-12-29)

**Shape.** The cashier's pen crosses "SUBTOTAL"; Vision reads "SUBTO AL". **Effect.** The label is billed as an item at the whole subtotal and most
lines are lost. **Fix.** Found on its own branch the same day as RC-104, whose tolerant label (`damagedSubtotalWord`) covers it.

| Receipt | Store | Paper | Stored → corrected |
| --- | --- | --- | --- |
| `r_1798508143919_nocfu` c2767 | Niagara Falls #1414, 2026-12-20 | 591.42 + 13.37 = 604.79, 50 articles, 24.50 of coupons | 20 lines with "SUBTO AL" 591.42 → 47 lines, from its photo |

## RC-101 · The right column reading lost a tie to a reading without the TAX (fixed, Priceback #1012, 2026-12-30)

**Shape.** A curled page: the rows glue the SUBTOTAL's amount into the last item's name ("BIO FT BANAN 86.55") and take the TOTAL as the TAX, which a
later step blanks. The lines still make the total. **Cause.** `reworkAgainstSelfChecks` keeps the first reading unless another scores strictly better;
both had the right lines. **Fix.** On a tie, the column reading wins when the one held does not have the TAX the paper closes with.

| Receipt | Store | Paper | Effect |
| --- | --- | --- | --- |
| `r_1798495608933_y2sds` c2755 | Lévis #1186, 2026-12-28 | 86.55 + 1.52 = 88.07 | last name and TAX now read; the stored receipt was already right (RC-96) |

## RC-110 · A refusal counted against every check the receipt left open (fixed, Priceback #1012, 2026-12-30)

Not the parser: the approval at lower confidence (`lib/receiptApprovalLearning`), which accepts a check once people have accepted it 9 times in 10.

**Effect.** Clear receipts with proven lines waited for a person, held by one check: the photo does not show the item count. **Cause.** Every refusal
counted against every check left open, whatever it was refused for. Copies, unreadable totals and lines that did not add up took the item count from
100 % (on receipts with proven lines) to 88.5 %. Rejecting a receipt also deletes its lines, so reading it back later always "left the count open".
**Fix.** A refusal counts against a check only when nothing else explains it: its lines were proven and only soft checks were left. It is read from the
judgement kept on the receipt. All the rules: `Receipt_Approval_Learning.md`.

## RC-111 · An eco fee read with letters wrong was one more article (fixed, Priceback #1012, 2026-12-30)

**Shape.** `WEDOFRAIS`, `ECOERATS`, `*ECOFRADS`, `* ÈCOFRAIS` for `*ECOFRAIS`. **Effect.** The sum is right and the count one too many, or the fee takes
the item's price. **Cause.** Two exact misreads were known, no other. **Fix.** `normalizeMangledEcoFeeLabel`: the whole line is the label, two letters off
at most. The same tolerance as SUBTOTAL's (`shared/damagedWord.js`). One letter at most when FRAIS is a word of its own ("BIO FRAIS" is a product). No
product of the catalogue comes that close.

| Receipt | Store | Paper | Before |
| --- | --- | --- | --- |
| `r_1797018748941_s001cc` c1740 | St-Hubert BCTR #801, 2026-12-09 | 62.97 + 4.34 = 67.31, 5 articles | 6 read |
| `r_1797791000569_s001r9` c2277 | Sainte-Foy #516, 2026-12-20 | 779.99 + 116.80 = 896.79, 1 article | 2 read |
| `r_1798463763400_6ua5k` c2683 | Chicoutimi #536, 2026-12-04 | 31.98 + 0.00 = 31.98, 3 articles | 4 read |
| `r_1798042900528_6pror` c2409 | Boisbriand #546, 2026-12-18 | 198.99 + 29.80 = 228.79, 1 article | the fee at 198.44, AIRPODS lost |

**Not covered:** `ECCERATS` (`s001r9` c2276) is three letters off. Its other photo reads.

## RC-112 · A cut "2 @" with the item number fallen behind it (fixed, Priceback #1012, 2026-12-30)

**Shape.** On a tilted page, `2 @ 12,99` over `2208444 CEMOI 6X100G 25,98` reads `2 @ 2208444 12.99 CEMOI 6X100G 25.98`. **Effect.** One article short.
**Fix.** `rejoinSplitQuantityRows`' cut-unit rule takes the printed count too, only when count × unit price is the row's amount.

| Receipt | Store | Paper | Before |
| --- | --- | --- | --- |
| `r_1798465047024_j90av` c2685 | Candiac #556, 2026-12-21 | 493.27 + 38.28 = 531.55, 23 articles | 22 read |

## RC-113 · Packs sold by weight: an amount taken for an item number (fixed, Priceback #1012, 2026-12-30)

**Shape.** `3 @ 13.49`, then the row's amount above its number: `95.13` / `21927 LEAN GR BEEF`. **Effect.** The "95" of the amount was the item, so the
packs were not counted. **Fix.** `costcoWeightedPacks`: a number with a decimal mark behind it is no item number, and the next "N @" row owns what
follows it.

| Receipt | Store | Paper | Before |
| --- | --- | --- | --- |
| `r_1798628640249_5movj` c2839 | Vaudreuil #1213, 2026-12-05 | 163.97 + 0.00 = 163.97, 9 articles | packs not counted |
| `r_1798644086905_tcu0t` c2868 | Gatineau #542, 2026-12-15 | 378.43 + 7.91 = 386.34, 27 articles | packs not counted |

## RC-114 · The TAX read as the article count (fixed, Priceback #1012, 2026-12-30)

**Shape.** A tilt puts the TAX on the counter's row: `VENDUS- 6,53 4 .` **Effect.** "6 articles printed, 4 read." **Fix.** `SUMMARY_COUNT_INLINE`: an amount
is never a count, the figure after it is.

| Receipt | Store | Paper | Before |
| --- | --- | --- | --- |
| `r_1797551129688_s001nl` c2145 | Sainte-Foy #516, 2026-12-17 | 81.62 + 6.53 = 88.15, 4 articles | 6 printed |

## RC-115 · A price the parser read, and the check could not find (fixed, Priceback #1012, 2026-12-30)

**Shape.** `5:49` (the point read as a colon), `.3.00-` (a stray mark), `WATCH8 40 447.99` (the name ends with a figure). **Effect.** The lines are right
and *price not on the paper* holds the receipt. **Fix.** `printedAmounts`, `shared/receiptChecks.js`: the check reads an amount the way the parser does.
A time the register prints with its date is never an amount.

| Receipt | Store | Paper | Shape |
| --- | --- | --- | --- |
| `r_1798073290057_s001vo` c2436 | Brossard #521, 2026-11-29 | 180.29 + 7.19 = 187.48 | `5:49` |
| `r_1798073253461_s001vm` c2434 | St-Hubert #1359, 2026-12-10 | 228.05 + 25.90 = 253.95 | `.3.00-` |
| `r_1797684882218_7d4xw` c2194 | Gloucester #1362, 2026-11-24 | 622.55 + 60.74 = 683.29 | `WATCH8 40 447.99` |

## RC-116 · The warehouse's number taken for the first item's (fixed, Priceback #1012, 2026-12-30)

**Shape.** Once the member line is gone, a number alone stands over the first item: `801` / `1567317 ESKA CITRON` / `9.99 FP`. **Effect.** The product is
filed under 801. **Cause.** Number, name and price on three lines are one item for the engine, and the number above came first. **Fix.**
`dropNumberAboveNumberedRow`: a number alone, over a row with its own number, over the price, is the header's.

| Receipt | Store | Paper | Before → after |
| --- | --- | --- | --- |
| `r_1797018748941_s001cc` c1740 | St-Hubert BCTR #801, 2026-12-09 | 62.97 + 4.34 = 67.31 | 801 → 1567317 |
| `r_1789673663269_7hyy7` | Anjou #1446, 2026-09-03 | 309.32 + 3.74 = 313.06, its coupon names 367154 | 7217504 → 367154 |

**Measured, RC-101 and RC-111 to RC-116 together.** 325 captures before and after: 25 moved, none worse, each compared with its paper.

**Still open (2026-12-30).**
- ~~`wf33v` (Québec #503): blurred digits, and a coupon that lost its minus~~: corrected by hand, RC-119, Priceback #1018.
- ~~`s001z6` (Sainte-Foy #516) and `klpyc` (Business Centre): the thousands digit lost~~: RC-118, Priceback #1017.
- `xq69r`: a costco.ca "Order Details" PDF with `Discount $300.00` reads 0 lines.
- `hd2jz`: `80 449 ORGANIC SPIN` is item 80449.

## RC-117 · The date of the page behind a screenshot, taken for the purchase date (fixed, Priceback #1015, 2026-12-30)

**Shape.** A screenshot of a receipt in the Costco app, opened over the account's list of purchases. The page's dates come first in the text
(`12/09/2026 - 03:00pm`), the register's own later (`12/04/2026 19:29`). **Effect.** The receipt is saved on another purchase's day, and its price-match
window is counted from there. **Cause.** `applyHeaderFieldsFromRawText` (`costcoReceiptParser.js`) took the first date of the whole text, in every build
up to 4.2.4.

**What tells them apart** (every capture read): the page prints a 12-hour clock with am or pm, the register never does. A register stamp with the year last
is month first on an English receipt (35 of 35) and day first on a French one (30 of 30).

**Fix.** One definition of a register stamp, `shared/costcoRegisterStamp.js`, for the parser and for the check of a stored date (`date_on_paper`). The
purchase date is read from the stamped lines. No stamp and no number under the barcode: no date is read, and the app asks the shopper.

**For the builds already installed** the server corrects the stored date (`receiptServerParse.repairDate`, `receiptsRepo.correctPurchaseDate`), and the
phone takes it at its next sync. All of these must hold: no stamp prints the stored day; the newest parser reads the stamps' day; that day is stamped
twice, or the stored day is the photo's other date. It is the desk's own date edit (the lines' prices move with it) without its review mark, so the app
still judges the receipt. Never over a person's review, the shopper's own correction, or a line claimed, told or unlocked.

| Receipt | Store | Paper | Date |
| --- | --- | --- | --- |
| `r_1798642048046_py10t` c2854 | Pointe-Claire #528, 2026-12-04 | 164.09 + 15.87 = 179.96 | saved 2026-12-09, corrected by the server, then approved by the app |
| `r_1797985871077_pa4ij` | Thorncliffe Park #1316, 2026-12-14 | 117.93 + 0.00 = 117.93 | stored right |
| `r_1795119063837_s000u4` | Québec BCTR #1775, 2026-10-29 | 62.97 + 9.43 = 72.40 | stored right |

These three are every receipt in production whose text prints such a page. **Measured.** 258 captures, with and without word positions: 12 readings
moved, all of these three; no line, price, total or warehouse moved.

## RC-118 · Amounts of $1,000 or more read without their first digit, all at once (fixed, Priceback #1017, 2026-12-30)

**Shape.** A French receipt sets the thousands apart: `IPHONE 17 1 289,79 FP`, `SOUS-TOTAL 1 289,99`, `TOTAL 1 483,17`. The photo's text gives
`289,79`, `289,99`, `483,17`. **Effect.** The same digit is lost on every row, so the lines still make the TOTAL and nothing looks wrong: 483.17 saved
for 1,483.17. When the TOTAL alone loses it, lines are thrown out to fit it (`klpyc`: two of six). **Cause.** The digit stands alone, a space away from
the rest. The photo's text drops it, or leaves it on the name. RC-109 gives a TOTAL its digit back from a SUBTOTAL read whole; here both lost it.

**Rule (Maxim, 2026-12-30: *"yes"*, to "let the app restore it when the amount paid and the tax prove it").** The amount paid is printed whole lower
down. All of these must hold:
- one amount paid on the photo, of $1,000 or more;
- with the amounts whole, the lines and the printed TAX make it, to the cent;
- a line that gains $1,000 has the tax of its lines with it, and not without it.

Left as read: two payments, no amount paid on the photo, two lines that could have lost the digit, a tax that proves nothing.

**Fix.** `src/services/costcoLostThousands.js` is the proof. `shared/costcoThousands.js` writes an amount back, one way for the phone and for the paper
the server holds. **For the builds already installed,** the server reads again a stored receipt that adds up on a tax no province charges
(`receiptServerParse`), and replaces it only by a reading whose tax is possible.

| Receipt | Store | Paper | Before → after |
| --- | --- | --- | --- |
| `r_1798393490719_s001z6` c2555, c2556, c2557, c2559 | Sainte-Foy #516, 2026-12-27 | 1,289.99 + 193.18 = 1,483.17 | IPHONE 17 289.79 → 1,289.79, total 483.17 → 1,483.17 |
| `r_1797457300279_klpyc` c2091, c2092 | Anjou BCTR #1447, 2026-11-25 | 1,386.23 + 37.75 = 1,423.98 | 4 lines → 6, total 423.98 → 1,423.98 |

Both are stored right: a person had corrected them before.

**Measured.** 424 captures before and after, every photo of every saved receipt over $1,000 among them: these two moved, to the lines a person had
confirmed, and nothing else. Mistakes put into real receipts:

| Mistake | Read right | Wrong | Left as read |
| --- | --- | --- | --- |
| The digit taken off a receipt over $1,000 | 82 % | 0 | 18 % |
| $1,000 added to a line, then its digit taken off | 73 % | 0 | 27 % |
| An amount paid under $1,000, read with one digit too many | | 0 | 100 %, as it should |

**The scan's link to its receipt** (`lib/ocrCapture`) compares the item lines. With the digit back on its line, one of the four photos no longer matched
its own receipt. Both sides are now compared without their thousands.

**Known limit.** c2091 reads right, and the photo-quality check still says its TOTAL is not read: a stroke follows it (`1 423,981`).

## RC-119 · A photo clear to a person, soft to the reader: digits and a minus misread (on trial, Priceback #1018, 2026-12-30)

**Shape.** Nothing wrong on the paper, nor in the parser. The photo's text has a wrong digit (`6.99` for 8.99), or a coupon without its minus (`6.00`
for `6.00-`). **Effect.** The receipt does not close and waits for a person. **Cause.** The reader. `wf33v` has two scans, and neither has its three
amounts right. A new reading of the stored photo does not help: it is a reduced copy. No parser can prove such a receipt.

**What can:** the prices we already know for its items, and the printed total.

**Rule (Maxim, 2026-12-30: *"yes"*, to "let the app settle a misread price with the price we already know, only when the receipt then closes to the
cent … switched off at first").**
- A price changes only when it is no known price of that item, and a known one is **one digit** away (misread, lost or added).
- A coupon comes off only when the paper prints one for that item and none came off: the official saving of that day.
- **Exactly one** set of these changes, three at most, makes the printed TOTAL less the printed TAX, to the cent. When two sets do, nothing is touched.
- Refused when the printed SUBTOTAL disagrees, when the tax is impossible, when neither the SUBTOTAL nor the TAX was read.
- No printed figure changes. A changed line says so on the desk and files no price of its own.

**The known prices of an item:** the catalogue's shelf price in the province, one it replaced in the 30 days before the purchase, and what other
shoppers' receipts print (180 days) at that warehouse, else in the province. The buyer's own receipts are never a proof: a second photo of the same
paper files the same misread. An item with more than five prices is sold by the pack, and its price is left as read.

**Where.** `backend/lib/receiptKnownPrices.js`, called last by `receiptServerParse`: neither the stored lines nor any reading of the scans prove. The
day's savings come from the same query as the date check (`receiptDateFit.savingsBetween`). No OCR, no AI.

**The switch,** `RECEIPT_KNOWN_PRICE_REPAIR`, is **off**: web desk, Receipt reader, *Settle a misread price with the known one*. Turning it on tries
every waiting receipt once more. While it is off, the change is tried, taken back, and noted on the receipt (`auto_review.knownPrices`).

**Read the trial** before turning it on: each price it would have settled, beside what a person then confirmed.

```sql
select r.id as receipt, c->>'sku' as item, (c->>'read')::numeric as read, (c->>'known')::numeric as settled_at,
       (select array_agg(i.line_total order by i.line_total)
          from priceback.receipt_items i join priceback.products p on p.id = i.product_id
         where i.receipt_id = r.id and i.deleted_at is null and p.sku = c->>'sku') as confirmed_by_a_person
  from priceback.receipts r cross join lateral jsonb_array_elements(r.auto_review->'knownPrices'->'changed') c
 where r.auto_review ? 'knownPrices' and r.admin_reviewed_at is not null and r.auto_approved_at is null
 order by r.admin_reviewed_at desc;
```

**The receipts it settles,** out of every scan kept (each price checked on its photo, all right):

| Receipt | Store | Paper | Settled |
| --- | --- | --- | --- |
| `r_1798639442150_wf33v` c2847 | Québec #503, 2026-12-22 | 191.01 + 8.23 = 199.24 | 2544848 25.99 → 19.99, 77053 6.99 → 8.99, 647229 9.49 → 8.49. Corrected by hand on 2026-12-30 |
| `r_1795902684598_oqqbn` c1315, c1316 | Vaudreuil #1213, 2026-11-22 | 989.67 + 64.32 = 1,053.99 | 1855174 5.99 → 15.99 (RC-59), 255350 4.99 → 14.99 |
| `r_1796771044328_qkp11` c1632 | Boucherville #532, 2026-11-30 | 48.57 + 0.00 = 48.57 | 313963 12.99 → 12.49 |
| `r_1797011258520_ojk8r` c1733 | Boucherville #532, 2026-12-11 | 129.32 + 3.06 = 132.38 | 1518459 4.57 → 4.97, 1012726 8.79 → 6.79 |
| `r_1797121326466_f72bi` c1807 | Nepean #540, 2026-12-12 | 288.23 + 32.47 = 320.70 | 1806329 22.99 → 21.99, 1360978 13.49 → 9.99. Stored wrong: *Open*, below |
| `r_1797688067914_fcx78` c2199 | Pointe-Claire #528, 2026-12-15 | 693.99 + 92.97 = 786.96 | 2052735 249.09 → 249.04 |
| `r_1797861735054_k0ute` c2296 | Drummondville #1127, 2026-12-20 | 331.65 + 19.85 = 351.50 | 647229 6.49 → 8.49 |
| `r_1798487428074_30o3m` c2543, c2545 | Sherbrooke #1367, 2026-12-20 | 329.06 + 24.73 = 353.79 | 10176 2.98 → 2.95 |
| `r_1798165196866_54hyf` c2477 | Vaudreuil #1213, 2026-12-22 | 351.17 + 27.16 = 378.33 | 680 6.99 → 7.99 |
| `r_1798049233513_zvy8b` c2412 | Drummondville #1127, 2026-12-23 | 412.62 + 22.76 = 435.38 | 647465 19.99 → 9.99. Stored wrong: *Open*, below |

**Measured.** Mistakes put into real receipts, the rule given only the lines as read and the printed total:

| Mistake | Cases | Right | Wrong | Left as read |
| --- | --- | --- | --- | --- |
| One price misread | 2,590 | 2,141 | 2 | 447 |
| Two | 2,351 | 1,707 | 7 | 637 |
| Three (25 more partly right) | 2,204 | 1,337 | 5 | 837 |
| First digit lost | 2,510 | 1,869 | 1 | 640 |
| A coupon without its minus | 1,944 | 1,644 | 3 | 297 |
| A line lost, a line read twice, a quantity halved | 6,330 | | 0 | 6,330 |
| The TOTAL misread, the lines right | 2,627 | | 3 | 2,624 |

**Open.**
- **Two receipts a person saved are stored wrong,** seen on their photos while measuring. Not corrected yet: Maxim's word.
  - `r_1798049233513_zvy8b` (total right, 435.38): two avocados 647465 at 9.99 (stored 8.99 and 19.99); item 2052248 at 29.99, 38.99 less 9.00 (stored
    as a chicken at 28.99); two chickens 347937 at 7.99 (stored one); ECOFRAIS 0.90 (stored 0.89).
  - `r_1797121326466_f72bi`: 1806329 is 21.99, 25.99 less 4.00 (stored 22.99), and the total 320.70 (stored 321.70).
- The two scans of `wf33v` are not in the test captures. The scrub finds the cashier's name by its label, and leaves the name when the label itself is
  misread. Read each new capture by eye before it is committed.
- RC-59's own price repair (`receiptPriceDigitRepair`, a lost first digit) is one case of this rule. Fold it in once this one is on.

## The 29 scans RC-97 to RC-109 read, and what is left

Each closes on its printed SUBTOTAL, TAX and TOTAL. "Needs" names the causes without which it does not read: each rule was switched off in turn.
A scan has no receipt id, so it is named by its capture. The five that need only RC-106 were read right already.

| Capture | Store | Paper | Needs |
| --- | --- | --- | --- |
| c303 | Vaughan #547, 2026-10-24 | 111.07 + 9.75 = 120.82 | RC-102 |
| c467 | Oshawa #1128, 2026-10-16 | 1,134.64 + 145.81 = 1,280.45 | RC-109 |
| c510 | Gatineau #542, 2026-10-24 | 395.67 + 42.97 = 438.64 | RC-97, RC-103 |
| c555 | Vaudreuil #1213, 2026-10-22 | 360.89 + 17.13 = 378.02 | RC-97, RC-103, RC-104 |
| c692 | Gloucester #1362, 2026-10-15 | 208.69 + 3.64 = 212.33 | RC-99 |
| c818 | Québec #503, 2026-11-10 | 255.43 + 29.49 = 284.92 | RC-104, RC-105 |
| c899 | Terrebonne #525, 2026-11-12 | 94.87 + 4.49 = 99.36 | RC-97 |
| c923 | Guelph #1168, 2026-11-09 | 253.65 + 16.31 = 269.96 | RC-99 |
| c925 | Guelph #1168, 2026-10-30 | 151.48 + 8.17 = 159.65 | RC-99 |
| c1084 | Québec BCTR #1775, 2026-10-29 | 62.97 + 9.43 = 72.40 | RC-105 |
| c1092 | Laval #505, 2026-11-19 | 431.82 + 34.49 = 466.31 | RC-97 |
| c1182 | Anjou #1446, 2026-11-19 | 74.59 + 3.24 = 77.83 | RC-98, RC-99 |
| c1186 | Anjou BCTR #1447, 2026-10-21 | 229.68 + 3.83 = 233.51 | RC-99 |
| c1194 | St-Jérôme #529, 2026-09-14 | 332.68 + 33.49 = 366.17 | RC-106 |
| c1234 | Gatineau #542, 2026-08-08 | 69.99 + 10.48 = 80.47 | RC-106 |
| c1246 | Vaudreuil #1213, 2026-10-22 | 54.98 + 8.23 = 63.21 | RC-99 |
| c1250 | Nepean #540, 2026-11-20 | 228.99 + 29.77 = 258.76 | RC-106 |
| c1355 | Nepean #540, 2026-10-03 | 228.36 + 3.18 = 231.54 | RC-102 |
| c1358 | Ajax #159, 2026-10-31 | 267.61 + 10.39 = 278.00 | RC-99 |
| c1420 | Barrhaven #1263 (read 1262), 2026-10-29 | 121.10 + 7.34 = 128.44 | RC-97, RC-104 |
| c1598 | Boucherville #532, 2026-11-02 | 1,507.24 + 212.01 = 1,719.25 | RC-99 |
| c1805 | St-Hubert #1359, 2026-10-09 | 150.92 + 14.97 = 165.89 | RC-98, RC-99 |
| c1918 | Rimouski #1720, 2026-12-11 | 275.64 + 39.33 = 314.97 | RC-97 |
| c1954 | Ajax #159, 2026-12-09 | 39.98 + 2.21 = 42.19 | RC-97, RC-99 |
| c2032 | Drummondville #1127, 2026-12-15 | 39.99 + 5.99 = 45.98 | RC-106 |
| c2214 | Gatineau #542, 2026-12-09 | 15.98 + 0.00 = 15.98 | RC-106 |
| c2251 | Candiac #556, 2026-10-16 | 62.46 + 9.35 = 71.81 | RC-97, RC-98, RC-99 |
| c2275 | Gatineau #542, 2026-10-01 | 98.55 + 11.99 = 110.54 | RC-99 |
| c2434 | St-Hubert #1359, 2026-12-10 | 228.05 + 25.90 = 253.95 | RC-103 |

**Measured.**
- 29 of the 185 read, 0 before. On production: 27 became receipts at the first automatic run (`Unsaved_Scans.md`), and the
  owners of the other two (c555, c1918) had saved theirs from another scan.
- On the 389 captures kept from before (fixtures and saved receipts), the lines of 4 moved and a name or a number on 6: each now matches its
  paper. 7 invented totals became the printed one. `vj7mi` c1885 (Sherbrooke #1367, 662.61) reads whole for the first time.
- Parsing takes about 8 % longer (183 captures on a PC: 32.6 → 35.2 s, median 70 → 71 ms).
- Every pattern added or changed answers in one pass, whatever the text (tests: *answered at once*).

**Open.**
- **`r_1797905598093_6bwen` is stored wrong** (Boucherville #532, 2026-12-20; the desk's lines of 2026-12-22). The second 7-UP is 17.99, the paper
  takes 4.00 off it; one ECOFRAIS 0.96 is missing. Stored total 994.74, printed 991.70. Prices a row off on wavy paper (RC-95). Not corrected yet.
- **Item numbers misread on worn paper.** Of the 1,161 product lines of the readable never-saved scans, 41 (3.5 %) have a number nobody knows and
  10 have none; on saved receipts, 1.2 %. Such a line can miss a price drop. It never gets a wrong one.
- **Two errors that cancel.** `r_1796924383847_gvol7` c1695 (Guelph #1168, 2026-12-08, 397.49 + 30.60 = 428.09): a mark reads as a "1" in front of a
  coupon of 6.00 (`16.00-`) and of a deposit of 0.20 (`10.20`). 10 off, 10 on: it "proves itself". Stored right.
- **The member row or a banner glued to the first name:** `OM Memure TAKIS FUEGO`, `Bes du panier ICE SALT`, `*START OF PRE DR PEPPER` (stored on
  `bo4ns`). Number and price are right.
- ~~An eco fee misread is billed as a product~~: RC-111, Priceback #1012.
- ~~Three marks the parser reads and the checks do not~~: RC-114 and RC-115, Priceback #1012.
- A name with no long word is lost: `SE3 40MM S/M` reads "Item #2112029" (c1250), `MV SM & V` "Item #2078105". The shared cleaning takes it for
  noise (`isSuspiciousName`). As before this change; the number and the price are right. Left alone: every store uses that rule.
- Product ideas, not built. Today the app says such a photo "may be blurry, dark, or cropped" (`scan.unreadableBody`): it could say "only the
  bottom of your receipt is in the photo" (43 scans). And it could join several screenshots of one app receipt (8 scans).

## Measure · How often the phone's first reading misses the printed subtotal (2026-12-28)

`receipt_quality_checks`, first check per receipt, Costco, 30 days, printed subtotal read: **441 receipts, 362 close to the
cent (82 %), 79 do not (18 %)**. By size: 1–5 lines 85 %, 6–15 84 %, 16–30 77 %, 31+ 74 %. No clear trend over two months
(74 to 91 % a week). Of the 79: 26 were corrected without a person, 40 by the desk (median 0.9 h after the scan), 5 were deleted
and 8 still differ from the subtotal read (not looked at: the subtotal itself may be the misread figure).
