# Adding a new store to PriceBack

**The complete procedure.** Read this before writing any code for a new
retailer, follow it end to end, and **append anything it was missing before you
finish** — that is the standing rule in `CLAUDE.md`, and it is the only reason
this file gets better instead of going stale.

Store-neutral by design. Per-retailer specifics live in that retailer's own
folder (`Technical/BestBuy/`, `Technical/Abercrombie/`, `Technical/SportChek/`),
never here.

> **A new store's receipt parser follows `Technical/Receipt_Parser_Design_Rules.md`** (standing rule, Maxim
> 2026-10-13): read the identity (warehouse/store #, date), then remove ALL noise in every supported language
> (header, member line, banners, payment, approval, footer), keep only the item block + totals block, extract,
> verify. The store contributes its own noise vocabulary and block boundaries — not one-receipt branches.

> **Why this exists.** PriceBack has added three non-Costco stores. Best Buy
> (#2) needed a registry built from scratch, then a hardening pass that found
> four defects its nine-receipt corpus never hit, then an audit eight days later
> that found the go-live switch had been silently left off. Abercrombie (#3 on
> the price side) produced the wrong feasibility verdict for three days because
> a measurement's vantage point was not written down. Sport Chek (#3) was
> undetectable as a store at all, for a reason nothing in the suite could see.
>
> Each of those cost days, and **none of them was a hard problem** — they were
> steps nobody knew to take. This is that list.
>
> **Costco is deliberately not the example.** It is the launch store: a
> geometry-aware parser built on 42 real captures, a flyer-primary price source,
> a frozen code path and an Akamai-walled site. Nothing about adding store #N
> looks like it. Read Best Buy and Abercrombie for the shape; read Costco only
> for the standards.

---

## 0. Before you write anything

### 0.1 Read the log, and claim the work

`Operations/Task_Log.md` — scan for entries touching this store or these files,
then append your own entry at the top. Standing step, not a per-request ask.

### 0.2 Settle feasibility FIRST, in writing

A store has two halves and they fail independently:

| Half | Question | If the answer is no |
| --- | --- | --- |
| **Receipts** | Do we have REAL receipts, and how many? | You can still build a parser. You cannot promote it. |
| **Prices** | Can a server read this retailer's current price? | The store can still ship — receipts log, a drop is just never detected. Say so out loud rather than discovering it later. |

A retailer with a parser and no price feed is a store where **a drop can never
be detected and never earns a claim**. Best Buy was in exactly that state as
store #2 and nobody noticed for weeks. Decide it deliberately; do not arrive
there.

### 0.3 The price-side probe, in this order

Work through all six. Stopping early is what produced two wrong verdicts.

**1. `robots.txt` first, and write down what it says.** This decides whether the
store gets an adapter at all. Quote the Allow/Disallow lines into the store's
doc — a summary from memory is not a record.

**2. 🔴 Probe with a COMPLETE browser header set, not a User-Agent.** A&F
answers 403 to a `User-Agent`-only request and 200 to a full one: `Accept`,
`Accept-Language`, `Accept-Encoding`, `Upgrade-Insecure-Requests`, the four
`Sec-Fetch-*` headers and the three `sec-ch-ua*` client hints. **A 403 from a
thin request is not a verdict.** Sport Chek was called "Akamai-walled like
Costco" on exactly that mistake.

**3. 🔴 Then probe again from NODE, not from curl.** This is the step Sport Chek
added to the list, and it reverses conclusions. Measured the same minute with a
byte-identical header set:

```
curl  https://www.sportchek.ca/en.html  → 200
node  fetch(same url, same headers)     → 403, Akamai "Access Denied"
```

Akamai Bot Manager fingerprints the client **below the header layer** (TLS
ClientHello, HTTP/2 framing). curl passes, undici does not. **The job runs on
Node.** A capture taken with curl is evidence about the catalogue and is *not*
evidence that Railway can fetch it.

**4. Is the price actually in the HTML?** Fetch a product page and look for a
JSON-LD `Product`, an embedded price global, or a price attribute. Best Buy and
A&F both have one. Sport Chek's PDP carries two `ld+json` blocks and both are
site navigation — the price is a client-side call, which changes the whole
design.

**5. 🔴 What identifier does the RECEIPT print, and does it address the
catalogue?** The single most expensive question on this list, and the easiest to
assume. Take a real identifier off a real receipt and look it up:

| Store | Receipt prints | Catalogue uses | Resolves? |
| --- | --- | --- | --- |
| Best Buy | 7-8 digit SKU | the same SKU | yes |
| A&F | product name | an 8-digit id + a slug | **no** — `slug_unknown` |
| Sport Chek | 12-digit **UPC** | a 9-digit **SKU code** | **no** — `resultCount: 0` |

Two of three do not resolve. An adapter that cannot address the products your
users actually bought is inert no matter how correct it is, and that has to be
known before it is written, not after.

**6. What is the claim gate?** Whatever separates a price the shopper can claim
from one they cannot. **Every retailer has one and it is never optional.**

- Best Buy: `isMarketplace` — it does not price-adjust third-party sellers.
- Sport Chek: the published policy refuses closeout, liquidation, demo, flash
  sales and special pricing events — and the catalogue flags them as `badges`.

Read the retailer's own published policy page and list every exclusion. Then
check how common it is: Best Buy's sitemap is dominated by marketplace
accessories, and the very first Sport Chek product probed was `CLEARANCE`. **The
gate is usually the common case, not an edge case.**

> **A plausible wrong number is worse than a visible gap, because the user acts
> on it.** That sentence is the reason for most of the rules in this document.

### 0.4 Two more questions, because they are on the money path

- **Is the price national, or store-scoped?** Best Buy publishes one national
  price, which is what the reserved `NATIONAL` province exists for. Sport Chek
  takes a `storeId` on every call and the site picks a default store. Getting
  this wrong means `priceDropRepo.findNotifiable` — **the query that charges
  commission** — matches the wrong buyers.
- **Does the retailer's own policy admit a WEBSITE price as evidence?** Sport
  Chek's says price-matching "applies only to retail store locations, not to
  online orders". If a web price cannot support an in-store claim, a feed built
  on it cannot charge commission. That is a product decision; surface it.

---

## 1. Detection — make the store reachable

`src/services/receiptParsingShared.js` → `detectStore`.

> 🔴 **2026-10-28 — `detectStore` is Costco's and is never taught another store.**
> Maxim: *"Costco should never share any code with other stores that if modified
> can have even the smallest risk of impact on costco receipt."* The two
> detection fixes below (§1.1 black hole, §1.2 strong/weak) were made on
> `development` INSIDE `detectStore`, and were taken back out when that work
> reached `main`; `receiptParsingShared.js` is byte-identical to `main` and frozen
> (§6.1). A store the shared detector files elsewhere **claims its own receipt**
> instead: export `claims<Store>Receipt(text)` from the store's parser (its own
> evidence only — the banner's name, never a shared loyalty footer) and register
> it in `STORE_CLAIMS` / `LAB_STORE_CLAIMS` in `src/services/receiptParsers/index.js`.
> `claimDetectedStore` runs after `detectStore`, returns a Costco detection
> untouched, and follows the parser lanes. Sport Chek is the worked example.

Five strategies in order: vendor-name keyword, pattern match, phone, vendor
metadata, receipt keyword. Nothing downstream runs until this returns the store.

### 1.1 Confirm the store is in `STORE_DETECTION_PATTERNS` — and reachable

Most of the 20 launch retailers already have patterns. Having one is not the
same as being detectable:

**🔴 Pattern matching is first-match-wins over an ordered array, and a pattern
whose id has no `STORES` record used to return `null` and END THE SCAN.** 14 of
the 20 ids have no store record. Each was a black hole that swallowed detection
for any receipt mentioning it, including receipts of stores we *do* support.
Fixed 2026-09-11: a pass now returns the first match that RESOLVES.

### 1.2 🔴 Check the store's corporate family before trusting a pattern

**A retailer that shares a loyalty programme with a sibling banner will be
mis-detected as that sibling**, because the shared vocabulary prints on every
receipt in the family.

Sport Chek, Mark's, Atmosphere, Sports Experts, PartSource and Pro Hockey Life
are all Canadian Tire Corporation banners. Every Sport Chek receipt prints
"Triangle Rewards", "CT Money" and the words "Canadian Tire" — so
`/canadian\s*tire/i` (index 5) beat `/sport\s*che[ck]k?/i` (index 16) on every
one of them.

The mechanism: patterns are now tagged **strong** or **weak**.

```js
{ id: "canadiantire", patterns: [], weakPatterns: [/canadian\s*tire/i, /triangle\s*(rewards|mastercard|id)/i, /ct\s*money/i], … }
```

- **strong** — the retailer named itself, or printed something only it prints.
- **weak** — a programme or parent-company token shared across banners.

A weak match is consulted only when no strong pattern matched anything. When you
add a store, ask: *what does this receipt print that belongs to a PARENT or a
PROGRAMME rather than to this banner?* Put that in `weakPatterns`.

Known families to check: **Canadian Tire Corp** (above) · **Best Buy / The
Source** · **Gap / Old Navy / Banana Republic** · **Bass Pro / Cabela's** ·
**Sleep Country / Dormez-Vous** · **Rona / Réno-Dépôt** · **Costco / Costco
Business Centre**.

### 1.3 The other things `detectStore` touches

- **`getStoreByKeyword`** (strategies 1 and 5) is a plain `includes()` over
  `receiptKeywords`, scanning `STORES` in array order. A keyword that is a
  substring of another store's text will win by position.
- **The store number is read by the store's OWN function** (since 2026-10-28:
  `extractBestBuyStoreNumber`, `extractSportChekStoreNumber`) — never a new
  branch in the shared `extractWarehouseId`, which is Costco's path.
  **Require a second field as proof**: Best Buy takes `S-627 R-48` (the register
  pairs with it) because a bare `S-###` also matches a unit in a shipping
  address; Sport Chek takes `STR 330 REG 106` for the same reason — a street
  address sits four lines above it.
- **A refund reprints the ORIGINAL transaction's store and date.** Prefer this
  transaction's own trailer; an item returned at a different branch than it was
  bought at is otherwise filed under the wrong store.
- **`detectPurchaseType`** has per-store heuristics. An in-store register header
  must beat a delivery mention: a TV bought in store and delivered later is
  still an in-store purchase, and misclassifying it sends the user to the wrong
  claim process.

---

## 2. The store record — five declarations of one fact

This is the shape that gets three of five right. Best Buy's promotion touched
all of them and left the most important one off for eight days.

| # | Where | What |
| --- | --- | --- |
| 1 | `src/constants/stores.js` | the `STORES` entry — `adjustmentDays`, `policyUrl`, `policyNote`, `claimSteps`, `priceCheckUrl`, `receiptKeywords`, **en + fr for every text field**. Bump `BUNDLED_UPDATED_AT`. |
| 2 | `backend/data/policies.json` | generated: `node backend/scripts/regenerate-policies-json.mjs` |
| 3 | `backend/db/deploy/store-content-sync.sql` | generated: `npm run db:sync-store-content` (from the repo's `backend/`) |
| 4 | `src/components/Icons.js` | the store's badge — label, background, foreground |
| 5 | `src/services/emailSyncService.js` | sender domains + keywords, if the store emails receipts |

Then commit both generated files. Never hand-edit 2 or 3.

### 2.1 🔴 The go-live switch is a DATABASE row, and it is applied by hand

`applyRemoteStores` replaces the bundled array with the DB payload **on every
launch**, so bumping `stores.js` changes the offline fallback only. A promoted
binary still shows the store disabled until:

```bash
psql "$DATABASE_URL" -f backend/db/deploy/store-content-sync.sql
```

is run against each database. Best Buy sat "promoted" and switched off for eight
days because that file was hand-maintained, generated by nothing and tested by
nothing. It is now generated and pinned by
`backend/tests/storeContentSync.test.js`.

That sequencing is a feature: the binary can ship and be device-tested before a
single user sees the store.

### 2.2 🔴 A locked store has more than one way in — and the camera is not the only one

**Added 2026-11-09, because a locked store was "scanned" by a shopper without
a single scan.** `isStoreEnabled` was enforced in exactly one place, the scan
screen. The **mailbox import** (`emailSyncService`) builds receipts straight
from `STORE_EMAIL_PATTERNS`, and on 3.6.0 it filed pickup notices from Home
Depot, Rona, Sport Chek and Best Buy, all locked, as receipts. Each had the
email's subject as its one item and no photo. `POST /api/receipts` accepted
them because it accepted any store code. Bugs_Common_Fixes #368.

So for any store that is not open yet:

- **Every entry path asks `isStoreEnabled`**: the scan, the offline receipt
  queue, and the mailbox import (`emailImportRefusal`). A new path (share
  sheet, PDF import, …) gets the same question on day one.
- **The server asks too.** `POST /api/receipts` refuses a new receipt under a
  store that is not open to everyone for a non-admin (`422
  STORE_NOT_AVAILABLE`, `storeAvailability.mayFileReceipt`). The app's gate is
  a convenience; the server's is the guarantee, because old builds keep their
  JS forever.
- **A store's email domains are a commitment.** Adding a store to
  `STORE_EMAIL_PATTERNS` makes its emails importable the day it opens. Notices
  with no priced line are never receipts (`no_items`).

### 2.3 Refused scans of a locked store are held for the admin

A camera scan of a store that is not open is refused before review, free, and
the shopper is told nothing more (Maxim, 2026-11-09). The scan is also
reported silently (`unsupportedStoreScanReport` →
`POST /api/receipts/unsupported-store-scans`, table `unsupported_store_scans`)
and listed, with its photo, in **Admin · Receipt reading › Unsupported stores**.
The admin can dismiss it or flag the account. Rows are kept 90 days with the
OCR captures.

**That list is where a new store's first real corpus comes from.** Every
held row points at an OCR capture (the photo plus Vision's verbatim response).
The capture is unlinked, because no receipt was saved, and
`scripts/exportOcrCaptures.js` already exports unlinked captures
(`unlinked__c<id>`). It writes them into Costco's `prod-captures/` tree, so
**move the store's captures into its own fixture tree (§3) before writing a
test against them**; otherwise they join Costco's realocr corpus. Look there
before asking anyone for receipts.

---

## 3. The corpus — real receipts, or it does not count

> The Best Buy receipt parser passed **1,070 synthetic tests** and then got
> **all nine real receipts wrong**. Every order PDF extracted zero items.
> Synthetic payloads prove the rules; only captures prove the rules apply.

1. **Its own fixture tree**: `__tests__/fixtures/receipts-<store>/`. One store,
   one tree — sharing one would pull the new receipts into another store's
   realocr expectations.
2. **Register that tree in BOTH scripts** — `scripts/captureReceiptOcr.js` and
   `scripts/scrubReceiptFixtures.js`. Only registering the first leaves the
   corpus outside the PII re-scrub, which is how a capture ends up committed
   carrying something a newer rule would have caught.
3. **Add the `.gitignore` lines** for `*.jpg/jpeg/png/pdf` under that tree. The
   sources stay local; only the captured OCR is committed.
4. **`npm run capture:receipts`** — one Vision `DOCUMENT_TEXT_DETECTION` call
   per file, PII-scrubbed, frozen as `<name>.vision.json`. Needs
   `GOOGLE_VISION_API_KEY` in the environment or `backend/.env`.
5. **`npm run scrub:receipts`** — a dry run over the whole corpus; non-zero if
   anything still holds PII. `-- --write receipts-<store>` scopes a write.

### 3.1 🔴 A PDF's text layer is NOT the fixture

An eReceipt PDF has a clean text layer and it is tempting to test against it.
**The app never sees it.** It sends the PDF to Vision and parses Vision's OCR,
which streams a fixed-width or two-column document in an order belonging to no
column. That gap is precisely what made Best Buy's synthetic suite worthless.

If no Vision key is available, you can still write the rules suite against the
text — but say so in the realocr suite, keep the corpus count visible, and do
not treat the parser as validated.

---

## 4. The parser

`src/services/<store>ReceiptParser.js`, registered in
`src/services/receiptParsers/index.js`.

> **Read `Technical/Receipt_Parser_Specification.md` first (draft of 2026-11-14, waiting for Maxim's approval).**
> It is the build specification for a store parser: the thirteen stages, the robustness rules, the files, the
> corpus of receipts × captures and the promotion bar. Where it and this section disagree, it is the newer one;
> §4.2 below is the open point (its decision 1).

### 4.1 The contract

```js
parse(rawText: string, annotation: {words: [...]} | null) => result
```

`annotation` is Vision word geometry for image/PDF scans, `null` for pasted
text. A parser that does not use geometry ignores it.

The result carries everything `parseReceiptEngine` stamps, plus:

| field | meaning |
| --- | --- |
| `receiptKind` | `warehouse` · `in_store` · `online` · `gas` · `refund` · `unreadable` |
| `trackable` | false when nothing on it can be price-watched |
| `rejected` | true when recognized and deliberately NOT extracted |

**A parser must never throw on unrecognizable text.** Return a result with no
items; the scan pipeline decides what an empty parse means.

### 4.2 Build on the engine; never fork it

> **Under review (2026-11-14).** Best Buy was built this way and its in-store parser read 1 production capture of
> 6: the engine takes any row ending in an amount as a product, and it is frozen for Costco, so the store's file
> can only hide rows from it. The specification proposes the store's own row grammar over a kit shared by
> non-Costco stores (`Receipt_Parser_Specification.md` §5, §9 decision 1). Until Maxim decides, this section
> stands for parsers already built on the engine.

Reuse `parseReceiptEngine` with the `reshapeLines` and `handleDiscountLine`
hooks. Do not re-implement item extraction.

**🔴 Never teach a shared extractor a new store's vocabulary.** `extractDate`,
`extractWarehouseId`, `extractPrintedTotal` and `extractTax` are **Costco's live
code path**, pinned by a ~55-fixture corpus and a per-file coverage floor.
Editing one is a Costco change wearing another store's label. Both Best Buy and
Sport Chek re-derive their header fields locally instead; the duplication is the
cheaper trade. Where the shared extractor genuinely cannot read a layout,
**rewrite the store's own text into a form it already understands** — Best Buy
renames "Product Total" to a subtotal alias; Sport Chek collapses its split tax
rows into one `TAX <sum>` line.

### 4.3 The trap list

Every one of these cost a real defect. Check each against your receipts.

**Identifier width is load-bearing.** Anchor on the retailer's real SKU width and
nothing else. Best Buy is `[1-9]\d{6,7}` — the leading non-zero removes
zero-padded counters, and an 8-digit `YYYYMMDD` stamp is excluded separately.
Sport Chek is 12-13 (UPC-A/EAN-13) because the same page prints a 21-digit
receipt barcode, a 16-digit survey code, a 9-digit tax number and an 8-digit
terminal number. **An item watched under a number no product has is invisible
until the price drops and no alert fires.**

**Any row that ends in an amount is a candidate product.** Sport Chek's
`Qty: 1 Price: $524.97` is not in `SKIP_EXACT`, so it became a second item and
doubled a $524.97 basket. So did Best Buy's `You Save $10.00`. Consume the
rows that belong to an item; never leave one to the ordinary rules.

**Tax labels the engine cannot see.** `TAX_LABEL_WORD_RE` needs a word boundary
before `hst`. Sport Chek prints `ONFedHST 5.000% $26.25` — no boundary, so it was
neither tax nor a summary line, it was a $26.25 product. Check that your store's
tax rows are actually recognized, and that split rows are **summed**.

**Refund sign conventions differ per store, and there are at least three.**
Costco uses a TRAILING minus (`179.98-`). Sport Chek uses a LEADING one
(`-$524.97`) while its `Price:` field stays POSITIVE and only `Qty:` goes
negative. `refundToPurchaseText` handles Costco's; anything else needs the
store's own `preprocess`, chained through the same hook.

**Decorative rules can be read as a minus sign.** A row of hyphens directly
beneath `Total $593.22` satisfies `isRefundText`'s trailing-minus check, and
**every Sport Chek purchase was classified as a refund** — amounts negated,
`trackable: false`, silently unwatchable. `cleanReceiptOcr` strips these upstream,
so the live pipeline hid it. Do not let a classification this consequential rest
on an upstream pass having run.

**Dates: prefer a LABELLED one, and cut the blocks that are not yours.**
Receipts print delivery dates, shipment dates and — on a return — the ORIGINAL
purchase date. Taking the first parseable date mis-dates the adjustment window,
which silently shortens what the user is owed.

**Service and fee lines are visible but never tracked.** Protection plans,
installation, delivery, memberships, eco fees. There is no shelf price for a
2-year plan, and a `price_point` from one is permanent noise. Mark them
`ignored: true`; do not drop them (the user paid for them).

**Discount sub-rows: check the receipt's own arithmetic.** If `regular − savings`
already equals the printed line price, the discount is already applied and
netting it again shows a price the user never paid and would try to claim on.

**Detection can fail inside the parser too.** If the only text naming the banner
is a footer URL, a cropped photo leaves no evidence. The dispatcher already
resolved the store to choose your parser — fall back to that rather than
re-deriving `null`.

### 4.4 🔴 Declare your store's confidence signals — the scorer is store-gated

**This section was missing, and a store shipped, was hardened and was audited
without it. Added 2026-09-13.**

`computeParseConfidence` decides whether the scan runs its **second pass** —
more parse strategies, then a high-resolution re-OCR, each adopted only on a
strict improvement. Exactly `1.0` means "nothing here can be improved", so a
parse that scores 1.0 is never looked at again.

Most of its signals are store-agnostic (totals reconcile, printed total, zero
prices, placeholder names, a missing date). **The ones that matter most to a new
store are not.** Costco's block is gated on a literal `storeId === "costco"`, so
a new store inherits **none** of it and scores full marks on everything that
block asks.

Best Buy lived with the consequence for weeks: a receipt whose OCR lost **every**
SKU scored `{ confidence: 1, signals: [] }`. The SKU is what makes a line
price-watchable — the nightly scan selects on `p.sku ~ '^[0-9]{7,8}$'` — so those
lines were never quoted, never dropped and never earned a claim, and the one
mechanism that could have recovered them was told to stand down. Bugs #248.

**So: ask what a lost identifier does to YOUR store, and declare it.**

```js
// src/services/<store>ReceiptParser.js
export function <store>TrackabilitySignals(parsed) { … }  // → [{name, cost}]
// stamped on the result at the parser's single exit point:
result.parserSignals = <store>TrackabilitySignals(result);
```

The registry's **`scoreParse`** (`src/services/receiptParsers/index.js`) applies
whatever a parser declares, on top of `computeParseConfidence`. Since 2026-10-28
the loop lives there, not in the shared scorer (which is Costco's and frozen):
`scoreParse` returns `computeParseConfidence`'s answer untouched for a Costco
result, a rejected receipt or a parser that declared nothing. The pipeline
(`receiptParser.js`) calls `scoreParse`. It is a **mechanism**, not a shared
rule, and that is deliberate:

> **Never join another store's gate. Declare your own.** Every store prints a
> different receipt, so the rule differs on every term — the identifier, the
> denominator, and whether a store-number signal exists at all:
>
> | | identifier | denominator | store number |
> | --- | --- | --- | --- |
> | Costco | item number | every item | warehouse number, its own signal |
> | Best Buy | 7–8 digit SKU, non-zero-padded | **trackable lines only** | none |
> | Sport Chek | 12–13 digit UPC — does not address the catalogue | — | `STR n REG n` |
>
> Widening `storeId === "costco"` to a set would make one rule correct for at
> most one of them, and touching Costco's rule at all needs Maxim's confirmation
> (§4.2). Costco stamps no `parserSignals` and its block stays byte-identical.

**The denominator is where this gets store-specific, so think about it.** Best
Buy's service lines (Geek Squad, protection plans, memberships) **carry SKUs**
and are never price-watched, so counting them inflates coverage — four plans
plus one television whose SKU was lost scores 80% and stays silent while the only
claimable line is unwatchable. Best Buy therefore measures **trackable lines
only**. Ask what your store's equivalent is before copying a threshold.

**And check that your assertion is not vacuous.** `expect(confidence).toBe(1)`
passed for all nine Best Buy captures the entire time the signal could not fire
for that store. A confidence assertion is only evidence if you have also proven
the signal CAN fire — write the negative case.

---

## 5. The lab lane — where an unfinished parser lives

> **Standing rule since 2026-10-28: a FINISHED store ships in production builds,
> admin-only.** Maxim: *"ship it in the next versions in production it wont be
> available yet for users, but i can test it live in production as an admin. this
> will be always the rule for any future store so i can test everything before
> enabling it for the users."* So the lane is for a parser still under
> construction; once it meets §5.1 it moves to `STORE_PARSERS` **and** its id goes
> into **`ADMIN_PREVIEW_STORES`** (`src/constants/stores.js`), with `enabled: false`
> kept in the bundle and the DB. Admin accounts (the server's `isAdmin`, cached by
> `purchaseService.setIsAdmin`) can pick and scan it in a store build; shoppers see
> "Coming soon"; the Stores tab badges it "Admins only". Opening it to shoppers is
> the `stores.enabled` row (§2.1), Maxim's call, done as data — no new binary.
> The store's price-feed switch (e.g. `BESTBUY_SCAN_ENABLED`) defaults OFF and is
> turned on where the admin wants to test the feed.
> Pinned by `__tests__/adminPreviewStores.test.js` (fail-closed; an admin opens only
> the held stores) and `bestBuyStorePromotion.test.js` (every held store has a
> production parser).
>
> **Since 2026-11-06 (`main-test-features`, migration 0045) the switch is Admin · Stores**, for any store:
> *Coming soon* / *Admins only* / *Everyone* (`stores.enabled` + `stores.admin_preview`, served as `adminPreview`).
> `ADMIN_PREVIEW_STORES` is now only the bundled fallback for a record without the field; a new store sets
> `adminPreview: true` on its bundled record. `store-content-sync.sql` writes availability on INSERT only, so a
> content sync never undoes the desk. Details: `Technical/BestBuy/Launch_Readiness_2026-11-06.md` §3.

**A store parser under construction produces WRONG NUMBERS on a real receipt,
and a wrong total is worse than "not supported yet" because the user acts on
it.**

Two halves, and they must move together:

| Half | File |
| --- | --- |
| the parser | `LAB_STORE_PARSERS` in `src/services/receiptParsers/index.js` |
| the picker | `LAB_ONLY_STORES` in `src/constants/stores.js` |

`__tests__/bestBuyStorePromotion.test.js` pins that they name the same ids. Both
files used to carry a comment saying they had to agree, and the comment was the
entire enforcement.

### 5.1 The promotion bar

Moving a store out of the lane is **not "the tests are green"**. It is:

> **"The ways this could be wrong have been looked for on purpose."**

Best Buy was promoted on nine real captures *plus* a hardening pass that found
four defects the corpus itself never hit. Ask, concretely: what does a
multi-item basket look like? A discounted line? A Quebec receipt? An online
order? A return? If you cannot answer from real receipts, it stays on the lane.

Promotion off the lane (since 2026-10-28) touches: `STORE_PARSERS` ←
`LAB_STORE_PARSERS` (**moved**, not copied), the id moved from `LAB_ONLY_STORES`
to `ADMIN_PREVIEW_STORES`, `enabled` **stays false**. Opening to shoppers later is
only the DB row (§2.1) — plus `enabled: true` in the bundle and the two generated
files in the next build, so the offline fallback agrees.

---

## 6. Tests

| Suite | Pins |
| --- | --- |
| `__tests__/<store>ReceiptParser.test.js` | the rules, one assertion per trap, written against real receipt text |
| `__tests__/<store>ReceiptParser.realocr.test.js` | the captures, with per-receipt ground truth read off the paper |
| `__tests__/receiptParserRegistry.test.js` | dispatch, generic fallback, lane gating, the Costco parity replay |
| `__tests__/bestBuyStorePromotion.test.js` | the two lane halves agree; policies.json matches stores.js |
| `backend/tests/storePriceAdapters.test.js` | the adapter contract |
| `backend/tests/<store>Catalog.test.js` | the adapter's rules **and a replay of the real captures** |
| `backend/tests/storeContentSync.test.js` | the generated SQL is current |

**Pin ground truth including its nulls.** A store number invented out of a
shipping address is worse than none.

### 6.1 🔴 The Costco freeze will fire, and there is a protocol

`__tests__/costcoPathImmutability.test.js` hashes the Costco path *and the suites
that guard it*, including `receiptParserRegistry.test.js` — which every new store
must edit, because its inventory assertions are literal lists.

There is no "just re-pin it" path. Re-pin **one line**, in the same commit,
with a comment saying what moved and the evidence that Costco did not: the
Costco realocr suite, the golden snapshot and the other hashes passing in the
same run. Never refresh the whole table — a table refresh is indistinguishable
from an accident.

Since 2026-10-28 `src/services/receiptParsingShared.js` and
`src/services/receiptGeometry.js` **are** in the frozen set (Maxim: Costco shares
no code a non-Costco change could reach it through). A new store never edits
them: its rules go in its own parser and the registry (§1, §4.4). The hashes are
taken over LF-normalised content, because `main` has no `eol=lf`
`.gitattributes` and a Windows checkout holds CRLF.

---

## 7. The price adapter

`backend/lib/<store>Catalog.js`, registered in
`backend/services/storePriceAdapters.js`.

```js
fetchQuote(sku, { fetchImpl, timeoutMs })  => Promise<Quote | Rejection>
fetchQuotes(skus, { fetchImpl, paceMs })   => Promise<Array<Quote|Rejection>>

Quote:     { sku, price, regularPrice, isOnSale, validUntil, isClearance,
             sellerName, currency }
Rejection: { sku, rejected: "<reason>", detail? }
```

Three rules, each learned expensively:

1. **Never throw.** A malformed payload, a 404, a timeout — all become a
   Rejection. An adapter that throws takes down the whole night's run. *Watch
   `for…of` over a field that might not be an array: `x || []` passes a truthy
   scalar straight into `is not iterable`.*
2. **A rejection is data.** Every reason distinct and counted. "Silently
   returned nothing" is how an upstream change hides for a month. **Name the
   reason after the truth**: `upc_not_addressable` says something actionable
   that a silent miss does not.
3. **Unit prices in the store's own currency.** No tax, fees or shipping.
   (Best Buy's provincial `ehf` is a fee, not the price.)

Then:

- **Injectable `fetchImpl`**, always — it is what makes the adapter testable.
- **The claim gate goes in BEFORE the price is read.** An excluded item has a
  price and it is not claimable; that combination must never become a quote.
- **Never free-text match.** `q=diamondback motown` returns 100 results and three
  plausible bikes. Resolve by code or reject.
- **Credentials belong to the retailer.** If the front end sends an API key, read
  it from the page at run start with an env override; never commit it and never
  ask the secret scanner for an exemption.
- **Capture real responses, commit them with a README, and replay them in the
  suite.**
- **Add the store to `hasDbPriceFeed` LAST** — only once the probe returns real
  quotes. `/api/check-price`'s `price_points` branch returns `null` rather than
  falling through to a live scrape, so listing a store with no feed turns a
  working price into "no price". Abercrombie and Sport Chek are both deliberately
  absent.
- **Write a probe script** (`npm run <store>:probe`) that goes through
  `resolvePriceAdapter`, so what it prints is what the JOB would have seen. Lead
  its default list with the case you expect to FAIL — a probe that lists only
  happy-path codes reports a healthy feed for a store it cannot address.

---

## 8. Go-live for the feed

Four independent things must be true, they are declared in four different
places, and **every one of them has been wrong at some point**:

| Condition | Where |
| --- | --- |
| the adapter is in this build | `PRICE_ADAPTERS` |
| `USE_DB` | the job writes `price_points` |
| the ops flag is on | `app_config`, **which outranks `backend/config/defaults.js`** |
| `/api/check-price` reads it back | `hasDbPriceFeed` |

`backend/lib/priceFeedHealth.js` reports the **conjunction** via `/health`, and
`SCHEDULED_PRICE_FEEDS` is where a store's flag is registered. Reported, never
enforced: a paused feed degrades a feature, it does not make the service
unhealthy.

🔴 **`app_config` silently wins over a code default.** Best Buy's
`BESTBUY_SCAN_ENABLED` default was flipped to `true` in code while an explicit
`false` row written days earlier sat in both databases — so the default never
applied anywhere, and nobody knew for eight days. **Query the table.**

🔴 **"Admins only" does not turn the feed on.** Best Buy went admin-only in
production on 2026-10-28, but `BESTBUY_SCAN_ENABLED` stayed `false` in prod's
`app_config` (row from 2026-09-01). On 2026-11-18 Maxim scanned a Samsung 85" TV
($3,699.99) that Best Buy sold for $2,848.97, and nothing happened: the feed had
never fetched one Best Buy price in production. An admin test of a store's drops
needs the feed's flag on in the database the admin uses. Say which way it is in
the PR, and query it, do not read `defaults.js`.

🔴 **The drop sweep's rules were written for Costco. Check every one against
your store's prices.** Costco's price endings mean things (`.97` clearance, held
at one warehouse until an admin rules). Until 2026-11-18 the `.97` test
(`priceDropRepo.CLEARANCE_ENDING`) ran on every store's rows, so Best Buy's own
verified API price of $2,848.97 was read as an unconfirmed Costco clearance and
the $851 drop could never reach the queue. A Costco convention lives in
`backend/services/savings/costcoPriceRules.js`, and the stores it applies to are
one list there (`PRICE_CODE_STORES`, SQL twin `CLEARANCE_ENDING`). Before a feed
goes on, push one real feed price through `findNotifiable` (the chain test,
`bestBuyFeedChainDb.test.js`), including a price that ends in an ending Costco
gives a meaning to.

Also owed before a feed is turned on in **production**:

- **The store pages:** `Publishing-Compliance/REVIEWER_NOTES.md` (notes of both stores), `App_Store_Listing_Copy.md` and
  `Play_Store_Listing_Copy.md` name the stores a shopper can scan. Add the new one in every language, and only once a
  shopper can use it. Then render `PriceBack_App_Review_Guide.pdf` again: `python
  Publishing-Compliance/tools/make_reviewer_guide.py` (it is a copy for us; since 4.3.0 it is not attached at Apple).
- A **PIA** (Quebec Law 25 §3.3) for the new ingestion pipeline.
- **Verify Railway's egress reaches the host.** A laptop is not proof — and
  neither is curl (§0.3 step 3).

---

## 9. Labels

Every user-visible string in **every** language the app supports, in the same
edit. A store's `policyNote`, `claimSteps` and `category` are rendered by the
claim assistant: a store enabled with a missing French policy is a broken screen
in French, and nothing else in the suite would notice.
`npm run i18n:check` fails the build on drift.

### 9.1 🔴 An enabled store is on the websites too

**Standing rule (Maxim, 2026-12-03): once a new store is enabled, it is always added to the website.** A store
that goes live in the app goes live on the public sites in the same rollout, never "later":

- **priceback.ca** (`Priceback-Website`): the home page's supported stores, the store spaces, the FAQ and guarantee
  wording that name stores, EN + FR, and `sitemap.xml` when a page is added.
- **app.priceback.ca** (`Priceback-Prices`): the store's official prices once its price feed is live (§7–§8),
  through the same `/api/public/*` handlers as the app (official prices only, no shopper data). A store with no
  price feed is still named on priceback.ca; say there that its prices are not tracked yet.

The go-live PR links the website PRs; the store is not "done" until both are merged and deployed.

---

## 10. Verification

```bash
npm test                       # mobile — jest, no database
npm run i18n:check
npm run scrub:receipts         # the new corpus is clean
cd backend && node --test tests/<the files in your blast radius>
```

Work out the blast radius rather than guessing: `grep -rl "<module>" backend/`
gives every importer. **Never dispatch GitHub Actions** — `main` only, on
Maxim's explicit request.

### 10.1 🔴 `node --test` does not load `.env` — DB-gated suites skip and print GREEN

**Added 2026-09-13, because the command recommended directly above is the one
that hides the answer.**

82 backend test files gate every test on `HAS_DB`:

```js
const HAS_DB = !!process.env.DATABASE_URL;
test("…", { skip: !HAS_DB }, async () => { … });
```

`DATABASE_URL` is loaded from `backend/.env` by **`scripts/run-suite.js`** — the
`npm test` wrapper — and by nothing else. Run a file directly and the variable is
absent, so **every** test in it skips and node reports:

```
ℹ pass 0
ℹ fail 0
ℹ skipped 10        ← the entire file
```

…and exits **0**. Nothing is red. 50+ of those files are gated end to end, so
"I ran the blast radius and it was green" can mean "I ran nothing at all".

`jobs/bestBuyPriceRefresh.js` — the job that decides which Best Buy prices get
written — sat at **45.59% of statements and 0% of functions** for this reason,
on every branch other than `main`.

**What to do:**

```bash
# load the env the wrapper would have loaded
cd backend && DOTENV_CONFIG_PATH=.env node -r dotenv/config --test tests/<file>.test.js

# and ALWAYS read the skipped count, not just the exit code
… | grep -E "^ℹ (pass|fail|skipped)"
```

**Better still, split the suite.** A job's SQL genuinely needs Postgres; its
decisions do not. `tests/pruneJobs.test.js` and
`tests/bestBuyPriceRefreshOffline.test.js` test `jobs/*` with **no database** by
installing stubs into `require.cache` before requiring the job — no production
seam, no `deps` parameter on a money path, and the suite runs in 300 ms on any
branch. A new store's refresh job should ship with both halves.

> A skipped test and a passing test exit the same way. When a suite's whole point
> is a DB, "green" is not the signal — `skipped` is.

---

## 11. The completion checklist

Copy this into the PR and tick it.

```
FEASIBILITY
[ ] Task_Log entry appended
[ ] robots.txt read and quoted into the store's doc
[ ] probed with a COMPLETE browser header set
[ ] probed from NODE, not only curl
[ ] is the price in the HTML, or a client-side call?
[ ] receipt identifier vs catalogue identifier — does it resolve?
[ ] claim gate identified from the retailer's published policy
[ ] price national or store-scoped?
[ ] does the policy admit a website price as evidence?

DETECTION
[ ] STORE_DETECTION_PATTERNS entry exists and is REACHABLE
[ ] corporate-family / shared-loyalty tokens marked weakPatterns
[ ] extractWarehouseId branch, with a second field as proof
[ ] refund reprints of the original store/date handled
[ ] detectPurchaseType heuristic if the store has two formats
[ ] every entry path (scan, offline queue, mailbox import, any new one) asks
    isStoreEnabled; the server's 422 STORE_NOT_AVAILABLE still holds (§2.2)
[ ] the Unsupported stores list checked for real captures of this store (§2.3)

STORE RECORD (five, and they must agree)
[ ] stores.js + BUNDLED_UPDATED_AT
[ ] regenerate-policies-json.mjs
[ ] db:sync-store-content
[ ] Icons.js
[ ] emailSyncService.js

CORPUS
[ ] own fixture tree
[ ] registered in captureReceiptOcr.js AND scrubReceiptFixtures.js
[ ] .gitignore lines
[ ] capture:receipts run
[ ] scrub:receipts clean

PARSER
[ ] built on parseReceiptEngine + hooks; no shared extractor edited
[ ] identifier width anchored; competing digit runs enumerated
[ ] every amount-terminated row accounted for
[ ] tax rows recognized (and split rows summed)
[ ] refund sign convention handled
[ ] decorative rules stripped before any sign is read
[ ] labelled purchase date; foreign date blocks cut
[ ] service/fee lines ignored:true but visible
[ ] never throws on junk
[ ] confidence signals DECLARED via parserSignals (§4.4) — the scorer is
    store-gated and a new store inherits none of Costco's
[ ] the negative case is written (proof the signal CAN fire)

GROUND RULES (Receipt_Ground_Rules.md)
[ ] no figure comparison written in the parser, a screen or a route: G1 … G5
    come from shared/receiptGroundRules.js, paper checks from receiptChecks
[ ] if the store has its own totals reader, ONE entry in ESTABLISHERS
    (receiptPrintedTotalTrust.js) — never joined to another store's entry
[ ] the store's captures run in receiptGroundRules.corpus.test.js, green:
    no capture shown with impossible figures the paper does not establish
[ ] a total that cannot be placed is UNREAD, never the next bare amount

LANE
[ ] LAB_STORE_PARSERS + LAB_ONLY_STORES both updated
[ ] promotion bar stated honestly in the PR

TESTS
[ ] rules suite
[ ] realocr suite with ground truth (incl. nulls)
[ ] Costco freeze re-pinned ONE line, with evidence
[ ] full mobile suite + i18n green
[ ] backend blast radius run with .env LOADED - read the `skipped` count (§10.1)
[ ] the refresh job has an offline suite, not only a DB-gated one

ADAPTER (if there is one)
[ ] contract satisfied; never throws; rejections named after the truth
[ ] injectable fetchImpl
[ ] claim gate before the price read
[ ] no retailer credential committed
[ ] real captures committed + replayed + README
[ ] probe script, leading with the expected failure
[ ] hasDbPriceFeed — LAST, and only if it really quotes

GO-LIVE
[ ] app_config row checked in BOTH databases
[ ] the feed flag is ON in prod if the admin is to test drops there (§8)
[ ] no Costco price rule (costcoPriceRules: .97, .00/.88, …) applies to this
    store's rows; a real feed price, incl. one ending .97, reaches findNotifiable
[ ] store-content-sync.sql applied where intended
[ ] REVIEWER_NOTES + PIA if a new scraping source
[ ] regression risk stated explicitly

WEBSITES (§9.1)
[ ] priceback.ca names the store (home, store spaces, FAQ/guarantee), EN + FR
[ ] app.priceback.ca shows its official prices (or the store is said to be untracked)
[ ] website PRs merged and deployed with the go-live
```

---

## Appendix — what each store taught this document

| Store | The lesson |
| --- | --- |
| **Best Buy** | Synthetic tests are not evidence (1,070 passed, 9 real receipts failed). The go-live switch is a generated SQL file. `app_config` outranks a code default. |
| **Abercrombie** | A 403 may be header completeness, not a wall. Write down a measurement's vantage point — "non-Canadian egress" meant Egypt, and reading it loosely cost three days. |
| **Sport Chek** | A sibling banner's loyalty footer steals detection. A pattern id with no store record ends the scan. curl is not Node. The receipt's identifier may not address the catalogue at all. |
| **Best Buy, again** (2026-09-13) | The parse-confidence scorer is store-gated, so a new store scores FULL MARKS on every signal it does not name — a receipt that lost every SKU reported a perfect parse and suppressed the re-OCR that could have recovered it (Bugs #248). Declare your own signals; never join another store's gate. And `node --test` does not load `.env`, so a DB-gated suite skips its whole file and exits green — which is how that store's nightly job sat at 0% function coverage on every branch. |
| **Best Buy + Abercrombie, landing on `main`** (2026-10-28) | Two new standing rules: a finished store ships in every build **admin-only** (`ADMIN_PREVIEW_STORES`), and **Costco shares no code** a non-Costco change could reach it through — so store detection claims and parser signals live in the registry, and the shared parser is frozen by hash. Porting a month-old branch: `main` had moved the test-data markers, the Costco files and the claim-window model, so ported tests asserted September's behaviour. A bot wall can appear between two measurements: A&F served HTML to Node in September and a JavaScript "Client Challenge" in October, even from Canada. |
| **Best Buy, the admin's first production scan** (2026-11-14) | One receipt, six captures, one read. The format (slip or online order) hung on one exactly-read `S` in a shared detector; a denoise step that fails open let a damaged `SUBTOTAL` label through as a product; "reconciled" was true with no printed total read. The corpus held one capture of that receipt, and it passed. A corpus is receipts × captures, and a decision never rests on one glyph. → `Receipt_Parser_Specification.md`, `BestBuy/Receipt_Parser_Rebuild_Plan_2026-11-14.md`. |
| **Best Buy, the in-store slip rebuilt** (2026-11-15) | A store reader that returns its own `ignored` flag on every line switches off every later stamp that respects an explicit flag: the rebuilt slip reader would have watched eco fees and deposits as products. A rule the pipeline already owns (the fee rule) is handed to the store's reader, never re-written or skipped inside it. And a scorecard per capture (right / honest / wrong, bar: zero wrong) is what shows a rebuild is better, where a green suite on one capture did not. → `BestBuy/Receipt_Parser.md` §1.3, §1.4. |
| **Costco, the ground rules** (2026-11-15) | A receipt was shown as Subtotal $192.89 · Total $7.45: a total reader borrowed the next bare amount under a label-only TOTAL, and nothing anywhere asked whether a total can be below its lines. What any receipt must be (G1 … G5) is now one shared function every screen, check and reader calls, and a new store adds no comparison of its own: it declares how its paper establishes a total, and its captures enter the corpus test. → `Receipt_Ground_Rules.md`, RC-57. |
| **Home Depot, Rona, Sport Chek, Best Buy — while locked** (2026-11-09) | A locked store reached a shopper's list without a single scan: the mailbox import skipped `isStoreEnabled`, and the server accepted any store code. 12 junk receipts reached one account in one second; each item was an email subject. Every entry path asks, and the server refuses (§2.2). Refused scans are now held with their photo for the admin, and that hold is the first place to look for a new store's real corpus (§2.3). |
| **Best Buy, the admin's first drop that never came** (2026-11-18) | Two causes, both silent. The feed's flag was still `false` in prod's `app_config`, so the admin-only store had never been priced. Behind it, the drop sweep read Costco's `.97` clearance code on every store's rows, so Best Buy's own $2,848.97 for a TV bought at $3,699.99 would have been held as an unconfirmed clearance anyway. A Costco price convention is Costco's: one list (`costcoPriceRules.PRICE_CODE_STORES`), checked against every new store's real prices before its feed goes on (§8). |
