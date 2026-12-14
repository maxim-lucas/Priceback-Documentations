# Weekly catalogue harvest: official product names, misread item numbers fixed

Built 2026-10-26/27 (hotfix on `main`, branch `hotfix/catalog-harvest`). Backend migration
**0037**. Same style as the daily savings harvest (`Technical/Savings-Harvest.md`): sources in
the database, an hourly in-process tick, one run row per run, no extra service, no browser, no
OCR — **no extra cost**.

The ask: *"another cron script, same style as the savings one, using costco.ca, the Business
Centre and both Same-Day sites, to make sure all products are filled correctly in the database,
autofix the product names (English and French), fix the errored ones (banana / banane in the
product table with a different SKU misread from receipts), and feed the database with the full
product list of Costco nationwide in Canada, so the reference is always good when a receipt is
read: the parser checks the best match in the database and autofixes the SKU and the product
name if misread again. Weekly, Sunday at midnight, configurable."*

## What it does

| Source (`catalog_sources.code`) | What is read | Seeded schedule | Trust |
|---|---|---|---|
| `sameday_costco_catalog` | sameday.costco.ca: its **products sitemap** (8,394 products, 2026-10-26), each read through Same-Day's own `Items` query at one warehouse per province, then again in **French** | Sunday 00:00 | **1** |
| `sameday_business_centre_catalog` | the same on sameday.costcobusinesscentre.ca | Sunday 00:00 | 2 |
| `costco_ca_catalog` | costco.ca: its public **image sitemap** (15,505 pages; the photo is named after the item number for ~8,300 of them) and, capped per run (`config.maxPages`, 400), the public product pages in English and French | Sunday 00:00 | 10 |
| `costco_business_centre_catalog` | the same on costcobusinesscentre.ca (`maxPages` 200) | Sunday 00:00 | 11 |

Hours are America/Toronto. A source runs on `days_per_week` days spread from `start_day`
(0 = Monday … 6 = Sunday), at `start_hour` (+ `24 / runs_per_day`). The tick fires at minute 35
of every hour and runs every source whose latest slot has passed and that has not run since; a
slot missed while the process was down or busy (a redeploy at midnight, the savings tick still
reading Same-Day) is **caught up** within `config.catchUpHours` (default 24) — a weekly job must
not lose a week. It waits while the savings tick is running (one session on Same-Day at a time).

The first full Same-Day run on dev (2026-10-27): 8,155 items with a warehouse item number out of
8,394 (230 not carried by any of the 25 warehouses read, 9 without an item number), 8,133 with a
French name, 7,636 new products, 274 English names made official, 519 French names filled —
720 requests, 13 minutes.

### How each site is read

- **Same-Day** (`services/catalog/sources/samedayCatalogSource.js`): the products sitemap the
  site publishes for crawlers lists every product by Instacart id. `Items` reads 50 per call at
  one warehouse (`items_<location>-<productId>`); a product that warehouse does not carry is
  absent. Warehouses: one per province first (most warehouses first), then the next one per
  province, each reading only what is still missing, up to `config.maxLocations` (25) — regional
  items (Québec, BC) are found where they are sold. Then the guest session is switched to French
  with the storefront's own language switch (`AccountUpdateUserLocale { locale: "fr_CA" }`) and
  every found item is read again: its French name and size. Every item carries the WAREHOUSE
  item number (`retailerReferenceCodeString`).
- **costco.ca / costcobusinesscentre.ca** (`…/costcoWebCatalogSource.js`): public pages only.
  The image sitemap gives LISTINGS (this site sells that item number — the photo is named
  `<item>-894__1.avif` on costco.ca, `<item>-frca__1.avif` on the Business Centre; 8,276 of 15,505
  and 328 of 5,329 pages on 2026-10-27); a product page's JSON-LD gives the item number with its
  name. A page the sitemap still lists but Costco took down (404) is skipped, not a failure. Each language is asked for explicitly (`?langId=-24` /
  `-25`) and a name counts only in the language the page says it is in (`<html lang>`) — a cached
  page answered in French to an English request once (2026-10-26). A page is ~1.7 MB, so the
  reader stops at the JSON-LD (~20 % in). The item numbers PriceBack needs come first: products on
  receipts that Same-Day did not verify (`productCatalogRepo.wantedSkus`); the rest of the budget walks
  the sitemap in a different order each week, skipping what this source verified lately.
  Costco's internal APIs are deliberately not used.
- **Costco's sitemap servers disagree** (measured 2026-11-11 from a Canadian IP; Bugs_Common_Fixes
  #371). On costcobusinesscentre.ca the same URL gets a different server per request:
  `sitemap_lw_i_mod_001.xml` answered a 404 HTML page on 5–8 requests in 20, the index listed that
  file on only 11 of 20 answers, and the sitemap generation varied (5,641 / 2,004 / 5,277 pages in
  three reads). So **every sitemap GET is retried** after a 404, 5xx or timeout: 4 tries, 2/5/10 s
  apart, never after a 403/429. The image sitemaps list the same products (`i_001` the old
  `…product.N.html` URLs, which still resolve, and `i_mod_001` the `/p/-/…` ones), so a file that
  still fails is a `sitemap_failed` failure on a `partial` run, not a dead run. The number of item
  numbers listed per run therefore moves with the generation served (203–385 on the Business
  Centre); a listing stays fresh for `CATALOG_LISTING_FRESH_DAYS` (35), so a thin week un-lists
  nothing.

## What is stored

- **`catalog_items`** — one row per (source, product): English and French name, sizes, brand,
  photo, page, the source's own id, first/last run and time seen. `verified` = the names were read
  off the item's own data; an unverified row (a website listing) only says the item number is
  real, and is recorded only for products already on file — a listing never creates a product
  and never names one.
- **`products`** — every verified item number becomes a product, named in both languages
  (`display_name`, `display_name_fr`). An existing product **takes the official names** (the
  register shorthand "KS ORG PASTE" gives way to the catalogue's name) unless:
  - an admin saved its name on Admin · Product names (`products.name_locked_at`): then the harvest
    only fills an empty slot. `DELETE /api/admin/products/:id/name-lock` hands it back.
  - a MORE trusted source names it within `CATALOG_LISTING_FRESH_DAYS` (35): costco.ca never
    renames what Same-Day names.
  A French name equal to the English one is no French name, and a source's **placeholder** is no
  name at all: Same-Day lists item 1680367 (a windshield cover) in English as "Product" — kept, it
  became the name-only database fill's best match for every line saying "product" (seen in the
  test suite on dev, 2026-10-27). "Product", "Item", "Article", "Produit", "Unknown"… are refused at
  ingest, and a placeholder already stored on a product or listing gives way to the real name on the
  next run, locked name or not.
- **Run history**: `catalog_runs` — start/finish, status (`success`, `partial`, `failed`,
  `blocked`, `sanity_skipped`), locations read, items found, products new, names updated, French
  names filled, item numbers merged, photos uploaded, error, details (skipped items by reason,
  locations, the fix pass's merges and suspects). Kept 180 days (`RETENTION_CATALOG_RUNS_DAYS`).
- **Sanity floor**: a run that finds fewer than the source's `min_items` (Same-Day 2,000, Business
  Centre 300), or less than half its last good run, writes nothing — a layout change can never
  rename the catalogue.
- **Photos**: Same-Day product photos go to the R2 bucket by item number, once (the savings
  harvest's `productPhotos.uploadMissing`, `config.maxImages` 300 per run). No-op without R2 keys.

## Misread item numbers

A misread of a printed item number is **one edit away** from the real one: one digit changed,
dropped, added, or two neighbours swapped. Every decision is in `services/catalog/skuMatch.js`
(pure, unit-tested); the evidence, strongest first:

1. **The printed text.** A register prints the same short text for the same item every time, so a
   line whose text equals what receipts printed for a catalogue item one edit away is near-proof
   (`printedMatch`: equal once normalized, or one OCR slip on a text of ≥ 6 characters, two on
   ≥ 12 — **never in a size**: "KS WATER 24PK" and "KS WATER 40PK" are two items). Two candidates
   that printed the same text: no decision.
2. **The catalogue's name**, matched with the register's abbreviations in mind ("ORG" → organic,
   "CHKN" → chicken, "KS" → Kirkland Signature), English or French — only at ≥ 0.85, **0.2 ahead
   of every other candidate**, and at a price within 30 % of the candidate's usual price (an
   unknown price is not enough for this weaker evidence).
3. **The price**: a price far from the candidate's usual one rules it out, whatever the name says.

### On every receipt save (`lib/receiptCatalogMatch.js`)

Each line with a real item number that no catalogue lists within 35 days is checked: an alias
(a number already folded away, below) becomes the real number; otherwise the catalogue items one
edit away are candidates and the rules above pick one or none. A corrected line:
- files under the real product (the misread never becomes a product), priced and watched like any
  line read right;
- keeps the number read: **`receipt_items.sku_read`**; the receipt desk shows *"Item number
  corrected · the scan read …"*;
- keeps its printed name (the shopper's record); the app shows the product's official name.

It runs on the scan's own upload (`POST /api/receipts`, and the back-fill of a header that lost
its lines) and on every Gemini proposal of the desk's *Fix automatically*; never on a repair's or
an admin's typed lines. In a savepoint of the save's transaction: a failed read leaves the lines
as read, never the receipt unsaved. No catalogue yet = no check. Live switch:
**`CATALOG_SKU_FIX_ENABLED`** (default on).

### Weekly, for products already on file (`services/catalog/catalogFixer.js`)

After a tick's runs, a **suspect** is a product with a real item number that no catalogue lists
and that only shoppers' scans ever saw — no saving, no pending saving, no price from a flyer, an
import, the savings harvest or anything but a receipt or a shopper's tag, no barcode, no locked
name. It is **folded into** its real product when every text receipts printed for it is that one
candidate's (or, when no receipt ever named the candidate, every text fits its catalogue name at
≥ 0.85 with a 0.2 lead at an agreeing price). Folding (`productCatalogRepo.mergeProducts`, one
transaction): receipt lines move (keeping `sku_read`), price points, pending savings, savings, tag
reviews and tag settlements move (a row the real product already has the twin of is dropped),
phones' watch registrations are re-pointed, the merge is recorded in **`product_merges`**, and
the misread product is deleted. Its number becomes an **alias** of the real product: a receipt
that reads it again is corrected on save, and a phone that still names the old product id or the
old number (`/api/watch`) is answered with the real product. A catalogue that later lists the
number for real retires the alias.

Anything weaker is a suspect only, listed in the run's `details.fix.suspects` for the admin.
The pass runs only when **every enabled source has a good run within 35 days** — a catalogue
missing a source would call real items misreads. Live switch: **`CATALOG_AUTO_MERGE_ENABLED`**
(default on; off = merges are listed as suspects with `heldBy`).

### Proof on the receipt corpus

`node --env-file=.env scripts/harvest-catalog.mjs --corpus` replays every line the receipt golden
snapshot pins (127 receipts, 1,495 lines) through the save check, read-only. On dev with all four
sources loaded (2026-10-27): 1,402 lines carry an item number, 1,296 (92 %) are listed (1,237 with
Same-Day Costco alone), and **3 are corrected — each a misread**, the same three with one source
or four:

| Receipt | Read | Printed | Corrected to | Why |
|---|---|---|---|---|
| `r_1791748180975_8wims` (c77, QC) | 30659 | BANANES 1.99 | **30669** Banana / Bananes, 1,36 kg | 5↔6; the catalogue's French name |
| `r_1791748180975_8wims` (c77, QC) | 845009 | RACLT SUISSE 13.99 | **846009** Raclette Swiss Cheese | 5↔6; same price to the cent |
| `PXL_20260702_024316732` | 373328 | UNSALTED BTR 4.95 | **373323** Natrel Unsalted Butter | 8↔3; the same receipt prints "373323 UNSALTED BTR" on another line |

Run it against production (read-only) before switching anything on there; the printed-name
evidence is much richer in production, so most corrections there rest on it.

The weekly pass on dev (`--fix --dry-run`, 2.5 s, all four sources fresh): 2 scan-only products
no catalogue lists; **0 merged, 1 suspect** — "HYTREND COMPOSTABLE PAPER BAGS FACK OF 50" read
as 1846733, the catalogue's 1845733 one digit away at a name fit of 0.82 with no price on file:
probably a misread, held for the admin rather than guessed.

## Operating it

- **Sources** (console token, `x-admin-token`): `GET/POST /api/admin/catalog/sources`,
  `PATCH /api/admin/catalog/sources/:code` (`enabled`, `runsPerDay` 1–24, `daysPerWeek` 1–7,
  `startDay` 0–6, `startHour` 0–23, `trustRank`, `minItems`, `config`), `POST …/:code/run`
  (202; the fix pass follows a good run), `GET /api/admin/catalog/runs[?source=&limit=]`,
  `GET …/runs/:id` (the run, the products it first listed, its merges),
  `POST /api/admin/catalog/fix[?dryRun=1]`, `GET /api/admin/catalog/merges`,
  `POST /api/admin/catalog/merge { fromProductId, toProductId }` (an admin's merge),
  `GET /api/admin/catalog/items?sku=` (every source's listing of one number). Or SQL on
  `priceback.catalog_sources`.
- **Rescheduling**: e.g. Saturday 23:00 → `PATCH … { "startDay": 5, "startHour": 23 }`; twice a
  week → `{ "daysPerWeek": 2 }` (from the start day, spread over the week).
- **CLI** (from `backend/`): `node --env-file=.env scripts/harvest-catalog.mjs --list |
  --source <code> [--dry-run --limit N --only 151,503 --max-pages N --max-locations N] | --fix
  [--dry-run] | --due | --run <id> | --corpus`.
- **Switches** (app_config, live): `CATALOG_HARVEST_ENABLED` (master), `CATALOG_SKU_FIX_ENABLED`
  (the save check), `CATALOG_AUTO_MERGE_ENABLED` (the weekly merges),
  `CATALOG_LISTING_FRESH_DAYS` (35), `RETENTION_CATALOG_RUNS_DAYS` (180).
- **Health**: `select s.code, st.code, r.started_at, r.items_found, r.products_new,
  r.names_updated, r.names_fr_filled, r.skus_merged, r.error from priceback.catalog_runs r join
  priceback.catalog_sources s on s.id = r.source_id join priceback.catalog_run_statuses st on
  st.id = r.status_id order by r.id desc limit 20;` A source with no good run in a week + 36 h is
  emailed at 09:00 (Toronto). The email names each stale source's last good run and its last run's
  status, time and error (since 2026-11-11).
- **Same-day retry**: a run that ends `failed` or `blocked` (a restart's `abandoned` run is
  `failed`) is run again 2 h after it ended, up to `config.maxAttempts` (default 3, 1–6) runs per
  slot, within the catch-up window (`config.catchUpHours`, 24). `sanity_skipped` is never retried:
  it is the source saying its data changed shape. So a source is only emailed as stale after every
  attempt of its slot failed. Before 2026-11-11 one failed Sunday run waited a full week, and the
  email went out every morning in between.
- **Production**: migration 0037 must be applied (by hand, then the ledger row) **before** the
  code deploys — every receipt save writes `receipt_items.sku_read`.

## Old app builds

The receipt POST answers each line's product id as before; a corrected line's product is the
real one, so builds since 3.0.6 show its official name, and every build keeps its own printed
text and number (`applyLineProducts` keeps "what was printed"). A shopper's edit that sends the
number READ back (`PUT /api/receipts/:id/lines`) is not a change: the line keeps its real
product. A phone naming a folded-away product by id or number (`POST /api/watch`, every build) is
answered with the real product. Every new field is additive (`skuRead` on line reads, admin
routes only otherwise); no route, field or status changed.

## Risks

- Costco's terms restrict automated access; the harvest reads once a week, politely spaced,
  public pages and the sitemaps the sites publish, and every source can be switched off
  (`enabled = false`).
- Same-Day is a third-party view of Costco: an item it does not sell is not in its catalogue —
  which is why a missing listing alone never proves a misread (the website sources and the
  "nothing official behind it" rule guard the fix pass).
- A wrong correction would file a line under a neighbouring item. The evidence rules, the live
  switches, `sku_read` on every corrected line and the merge records keep every change visible and
  reversible.

## The product model: names, channel, regular prices (2026-11-03, migration 0044)

Built on `hotfix/products-catalog-model` (Parts D–E of `Technical/Product_Catalog_Rebuild_Design.md`;
plan `Technical/Product_Catalog_Rebuild_Plan_Part_DE.md`).

| On each product | What | Written by |
|---|---|---|
| `display_name` / `display_name_fr` | the official name, as the most trusted source gives it — unchanged rules | `writeCatalog` |
| `full_name` / `full_name_fr` | the name **with its size**, as Same-Day shows it ("Large Eggs" + "60 ct" → "Large Eggs, 60 ct"; the name alone when it already says its size) — same lock and trust rules | `writeCatalog` |
| `receipt_name` / `receipt_name_fr` | the register's short text printed most often, per receipt language ("5 DOZ EGGS" / "OEUF 5 DOZ") — live lines only, never an edited, database-filled or fee line, never an admin-locked product | `refreshReceiptNames` (each good tick, `--refresh-names`) |
| `channel_id` | `costco` (1) or `business_centre` (2): Business Centre only when nothing but Business Centre sells it (listings, savings, receipt lines at a BC warehouse, BC regular prices — vs the same from Costco, plus flyers) | `refreshChannels` (each good tick, `--refresh-channels`) |

**The database fill** asks for the product's receipt name in the receipt's language, else the
official name (`pricesRepo.productNameBySku`; a stand-in such as "ITEM #1234" never counts).
**Not yet visible to the shopper:** a line whose name the database filled is stored with
`printed_name` NULL, and receipt reads show `coalesce(printed_name, display_name)` — so the
phone still shows the official name ("Large Eggs"). Showing the receipt name on filled lines is
a visible change waiting for Maxim's decision (final review I5, 2026-11-03). What it changes
today: the admin desk's "Check database" result and "Fix automatically" items, and on a French
receipt the label fill of an empty official French slot.

**Timeouts and partial runs:** a Same-Day catalogue run gets 240 minutes
(`timeoutMinutesFor`; ~95 min with prices), a website run 120; the savings tick waits while the
catalogue tick reads Same-Day. `--offset/--limit` (Same-Day) and `--partial` (websites) run a
slice that fits a short command, written without the sanity floor — used for the dev fill of
2026-11-03 on a memory-constrained machine. The dev fill found two real bugs (French-session
price strings ×100; stale warehouse rows) and the final review three more (stand-in receipt
names, badge-only "Save $X" prices, the French price pass) — all fixed with tests.

**Website coverage gap (pre-existing):** the costco.ca reader only reads pages whose photo is
named after the item number (2,015 of 5,083 pages in one sitemap version, 5,809 of 11,371 in the
other — costco.ca serves both). Pages without that hint, and pages taken down (404, ~70 % of the
unread hinted ones), are never resolved; the 404s are re-planned every run. Follow-ups:
remember gone pages; read hint-less pages once to learn their item number.

**Regular prices — `product_regular_prices`** (one row per product, channel, kind, province,
warehouse; NULL province = national, NULL warehouse = the province's price):

| Kind | From | How |
|---|---|---|
| `warehouse` | Same-Day **in-store** shop | every found product at the first `config.pricesPerProvince` (default **2**) warehouses of each province; `regularOfSamedayItem` = the struck-through price when on sale, else the price; none per weight |
| `sameday` | Same-Day **delivery** shop | the first of those warehouses per province; also the daily savings harvest's delivery reads and the admin Costco upload (instead of `products.price_sameday`) |
| `website` | costco.ca / costcobusinesscentre.ca JSON-LD `offers.price` (CAD) | national row |

`planRegularPrices`: per product and province the most common price is the province row (ties →
the lowest); a warehouse gets its own row only where it differs; a later write drops a warehouse
row that now equals its province. Unknown warehouses are added with their province; the Same-Day
storefront's own location list marks Business Centre warehouses (`warehouses.channel_id`). Fee
products never get a price, a receipt name, a channel of their own, or a misread suspicion.

A saving from the admin upload is applied to the province's Costco **warehouse** regular from this
table when seen within `REGULAR_PRICE_FRESH_DAYS` (35), else the newest price point as before.
The savings harvest's own drops ("Solution B") are **unchanged** — linking drops to this table is
on the roadmap.

**Cost of a weekly Same-Day run** with prices: discovery (~170 requests per warehouse read) + the
French pass + the price pass (~170 per price warehouse × 2 per province in store + 1 delivery):
roughly 5,000 politely spaced requests (~1 h). `pricesPerProvince: 0` in a source's config turns
the price pass off.

**Commands:** `--refresh-channels`, `--refresh-names`, and `--max-pages all` for the one-off full
read of a website source (resumable: each run skips what the source verified within 35 days).

## The nationwide fill: categories, every warehouse, three prices (2026-11-19, migration 0054)

Asked (Maxim): *"run the catalogue harvest for all costco products across canada nationwide per warehouse … all the
regular prices items (warehouse price …, category … last updated price …) and also the photo … barcode if you have the
option … add also the sameday price … and even the online price if it differs … names should be in french and in english
always … follow the last harvest jobs to avoid surprises."* For the price lookup screen that launches to the public.

**What the last scheduled run did (2026-11-15, production, in the API process):** Same-Day Costco 118 min / 5,247
requests / 8,555 items; Same-Day Business Centre 46 min; costco.ca 400 pages; Business Centre site 200 pages. Prices at
the first 2 warehouses per province (20 of 119 priced), delivery at the first one. Production then held 15,494 Costco
products (14,318 with a photo, 37 with a barcode, 10,224 with a warehouse price).

| Wanted | Where it comes from | Status |
|---|---|---|
| Warehouse (shelf) price, every warehouse | Same-Day in-store shop, `mode: "prices"` | built |
| Same-Day (delivery) price, every warehouse | Same-Day delivery shop, `mode: "prices"` (`deliveryPerProvince`) | built |
| Online price (costco.ca), "if it differs" | costco.ca JSON-LD, `website` kind, national row; read with `--max-pages all` | existing source, one-off full read |
| Last updated price | `product_regular_prices.price_since` / `last_seen_at`; the past is `product_regular_price_history` | already stored |
| Category, English + French | Same-Day `CrossRetailerProductDetailProductCoreInfo` → `product_categories`, `products.category_id` | built |
| Names, English + French | `display_name` / `display_name_fr` (French kept even when equal to the English) | built |
| Photo | `catalog_items.image_url` (the lookup already returns it) | existing |
| Barcode | **not in any Same-Day call** (30 operations probed 2026-11-19; `Items`, `ItemDetailsV4`, `ItemDetailData`, product core info) | not available: Chrome runbook stays the source |

**Modes** (`catalog_sources.config.mode`, Same-Day sources): `full` (default: the weekly run, plus the categories of
products that have none, at most `maxCategories` = 1500 a run), `prices` (no discovery; the products already read, EVERY
warehouse of `priceProvinces`, in store and for delivery), `categories` (no discovery; only the categories). A prices
run reads a **whole province**, never one warehouse of it: the province's price is the most common price among the
warehouses written (`planRegularPrices`), so a one-warehouse chunk would overwrite the province row. A non-full run is
`partial` (no sanity floor) and records the products it read as `items_found`, so the next full run's "half of the last
good run" floor still means something. An unknown mode is `full`: a typo never skips the discovery.

**`config.readsFrom`** names the weekly source whose products a prices / categories source works on. The nationwide fill
runs as separate, **disabled** sources (`sameday_costco_fill_<province>`), so the weekly sources' schedule and config are
never edited and Sunday's tick never runs a fill by accident.

**Categories** are Instacart's own ("Multigrain Bread", id 3567): one English read per product with no category, then
ONE French read per distinct category (the French name belongs to the category). `product_categories` is the one
writer's table (`productCatalogRepo.writeCategories`); a French name only fills or replaces, never blanks. Reader: the
price lookup's product (`category`, `categoryFr`, additive). The empty jsonb `products.category` that production
carries (added by hand, no migration, no writer, no reader) is left alone; drop it in a later migration.

**Cost (measured 2026-11-15: ~1.35 s per request):** prices at all 119 warehouses ≈ 20,000 requests ≈ 7.5 h; delivery
at all of them doubles that; categories ≈ 9,000 requests ≈ 3.4 h once, then only new products. Hence the province chunks
(each its own run, `timeoutMinutes` up to 600): a restart loses at most one province.

**Known limit:** the weekly run still reads 2 warehouses per province. A weekly run recomputes a province's price from
those two, so the province row can move while the warehouse rows a fill wrote stay as they were. Re-run the fill after a
price change worth catching, or give the weekly source `pricesPerProvince: "all"` (≈ +7.5 h a week; Infrastructure_Cost_Rules).

**French gap measured on production (2026-11-19):** 925 products have no French name: 861 were never verified by any
catalogue (known from receipts only; a costco.ca full read `--max-pages all` names the ones the site lists) and 64 were
read with no distinct French. 288 already store a French name equal to the English one.

**Commands:** `--source <fill> --mode prices --provinces ON,QC --timeout-minutes 600`, `--mode categories
--max-categories 3000`, `--dry-run` as before. Tests: `catalogNationwideFill.test.js` (offline),
`catalogCategoriesDb.test.js` (dev DB).

**Old app builds:** admin and lookup routes gain two additive fields; no route, field or meaning changed; no shipped
build reads the new table or column.

## Nationwide fill: always start, in this order (Maxim, 2026-11-19)

*"No start always, and document this rule: priority is 1- Quebec 2- Ontario 3- the rest of the provinces based on the users volume province in the production database."*

1. **Always start.** The next fill chunk is started as soon as the previous one has finished (and no deploy is pending: a Railway restart kills a run). Never wait to be asked between chunks.
2. **Order:** Quebec, then Ontario, then every other province by the number of shoppers who chose it (`priceback.users.province_id`, measured 2026-11-19: AB 6, NB 5, BC 4, SK 2, MB 1; NS, NL and PE have none and go last).
3. **One disabled source per province**, `sameday_costco_fill_<qc|on|ab|nb|bc|sk|mb|ns|nl|pe>` (`mode: prices`, `readsFrom: sameday_costco_catalog`, `priceProvinces: [<code>]`, `timeoutMinutes: 600`), created 2026-11-19. A province is always read whole (the province price is the most common warehouse price).
4. **Watch lightly:** read the run row (`priceback.catalog_runs`) every 20-30 minutes, never a long-lived local watcher (the machine ran out of memory once and the watcher was killed; the run itself lives on Railway).

## The costco.ca discover pass: every product page, not only those whose photo names the item (2026-12-06)

> Maxim: *"i need all the missing items across canada to be in our catalogue, the target is users come to the app and
> lookup to any product and we have it"*.

**The gap (measured 2026-12-06).** The weekly costco.ca run reads only the pages whose photo is named after the item
number, at most 200 a week. costco.ca's sitemap held **14,734** product pages: **7,078 had never been opened** (their
photo carries no item number) and the rest were mostly listings with no name. A live probe of 4 never-read pages gave 4
real products, 3 of them absent from the catalogue (a TCL 65" TV, Eddie Bauer boots, a Flexsteel chest), each with its
English and French names, its online price and its details. The catalogue then held 16,505 Costco products (15,897 with a
price).

**The pass** (`costcoWebCatalogSource.discoverPages`, `harvestCatalog.runDiscoverPass`, mode `discover`):
1. Reads every page the weekly source never read (its page id is not among the source's verified `catalog_items`),
   whatever its photo; then the listings whose item number was never named. A stable weekly order, at most
   `config.maxProducts` pages a run, English then French (~2.3 s a page with the 750 ms pause).
2. Every 50 pages are written **as the weekly source's own reading** (`readsFrom`): names EN + FR, photo, the page id
   (so the page is never planned again), the website price (`website`, national), the details part. The same ingest as the
   weekly run, without its floor (`partial`: a batch is small by design). Never a listing touched, never a delete.
3. A night shard (`nightCatalog.isNightShard`): after the price shards, before the details passes. A stop, a wall or a
   deploy keeps every batch written; the next run starts with what is still unread.

**Sources** (data rows, disabled so only the night runner starts them): `costco_ca_discover`
(readsFrom `costco_ca_catalog`) and `costco_business_centre_discover` (readsFrom `costco_business_centre_catalog`),
`maxProducts` 4500, `timeoutMinutes` 300.

**Cost.** The backlog (~8,900 costco.ca pages) is ~18,000 requests over two nights, then only the pages costco.ca adds
(a few dozen a night). costco.ca only: it never competes with the Same-Day readers.

**What it cannot reach.** A product sold only in the warehouse and on neither Same-Day nor costco.ca has no public page:
it reaches the catalogue from a receipt, the flyer or a price tag.

**The first night (2026-12-06, runs 199 and 200).** costco.ca: 4,404 pages read of 4,500 planned, **3,942 new products**,
4,393 online prices, 14 pages gone, 82 with no item number; 7,062 pages were still unread before it (about 2,660 after).
costcobusinesscentre.ca: 4,490 pages read, **1,071 new products**, **0 prices**. The Costco catalogue went from 16,505 to
21,650 products. A search lists the costco.ca-only products once `SEARCH_ONLINE_PRICES` is on
(`Product_Search_Rules.md` §8).

**costcobusinesscentre.ca publishes no price in its pages.** The JSON-LD offer carries `priceCurrency` and `availability`
and no `price`; the page loads the price in the browser from Costco's display-price service
(`gdx-api.costco.com/catalog/product/dispprice-api/v3/display-price-lite`, a Business Centre warehouse number and the
client identifiers printed in the page). Not read by the harvest: whether to read it is Maxim's decision (open, 2026-12-06).
Business Centre prices come from Same-Day Business Centre (6,100 items, read whole each week, province prices for all five
provinces with a Business Centre). Of the 4,891 products the Business Centre site lists, 3,569 have a Business Centre
price; 1,159 have no price at all and 163 only a Costco warehouse price (never shown on a Business Centre list).

Tests: `backend/tests/catalogDiscoverPass.test.js`.


## Why a warehouse's catalogue is not complete: the root cause (2026-12-12)

Maxim, 2026-12-12: *"2728500, lole bag for women in black, lego toys we have just 5 items … i need every warehouse
having his full catalogue entirely"* and *"x more products match but we have no price or stock for them yet … this
message never change for the same product … the prices should always be available for all the items everywhere in
canada"*. Measured on production that day:

| Source | What it gives | Products |
| --- | --- | --- |
| Same-Day (`sameday_costco_catalog` + the province fills) | shelf price by province / warehouse, **stock at every warehouse** | 8,955 priced; ~9,100 listed per warehouse (median, last 3 days) |
| costco.ca (`costco_ca_catalog`) | online price, national (`website` kind), no stock | 15,236 |
| Business Centre Same-Day | shelf price + stock, Business Centres | 6,182 |
| Shoppers' receipts, price tags, flyers, deal-site posts | a price seen once, at one place | the rest |

26,401 Costco products in all; 23,432 with some regular price; 10,862 with a stock reading.

**Root causes, in order of size:**
1. **`SEARCH_ONLINE_PRICES` was off** in production: every product priced only by costco.ca (15,236) was hidden and
   counted in the "n more products match" line, which therefore never changed. Switched on 2026-12-12
   (`Product_Search_Rules.md` §8).
2. **Costco publishes no in-warehouse catalogue.** A warehouse's price and stock come from Same-Day only, and Same-Day
   lists what Instacart delivers. Warehouse-only items (seasonal toys and assortments, apparel, bags, many Kirkland
   Signature in-store items) are on neither Same-Day nor costco.ca. LEGO: 45 products known, 33 priced, 13 with a stock
   reading (the Same-Day ones, read at 107 warehouses); the in-warehouse assortments ("LEGO CITY/FRIENDS" 2709700,
   "LEGO CREATOR/MINECRAFT" 2708695) are known only from deal-site posts. Lolë: the backpacks are costco.ca items; "LOLE
   BAG" 2925874 exists only from one receipt (Québec, $16.99, 2026-11-28).
3. **A product known only from a shopper was never shown** (the list is official-only). Fixed for receipts:
   `Product_Search_Rules.md` §9 (470 products).
4. **Item 2728500 is in no table**: no Same-Day listing, no costco.ca page, no receipt, tag, flyer or post. Nothing we
   read has ever named it.

**What can and cannot close the gap.** No public Costco source lists a warehouse's full shelf. The only routes to an
in-warehouse-only item are the shoppers (receipts, the price-tag scan: the open D2 "Not listed here? Scan the tag"
prompt), Costco's printed savings book and flyer (already harvested), and deal-site posts (open: shown or not is the
owner's call). Stock at a warehouse exists only for Same-Day items; that one is a hard limit of the source.
