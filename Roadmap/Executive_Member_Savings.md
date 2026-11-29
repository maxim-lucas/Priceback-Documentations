# Executive member savings, per shopper (roadmap, 2026-11-24)

**Ask (Maxim, 2026-11-24):** *"on the long run we should also have the executive membership special savings, i dont
know if we can harvest them on the same run from sameday or they are not available. this should be customized for
users based on their membership."*

## What was measured (2026-11-24)

- The Same-Day savings harvest reads as a **guest** (no account). Its operation manifest (1,690 operations) has the
  member-tier operations: `LoyaltyClubMemberships`, `LoyaltyClubMembershipModalTiersQuery`, `LoyaltyCartSavings`,
  `RetailerLoyalty`, `ContentManagementDataQueriesLoyaltyOfferItems`, but they act on a **signed-in account with a
  linked membership card**. A guest session sees no Executive-only price or saving, so the same run cannot read them.
- The storefront menu (`DepartmentNavCollections`) has no Executive collection.
- Today `savings.flags.executiveOnly` is written by no source (dealsRepo header), so the app hides the Executive chip
  and quick filter.

## Options, cheapest first

1. **costco.ca / the weekly flyer.** Read the member-only offers that costco.ca publishes (the Executive member
   offers page and the coupon book's "Executive members" items), through the existing costco_web savings source.
   They become savings rows with `flags.executiveOnly = true`. No account needed. To probe first: whether the page
   exists in Canada and is readable without signing in.
2. **A Same-Day Executive account.** A dedicated Executive membership signed in to Same-Day, read by the harvest. It
   costs a membership, raises Terms-of-Service questions and needs a stored credential. Only if option 1 finds nothing.
3. **Shoppers.** An Executive member's receipt that shows a member-only instant saving is evidence (rule of N), as
   today. This is the fallback, not the source.

## Per shopper

The one rule already exists: `users.costco_membership_type = 'executive'`. The price-drop sweep and Potential already
gate Executive-only prices on it (`g.executive_only = false OR u.costco_membership_type = 'executive'`). Once a source
writes `executiveOnly`, Deals shows the chip and the quick filter and lists those savings only to Executive members,
with no new rule.

## Probe, 2026-11-28 (Maxim: the soundbar SKU 2336300 shows "Executive Members Only" in green on costco.ca)

Vantage point: the dev workstation, through `services/savings/httpFetch` (the harvest's own client), not Railway.

- **`https://www.costco.ca/kirkland-signature-exec-coupons.html`** (Maxim's link, "Executive Member Offers"): HTTP 200,
  server-rendered like the coupon book, but the slot `r-ks-exec-coupon_Slot 1` held Costco's *expired offers*
  placeholder ("Content is currently unavailable, please check back soon"). No offer tile, no item number. Its tiles,
  when the book is live, are expected in the coupon book's template (`costcoWebSource.parseOfferLines`): to confirm on
  the first live capture.
- **`https://www.costco.ca/s?keyword=executive%20only`** (Maxim's link): the results are rendered in the browser from
  costco.ca's search API (`gdx-api.costco.com/catalog/search/api/v1/search`, POST, named with its headers in the page's
  own published config). The server-rendered HTML holds no product. Reading that API is a different kind of access
  from reading a public page; the call was held for Maxim's decision (not made).
- The product page (`/p/-/samsung-hw-b630fzc-31-ch-soundbar-with-subwoofer/4000357885`) server-renders only the
  JSON-LD offer (online price $248, out of stock); the "Executive Members Only" mark comes from the browser-side product
  API too.
- Same-Day (guest) still shows the $50 off at every warehouse with no member mark.

**Decision needed (Maxim):** which source to read: (a) the exec coupon page, parsed like the coupon book, read when it is
live (cheap, public HTML, but empty between books); (b) costco.ca's search API for "executive only" (complete, but an
undocumented API); (c) both, (a) first.

**Decided (Maxim, 2026-11-28): (c) both.**

## What shipped (2026-11-28, Priceback branch `feat/executive-membership-filters`)

- **One rule:** `shared/membershipSavings.js` (`savingAppliesTo`, `parseMembership`), with its SQL twin `backend/lib/membershipSavingsSql.js`.
  - An Executive-only saving (`flags.executiveOnly`) applies to an Executive member only.
  - Gold Star and Business count as non-Executive.
  - A read that names no membership (the admin desk) applies every saving.
  - Tests: `membershipSavings.test.js` (pure) and `executiveSavingsDb.test.js` (SQL parity, writer, sweep).
- **Source (a):** migration **0071** adds `costco_executive_offers`, a `costco_web` source reading `https://www.costco.ca/kirkland-signature-exec-coupons.html` with `config.executiveOnly`.
  - Applied to prod and dev on 2026-11-28 with the ledger row (`created_at 1796500000000`, hash `48969ee7…0586`).
  - Every saving it writes carries `executiveOnly: true`.
  - Between booklets the page shows Costco's expired-offers banner (`<article id="EO-lp">`). The run then ends `sanity_skipped` with that reason and writes nothing.
  - The live tile format is unproven until the next booklet goes up. The format-drift alarm (20 % of 5+ tiles unreadable) emails if it does not read.
- **Merge rule (`savingsRepo`):** a saving stays Executive-only only while **every** source that read it says so. The same saving read for everyone (the coupon book, Same-Day) becomes everyone's.
- **Sweep:** `savingDropRepo.findSavingDrops` offers an Executive-only saving to `users.costco_membership_type = 'executive'` only. This is the existing rule for Executive-only flyer prices (`priceDropRepo`), applied to savings.
- **Screens:**
  - **Warehouse prices, price history and Price Checker:** they read with `membership=` (the picked one, else the shopper's own, else Gold Star; `lib/shopperPricePlace.shopperMembership`).
    - Executive-only savings are left out of a non-Executive price.
    - An Executive price is marked **"Executive Members Only"** in green (`ExecutiveChip`, `prices.executiveOnly`).
  - **Deals:** a Membership section in Filters, defaulting to the shopper's own. Older builds send none and still see every deal, with the chip.
- **Old builds:** they send no `membership`. The price routes then use the shopper's stored type, so a Gold Star member no longer sees an Executive-only price as their own. Response fields are additive (`membership`, `executiveOnly`).

## Open

- **Source (b), costco.ca's search API: probed 2026-11-29 (Maxim approved the run), not built.** What the probe established, from Canada:
  - **The request shape that answers:** `POST https://gdx-api.costco.com/catalog/search/api/v1/search`, headers `client-identifier: 168287ea-…8ee7`, `client_id: CABC`, `locale: en-CA`, `searchResultProvider: GRS`.
    - The body needs a random `visitorId`. The first call's 400 (2026-11-28) was the empty one.
    - `warehouseId` must be written **`163-wh`**, not `163`. A bare number answers 200 with **0 results for every query**, even `soundbar`, which looks like "nothing found" rather than an error. An empty `warehouseId` with an empty `shipToState` is a 400 (*"Invalid request content"*).
  - **"executive only" is read as a filter, not a text search:** the answer echoes `filterBy: attributes.pills: ANY("Executive Only")` and `pageCategories: ["pill > Executive Only"]`. At Abbotsford (163-wh) it returned **0 products**, whether sent as the query or as the explicit filter.
  - **The search result carries no price and no Executive mark.** The Samsung soundbar (item 4000357885, variant 2336300) comes back with `marketing_statement: LIMITED TIME OFFER`, `promotional_statement: Price valid until 12/03/26` and `member_only: 0`. It has no `pills`, no `promotions` and no price fields. So the soundbar is **not** Executive-only in costco.ca's own search data, and Same-Day showing it to guests is consistent with that.
  - **Conclusion:** today the search API gives a list of item ids at most (empty now), never a price or a saving amount. A reader would have to take its ids and price them through costco.ca's product page or the existing harvest. It cannot be proven until the "Executive Only" pill returns a product.
    - **Recommendation:** build no adapter now. Add the pill read (one POST per province warehouse) as a cheap probe only when a booklet is live, and decide then.
  - Probe scripts and answers (temporary): the session scratchpad, `probeExecSearch2.js` and `search-*.json`.
- **Same-Day shows the soundbar's $50 off with no member mark** (above). If Same-Day lists the same saving, the merge rule makes it everyone's. Decide whether a saving costco.ca marks Executive-only should stay Executive-only even when Same-Day shows it to guests.
  - 2026-11-29: costco.ca's search data does not mark the soundbar Executive-only (`member_only: 0`, no pill). The question stays open for a saving that costco.ca does mark Executive-only.
