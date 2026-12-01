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

## Owed

1. **Google sign-in on the partner portal:** add `https://partners.priceback.ca` to the web OAuth client's *Authorized
   JavaScript origins* (Google Cloud Console, project 695135372222), as for the admin desk. Until then only the
   password sign-in works.
2. **Launch of the public site (Maxim's call):** remove the two `noindex` (`index.html`, `public/_headers`) and link it
   from priceback.ca.
3. **Open price question (found 2026-11-30, not changed: a price rule is Maxim's):** Pomegranate #1481 at Gloucester
   shows $15.99 ($4 off) on the list and $19.99 on its page, on the app as on the site. The Ontario $4 saving is stored
   with storefront `business_centre` but names Costco warehouses 66, 67, 69, 70 as well as the Business Centre 68.
   `officialInputs` (the page's path) applies a saving only to a warehouse of the same storefront; the search applies it
   where it is listed. Which one is right decides the fix (one definition for both).
4. Product pictures are missing for some catalogue items (an empty box on the cards).
