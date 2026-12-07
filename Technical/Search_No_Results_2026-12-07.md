# Searches that find nothing: measured 2026-12-07

Maxim: *"around 75% of search terms by shoppers have no results at all, is there a problem with the search? … do these
searches show results on any of the Costco official websites? If yes we need to optimize the search module, if not we
should show them a better search message … I fear they think the app is a joke."*

## Measured (production `app_usage_events`, 2026-12-03 → 12-07, read-only)

| Screen | Searches | Found nothing | Distinct words never found |
|---|---|---|---|
| Warehouse prices | 450 (50 shoppers) | 115 (**26%**) | 94 of 330 (28%) |
| Deals | 152 (25 shoppers) | 90 (**59%**) | 75 of 120 (63%) |

The admin panel overstates it in two ways:
- **"Found elsewhere" and "closest match" answers are recorded as 0** (`server.js`, `results: list.closest ||
  foundElsewhere ? 0 : total`). The shopper saw products.
- **Half-typed words are recorded as their own searches**: "playst", "burbu", "frotête de moine", "croiss".

## Why they found nothing (each checked by replaying it on the production API and against `products.search_text`)

| Cause | Examples | Share | Fix |
|---|---|---|---|
| **Deals searches the savings running now only** | "ps5", "lego", "pepsi", "cumin": all in the catalogue, none on sale | most of Deals' 59% | 4.2.0: "No saving on "ps5" right now", with a **See warehouse prices** button that carries the words |
| **A Business Centre** (802, 1775, 1723) sells another range | "lego", "blanket", "throw", "playstation", "frank and oak" | large | 4.2.0 already sends `elsewhere=1`: "Not sold here. Found at Costco warehouses only:" with the rows. 4.1.1 sends nothing, so it shows an empty list |
| **A filter left on** (On sale, In stock) | "playstation 5" at 503: 7 results, then 0 a minute later | some | 4.2.0: "No product matches your filters" + **Clear filters** |
| **A word written differently from the product name** | "bandaid" vs "Band-Aid"; "détecteur de fumée" vs "avertisseur de fumée"; "cat dry food kirkland" (no "dry" in the names) | some | Open: join-and-split compounds, a FR/EN synonym list, and "most words" when all words find nothing |
| **Sold at the warehouse, not in our catalogue** | "tête de moine" (0 products), "green pepper" at some warehouses | some | **A coverage gap of ours, never told to the shopper as Costco's** (Maxim, 2026-12-07: "we show the users the prices in their warehouses … it should be in our database if it is in the warehouse"). The empty message says: check the spelling, fewer words, or the item number. The logged misses are the harvest's to-do list |
| **An item number we have never seen** | "1714661", "1806356", partial numbers "21140", "5896" | some | The receipt's own item number is found once a receipt or tag names it |
| **costco.ca online-only** (sectional sofas: 95 in the catalogue, none in a warehouse) | "sectional" | few | `SEARCH_ONLINE_PRICES` is **off** in production. On (Maxim's switch), 4.2.0 shows them as "Online price at costco.ca" |

## Next steps (in order)

1. **Count what shoppers saw**: record found-elsewhere and closest as their own outcome (not 0), and merge a half-typed
   search into the finished one. The admin number then measures real misses.
2. **Done in Priceback #886:** synonyms (`shared/productSearch.SYNONYMS`, each measured) and leave-one-word-out for 4+
   words (`productSearchSql.mostWordsSql`); Deals lists the regular prices under a Costco search; empty-with-filters
   says how many products the filters hide. Still open: compounds beyond the synonym list, more FR/EN pairs.
   Originally: **Search the way people type**: compounds ("bandaid" ↔ "band-aid"), a small FR/EN synonym list (détecteur ↔
   avertisseur, couverture électrique ↔ electric blanket), and a fallback to the products matching most of the words.
   This changes `shared/productSearch` and its SQL twin `foldSql` together, proven on the logged searches.
3. **Maxim's switch:** `SEARCH_ONLINE_PRICES` on, once 4.2.0 is live (older builds never ask for it).
