# Deals: add a product to a watchlist

**Status (2026-12-22): the button and the list are built, as the shopping list** (Priceback #983, first in the build
after v4.2.2): a cart on every Costco row of Prices and on the product page, **My shopping list**, and a "Back in stock"
alert. Rules, API and switches: `Technical/Shopping_List.md`.

**Not built: a push when a listed product's price drops or a new saving starts.** The rest of this page is about that.

## The idea

A shopper browsing Deals puts a product on their list: PriceBack tells them when that product's price
drops or a new saving starts, even if they have not bought it yet.

## What exists

- `watched_items` table (backend) and the receipt-line watch flow (`/api/watch`), which today watches items
  the shopper **bought**. A watchlist of products not bought yet is a different shape: no receipt line, no
  purchase price, no refund window.

## To decide before building

- What is watched: the list keeps the warehouse a product was added at, so the price there. Or nationally.
- What triggers a push: any new saving, a price under a target, or both.
- Limits per plan (Pay as you go / Unlimited). The restock alert launched free and unlimited (Maxim, 2026-12-22), with a
  server switch for a limit later; the same choice is open here.

Design reference: `Technical/Store_Spaces_v2_Design.md` §12 Q9.

## Open (2026-11-26): Deals now lists sold-by-the-pack savings

Deals now includes the official savings on sold-by-the-pack products (meat, fish, anything packed to weight). It didn't
before. This is intended (rule 8: every savings drop is the saving), but the list is longer. To watch on the next beta:
- whether the longer list needs grouping or a "Sold by the pack" filter chip;
- whether pack rows read clearly (the saving, not a shelf price per pack).
Nothing is decided yet. Maxim's call after the beta.
