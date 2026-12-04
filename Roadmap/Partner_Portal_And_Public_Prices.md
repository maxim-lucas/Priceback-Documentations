# Partner portal and public prices site

Maxim, 2026-11-30: *"start the same website for partners (with access) user name and password or using their priceback
account, they should preview the sales linked to their code and partnership program, it should be different than the
admin subdomain, and i will also need a public versions for prices in warehouses with more features as in the admin
price lookup but for warehouse prices, deals and nearby price history or live price and stock, it should be linked to
the website soon once completed"*.

## Decisions (Maxim, 2026-11-30)

| Question | Decision |
|---|---|
| Addresses | `partners.priceback.ca` and `app.priceback.ca` (Maxim asked for something more general than warehouses or deals; `app` leaves room for the shopper's own pages later) |
| Partner password | Invite link from the admin desk: the partner chooses the user name and password |
| Public data | Official prices only (catalogue harvest, official savings, Same-Day), never a receipt or a social post |
| Code | Two new private repos, like the admin desk: `maxim-lucas/Priceback-Partners`, `maxim-lucas/Priceback-Prices` (on disk `E:\StudioProjects\…`) |

## Partner portal (live 2026-11-30, Worker `471d8635`)

- **Sign-in, password:** the admin desk's Partners page, *Portal link* (copied) or *Email invite* (EN + FR, to the
  partner's contact email): a one-time link `https://partners.priceback.ca/invite#<token>`, 7 days, token in the
  fragment (never in a server log). The partner picks a user name (3–40, a–z 0–9 . - _) and a password (10+ with a letter
  and a number, scrypt). 5 wrong passwords lock the login 15 minutes; a new invite unlocks it and resets the password;
  10 sign-in tries per address per 15 minutes; an unknown user name answers like a wrong password.
- **Sign-in, PriceBack account:** Google → the app's `/api/auth/session` → `/api/partner/session/account`, accepted when
  `partners.user_sub` is that account; the shopper session is revoked right after.
- **Session:** opaque token (SHA-256 stored), 30 days sliding, valid on `/api/partner/*` only. Sign-out, a password
  change (other browsers) and retiring the partner end it at once.
- **What the partner sees:** sign-ups, scanners, paying users, their purchases, earned / on hold / payable / paid / owed;
  each code with its status, period, uses, what the audience gets and the partner's deal; month by month (chart +
  table); payments; the statement CSV; change password. Totals only, never a shopper's identity; the admin's notes and
  the linked account id never leave. English and French.
- **Admin desk:** Partners → *Portal link*, *Email invite*, *Portal access* (user name, last sign-in, open sessions, lock).
- **Backend:** Priceback #818, migration **0073** (`partner_logins`, `partner_invites`, `partner_sessions`, RLS on),
  applied on prod 2026-11-30. Repo `backend/repos/partnerPortalRepo.js`, `lib/partnerPassword.js`, `lib/partnerInviteEmail.js`.

## Public prices site (live 2026-11-30, Worker `03fd86a7`, not indexed)

- Pick a warehouse (official list, typed or by the browser's location), prices with search, department, sort, on sale,
  in stock; **Deals** (every official saving running); a product's page: price, saving and its end, regular, eco fee,
  stock (last reading, dated), price history chart, savings list, nearby warehouses within 25 miles (Business Centres
  included) with their price and stock; Gold Star / Executive; English and French; light and dark.
- **Data:** `/api/public/warehouse-prices` and `/history` (Priceback #818, #819): the app's own Warehouse prices
  handlers for a visitor (one definition): official only, Costco's catalogue only (a product a receipt created is never
  public), no account data, 60 reads/min per address, cached 2 minutes.
- **"Live" price and stock:** the latest official reading with its date (the harvest's), never a live Same-Day call per
  visitor: that would bill and expose the readers to anyone.

## Version 2 (2026-12-02)

Maxim, 2026-12-01: *"develop the partners system more to be ready for social media partners and agencies … do the same
for the app.priceback.ca too to be ready for users … dont mix products of business and warehouses together (same in
the app) should always be separate and the filter switch … more filters … provinces in the warehouse selector … grid,
list … custom price filter, availability … preview spaces for ads also in both of them (space should be hidden until i
turn the ads on these 2 sites) … on the long run i want to link it to the user account"*; 2026-12-02: *"optimize the 3
web versions, also add filters to the app.priceback.ca for categories"*.

### Costco warehouses and Business Centres are never mixed (one rule)

`backend/lib/storefrontScope.js`: a warehouse lists its own store type only (a Costco warehouse never lists a product
only the Business Centre sells); away from a warehouse (nationwide, a province) the store type asked for
(`storefront=costco|business_centre`), Costco's by default. A Business Centre's list is its own products plus every
product it has a regular price for. Applied in the price lookup's two searches (`adminPriceLookupRepo`), the official
line away from a warehouse (`priceHistoryService.officialInputs`), the app's Warehouse prices and the public site, so
installed app builds get it from the server. The app (next build) has a "Costco warehouses / Business Centres" switch
under Nationwide / a province (`WarehouseFilter`); the public site has it in the header and the warehouse picker.

### app.priceback.ca

- Store type switch, a warehouse picker by store type and province (with counts), nearest by location, or all of Canada.
- Filters (a column on desktop, a panel on the phone): departments with counts, price presets and a custom min–max,
  on sale, Executive offers, in stock / out of stock (at a warehouse), membership. Sort: latest, biggest saving, price,
  name. Every filter is in the address (shareable).
- Views: grid, list, table (remembered). Cards show the regular price, the % off, Executive offers, stock, dates.
- Saved products (☆), kept in this browser only: the first step toward the account link Maxim wants later.
- Faster: the product and saved pages load on demand, search as you type, the next page loads on scroll, the API is
  connected early, hashed files are cached a year.
- Server (additive, `/api/{me,public}/warehouse-prices`): `storefront`, `min` / `max` (`productFilters.parsePriceRange`),
  `quick=outstock,executive`, `sort=saving`; the answer says its `storefront`.

### partners.priceback.ca

- Tabs: overview (totals, a sign-up → scan → paid funnel, months), codes and share kit, creators (agencies), payouts.
- **Share kit:** pick a live code and a platform (Instagram, TikTok, YouTube, Facebook, X, other): a priceback.ca link
  tagged `utm_source/medium/campaign` and `code`, and a caption in English or French that always starts with the
  paid-partnership disclosure (`#ad Paid partnership with @PriceBack` / `#pub Partenariat rémunéré`), the code, what
  the audience gets; "link in bio" where links are not clickable; X kept to 280 characters.
- **Agencies (migration 0076):** `partners.agency_id` names the agency that manages a creator; an agency's portal lists
  its creators with their codes and totals, and a "whole network" line. A creator sees its agency's name, never the
  other creators. `partner_codes.label` names a code's campaign ("TikTok, December"), shown on both sides; never a
  deal term. Admin desk: "Managed by agency" on the partner form, "Campaign" on the code form.

### Ad spaces (off until Maxim turns them on)

Flags `WEB_ADS_PRICES_ENABLED`, `WEB_ADS_PARTNERS_ENABLED` (Admin desk → General → **Web sites**,
`POST /api/admin/web-sites/settings`); the sites read `GET /api/public/site-config` and draw no space while off.
Spaces: public site banner above the results, one every 12 products, one in the filters column, one on a product page;
portal one banner under the tabs. Each is a labelled preview until an ad network is chosen.

### Google AdSense (2026-12-02, Priceback #827)

Maxim: *"add the ads to both subdomains so we can start monetizing ads on app.priceback.ca, take spots in the search
results as products, both page sides … page bottom … dont overload the page with ads, target the best formats and
spaces"*. One value `WEB_ADS_CONFIG` (`backend/lib/webAds.js`): the publisher (`ca-pub-…`) and one AdSense unit per
space, entered on Admin desk → Web sites; the site switch still decides whether a site shows ads at all. A space with no
unit is a labelled preview. `ads.txt` is written into each site at build from `GET /api/public/ads.txt`.

| Space (app.priceback.ca) | Format | Rule |
|---|---|---|
| In the results | Native in-feed (fluid, layout key) | Every 3 rows, half-way between the PriceBack tiles (row 2.5, 5.5 …), in every view incl. the table and Saved (`src/lib/adPlan.ts` `feedPlan`, Prices #34) |
| Both page sides | Vertical display 160×600 (300×600 at ≥1820 px), sticky | Only on screens ≥1500 px, where the page leaves empty margins; never a hidden unit |
| Foot of the filters | Rectangle | Desktop filter column |
| Product page | Rectangle 300×250 | Between the price and the history |
| Page bottom | Responsive / Multiplex | Prices, Deals, a product, Saved |
| partners.priceback.ca | Horizontal | Under the tabs |

No top banner (it pushes the results down). **Before AdSense serves:** an AdSense account approves both sites; the sites
are indexable (remove `noindex`, the launch is Maxim's call); priceback.ca's privacy policy names third-party ads and
cookies; then the publisher and units on Web sites, the site switch on, and one `npm run deploy` per site for ads.txt.

### Admin desk

The Web sites page; agency and campaign on partners; every page loads on first visit (first load 503 kB → 251 kB).

## Version 3 and launch (2026-12-02)

Maxim: *"all the filters are not accurate, products still shown for both warehouse and business are scrambled … some
filters are showing numbers but on click nothing show … filters on top … the selector for warehouse location and type
more visible … the most modern website for groceries … make the site visible to search engine … start launching both"*.

**Root causes found on production and fixed (Priceback #828, #829):**
1. Price sorts, bands, on sale, Executive and stock ran over a window of the 300 most recent products. Now every
   filter, sort, page and department count comes from the place's **whole list**, built once and cached 5 minutes
   (`server.js _warehousePriceList`, up to 12,000 products, 24 lists). Counts equal clicks (checked live: 0 mismatches).
2. Department counts were store-wide. Now counted from that same list; empty departments are not listed.
3. A store type was the catalogue mark. Now each store type's **own regular price list** decides
   (`lib/storefrontScope`); 4,490 products are on both lists and say "Also at …"; `only=1` = "Only at …".
4. With no search words the list held only products with a recent price reading (Costco nationwide 2,254). Now
   `adminPriceLookupRepo._searchCatalogue`: the store type's whole price list at the place (warehouse 524: 1,479 → 7,906).
5. Stock is read for a few products only: the stock filters show only where readings exist (`stockKnown`).

**Design v3 (app.priceback.ca):** a "where you shop" bar above the filters (two-colour store-type switch, the
warehouse), filters on top (department chips with exact counts, price menu, deals, Executive, only-at, stock),
removable filter pills, −% ribbons, frosted header, glow background, staggered and hover motion, reduced motion respected.

**Launch (2026-12-02):** `noindex` removed on app. and partners.priceback.ca; robots.txt (+ sitemap on app.); AdSense
publisher `ca-pub-4663837040719790`: meta tag, `ads.txt`, `WEB_ADS_CONFIG` on prod, both sites' ads switched on.
Google's script loads while ads are on, so **Auto ads** serve if they are on in AdSense; the placed units serve once
their ad unit IDs are entered on the admin desk's Web sites page (no deploy).

## Version 4: compact layout and ads configured (2026-12-02)

Maxim: *"the costco hero search bar is so good but too big … the warehouse selector is redundant … i see only today the
first row of products and even the prices is not visible and i have a 24 inch screen … the search bar goes into the
header … the membership is redundant with the Executive offers selector … the 3 pages should have the same style as
prices"*. Prices #5, deployed `f492a181`.

- **Search in the header** on every page (`SearchBox`, `/` focuses it); the hero is removed; the h1 is a one-line title.
- **One place picker**, at the top of a sticky **left side panel** (`PlaceCard`), with the Executive switch and the
  departments (vertical, exact counts) under it. Left, not right: it is where costco.ca / Amazon / Best Buy put
  departments, and the right margin keeps the ad rail. Prices, Deals and Saved share the layout.
- **One Executive control** (`ExecToggle` = `membership=executive`). Under Gold Star an Executive-only saving never
  applies (`shared/membershipSavings`), so the old "Executive offers" filter was empty: the two were one thing. The
  `quick=executive` filter is no longer sent; old `?exec=1` links open as Executive.
- **EN | FR switch** (`LangToggle`), no flags: in Canada a flag names a country, not a language.
- Page up to 1600 px, one filter row. Measured live at 1920×953: 6 columns, products from y=177, first prices by y=432.
- **AdSense units** (created 2026-12-02, entered on the desk, served by `/api/public/site-config`): feed `6249035840`
  (layout key `-6t+ed+2i-1n-4w`, "Image above"), rail `6337287878`, bottom `2469572932`, product `9367435038`,
  side panel `2398042860`, partners `8054353366`. All responsive display except the in-feed. They show "unfilled"
  until AdSense approves priceback.ca (status "Getting ready" on 2026-12-02). **Auto ads are off** (on would also put
  ads on priceback.ca itself).
- Admin desk #6: the account menu no longer closes on mouse leave (the gap under the picture closed it before
  Sign out).

## Version 5: store type by availability, stock everywhere, one list (2026-12-03)

Maxim's third report of Business Centre products on Costco's list (1300894, 1178208, 1300899, the big spice jars).

**Root cause: the harvest, not the site.** Same-Day answers an item at a warehouse that does not carry it, *with a
price*, marked `availability.available: false` (probed live 2026-12-02: Heinz Ketchup 1178208 at Costco 531, 1265,
1619 "Out of stock", $6.49 to $7.99; in stock at every Business Centre). The price pass saved that price on Costco's
list, so the product was "sold by both", and the store-type rule (decided by the price lists since 2026-12-02) let it
through. The cumin and coriander (1300894, 1300899) were answered in stock at Costco 1261 Vaughan only and not listed
at the others.

1. **The harvest** (`samedayCatalogSource`, price pass): a not-available reading is never a price; every in-store
   reading is that warehouse's stock (`warehouseStockRepo.saveHarvestReads`, the same `warehouse_stock_reads` row as the
   daily watched read), and a product asked for and not answered is saved *not listed*. One availability rule:
   `samedayItems.samedayAvailable`. Volume: up to ~1M rows (≈9k products × 107 warehouses + 6k × 11), ≈150–250 MB on the
   Pro plan (8 GB, 358 MB used on 2026-12-02), upserted nightly in 2,000-row statements.
2. **The store-type rule** (`storefrontScope.storefrontScopeSql`, the one rule, `soldBy` now calls it too): on this store
   type's price list, **unless** the other store type also sells it and every stock reading at this store type's
   warehouses says not available; on no list, the catalogue mark. Old rows heal as the harvest re-reads: nothing is
   deleted.
3. **Stock** (`priceCheck.stockOf`, additive): `notSold: true` when the warehouse does not list it. The site says In
   stock / Out of stock / ⊘ Not sold at this warehouse / Stock not read yet, at a warehouse, on every list and page.
4. **Product page**: "Business Centres only" / "Costco warehouses only" / both (`soldAt`), and one link per official
   page the product was harvested from (`links`, `lib/productLinks`: Same-Day, Business Centre Same-Day, costco.ca,
   costcobusinesscentre.ca), never a costco.ca search.
5. **The site**: no Executive switch (prices read every official saving; an Executive-only one says "Executive members
   only"); Prices and Deals are one page (Deals = the "On sale" filter, `/deals` still opens it); Saved is a ★ in the
   header; the warehouse picker is a table (Code, Name, Province) with a province filter on top and a search across
   every province; the place is kept in localStorage and a 400-day cookie; more ad spaces (in-feed after the 4th then
   every 8th product, two in the side panel, top and bottom of each page).
6. **Ads not showing (2026-12-02)**: the script loads and the ad requests go out; Google answers every unit
   `unfilled`. Not a page bug: check the site's status in AdSense (Sites → app.priceback.ca must be "Ready").

## Version 6: the shopper's place decides, first-visit location, radius steps (2026-12-03)

Maxim, 2026-12-03: *"for the cumin or any product having the same behavior, always show it depending on the location and
warehouse never on another locations … show only buttons when it is only available … the in stock filter is not
available in the search page for BC warehouses … ask for location permission … default province based on his IP …
radius by layers of standard (5 miles, 10, 25, 50, ...) … highlight the lowest price on any of the screens even in the
app"*.

1. **Sold here, not somewhere** (`storefrontScope.storefrontScopeSql(sf, alias, { place })`, `placeOf(filters)`, the one
   rule for every list, "also at", the product page's `soldAt` and its links). The stock readings are read nearest
   first: the place's own warehouse of that store type (not listed → not sold here; available → sold here), else the
   place's province (sold here only if one of its warehouses of that type has it available), else every warehouse
   (the 2026-12-02 rule). A store type with no warehouse in the province sells nothing there. Checked on production at
   Gloucester 1362: 1178208, 1300894 and 1300899 are off the Costco list (all three are available at a few Costco
   warehouses in Alberta, Quebec or Vaughan, which is why the nationwide rule kept them).
2. **Links**: only the store types that sell it here (`links` filtered by `soldAt`): 1178208 at an Ontario Costco shows
   the Business Centre Same-Day link only.
3. **Stock on a province** (`warehouseStockRepo.readsInArea`): in stock when one of the store type's warehouses in the
   province reads available. The Business Centres list (a province) gets the In stock filter, the product page its badge.
4. **First visit** (app.priceback.ca): the browser's location → the nearest Costco warehouse; refused or unanswered
   (20 s) → the province of the visitor's IP (`GET /geo`, the site's Worker reading Cloudflare's `request.cf`, nothing
   stored) listed for Costco (`province=` + `storefront=costco`, no warehouse: `shopperPricePlace`); no Canadian
   province → the picker. Nothing is listed before one of them answers. Closing the picker without a choice = all of
   Canada.
5. **Radius steps** (`shared/priceHistory.RADIUS_STEPS_MILES` 5/10/25/50/100, `radiusStep`, default 25; `radius=` on the
   history and price-check routes, additive) and **the lowest price** (`lowestPrice`: two priced places at least and a
   difference; `lowest` on a row, `lowestHere` for the shopper's own). Shown on the site's product page and, from the
   next app build, on Warehouse prices' history and the Price Checker.
6. **Product page layout**: item number, then the place picker on the same line; the price and saving; under them the
   badges (🏬 Costco warehouses / 💼 Business Centres where sold here, In stock, Executive-only, lowest nearby); then
   the fine print and the official links.
7. **The night harvest is never stopped by the clock** (`nightCatalog`): a shard that started reads to its end (its
   own timeout only); no new shard starts from 06:30. On 2026-12-03 Ontario (run 145) was stopped at 07:00 after 4 h 26
   of reading, after deploys had already killed it four times that night.

## Version 7: fast first open, store badges in the results (2026-12-03, Prices #33, Priceback #845)

Maxim: *"app.priceback.ca when it opens still load a long time … analyze what is making it slower and fix it"*, and the
results' promo tile with the two store badges, inside the grid like the ads.

- **Why it was slow (measured on prod):** the server builds the place's whole list (up to 12,000 products) before the
  first page: 2.4 s at a warehouse, 3.1 s for a province, 7.8 s nationwide when cold, 0.2 s cached (5 minutes). The
  page size (12) was never the cost. A first visit also waited for the location prompt (up to 12 s) before listing, and a
  return visit waited for the warehouses list before asking for prices.
- **Fixed:** the server answers a list up to an hour old at once and rebuilds it behind (stale-while-revalidate, one
  build per list however many visitors ask), and warms the nationwide and ON/QC/BC/AB Costco lists a minute after each
  deploy (Priceback #845). The site lists the IP's province as soon as it answers (< 1 s) and moves to the nearest
  warehouse when the location answers; a kept warehouse is asked for before the warehouses list; pages of 24 then 48.
- **The results' tile** shows the App Store and Google Play badges from the start (no button). The tile and the feed ads
  are one card of the grid; an ad Google has not filled takes no cell (an unfilled one is removed).

## Version 8: the PriceBack tile and the ads every 3 rows, in every view (2026-12-04, Prices #34)

Maxim: *"the self promotion thumbnail is only 1 in the whole page, it should be repeated every 2 or 3 rows same logic for
any view (row, grid, list, ..etc) same logic should also be applied to the google ads when activated"*.

- **One rule**, `src/lib/adPlan.ts` `feedPlan`, used by the results (grid, list, table) and Saved: the price-drop tile
  after row 1, then every 3 rows; an ad card (site ads on, feed unit set) half-way between, after row 2.5, then every 3
  rows. One insert every row and a half, never two side by side. Replaces `adAfter` (4th, then every 8th) and the tile
  shown once.
- **A row is what the visitor sees**: the grid's live column count (`useColumns`), at least 3 products, so a list, the
  table and a phone's 2-column grid stay mostly products. The table draws both as full-width rows.
- Measured in the browser on the live API: 4 columns, tile after products 4 and 16, ads after 10 and 22; list and
  table, tile after 3, 12, 21, ads after 8 and 17.

## Owed

1. **Google sign-in on the partner portal:** add `https://partners.priceback.ca` to the web OAuth client's *Authorized
   JavaScript origins* (Google Cloud Console, project 695135372222), as for the admin desk. Until then only the
   password sign-in works.
2. **Launch of the public site (Maxim's call):** remove the two `noindex` (`index.html`, `public/_headers`) and link it
   from priceback.ca.
3. ✅ **Closed 2026-12-03** (one rule since Priceback `b8f74448`: `priceHistoryService.placedSavings` decides the price of
   the list, the product page and the savings beside it). Re-checked on prod: Pomegranate #1481 is $15.99 ($4 off, $19.99
   regular) on the list and the page at Gloucester 1362, and at Quebec 503 and 1213, whose saving row is the Business
   Centre's merged with Costco's Same-Day reading. Was: **Open price question (found 2026-11-30):** Pomegranate #1481 at Gloucester
   shows $15.99 ($4 off) on the list and $19.99 on its page, on the app as on the site. The Ontario $4 saving is stored
   with storefront `business_centre` but names Costco warehouses 66, 67, 69, 70 as well as the Business Centre 68.
   `officialInputs` (the page's path) applies a saving only to a warehouse of the same storefront; the search applies it
   where it is listed. Which one is right decides the fix (one definition for both).
4. Product pictures are missing for some catalogue items (an empty box on the cards).
5. **Migration 0076 on production** (partners.agency_id, partner_codes.label) before the backend merge, then its
   ledger pin in `migrationJournalLedger.test.js`.
6. priceback.ca does not read the share link's `?code=` yet (the caption tells the audience to type the code in the
   app); a landing that shows the code is a website change.
7. An ad network for the spaces, and the account link for saved products (Maxim's "on the long run").
8. Filters by shelf (0064) need a server parameter; departments only today.
