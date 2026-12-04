# Product details: sizes, brand, colour, specifications, ingredients (2026-12-04)

**Asked (Maxim, 2026-12-04):** clothing shows no size as costco.ca does; *"any category has specific details and
informations should be included and filters update based on the categories"*; *"we also need the attributes if we dont
have them (brand, color, ...)"*; *"any product details should be saved because people ask about these and dont find
online"*; *"always privilege performance"*; *"check also if these attributes are in sameday costco official sources …
same for BC sources"*. Then: *"it should always be in the filters section and only by category"*, *"the filter should
show new options only if the loaded products … have different attributes"*, *"if you have 2 pants and both are large dont
show a filter for large size"*.

## Sources (measured 2026-12-04)

| Source | Gives | Cost |
|---|---|---|
| Same-Day listings, Costco + Business Centre (`catalog_items`, already stored) | size from the name or link (", XL", ", Size 9", "-x-large-1-each"), brand, pack | none |
| Same-Day `CrossRetailerProductDetailProductCoreInfo`, Costco + BC | brand as written, fine category ("Women's Coats and Jackets"), ingredients / directions / warnings, description | ~0.5 kB per product per language. **French gives the same English text** (only the headings are French) |
| costco.ca + costcobusinesscentre.ca product pages | Specifications table (colour, model, material, weight, container size …), description, feature bullets, nutrition, rating | the reader stops after the Specifications + nutrition tables, ~25 % of a 1.8 MB page (was ~20 %) |

Every size is its own item number (and its own Same-Day product): sizes are attributes of separate products, never
variants of one.

## Storage: migration 0078 `product_details` (performance first)

One row per product, JSON; a separate 1:1 table so the `products` row every query reads does not grow.

- `details`: one part per source, each written whole by its source (`sameday`, `sameday_core`, `costco_ca`).
- `facets`: the filterable attributes, flat and English, merged **in the same statement** that writes a part
  (Same-Day listing < Same-Day product info < costco.ca). GIN `jsonb_path_ops`.
- Every write is one statement per batch and never reads first (`productDetailsRepo.writePart`). The product page reads
  one row by key; a list reads `facets` for its products in one query per (cached) list build.
- Why not one row per attribute: ~200k rows, a join or GROUP BY per filter, many rows per product page; JSON wins on every
  read path; the only cost is less convenient ad-hoc SQL.

## The one rule: `backend/lib/productAttributes.js`

Labels EN/FR → codes (unknown → slug, nothing dropped), size parsing and order, `FACETS`, the costco.ca page parser,
Same-Day's product-info part, `shopperDetails` (the product page's shape) and `attributeFilters`:

- **Only inside a category.** No category → no attribute filter.
- **Only when the listed products differ:** a key needs two values or more (two pants both Large → no size filter).
- **A brand value needs two products** in the list. A picked value stays offered.

## Jobs

- Weekly Same-Day run → the listing part (`fillFromSameday`, ~3 s, no request); every details pass starts with it too.
- Weekly costco.ca run → every page it reads writes its costco.ca part.
- Night details passes (`catalog_sources` mode `details`, disabled, run by the night runner **after every price shard**):
  `costco_ca_details`, `costco_business_centre_details` (1,500 products a night), `sameday_costco_details`,
  `sameday_business_centre_details` (2,000 a night, EN then FR). New products first, then the oldest; written every 50;
  saved before any stop (`lib/harvestStop`). Prod run 153 was stopped by a deploy after 150 products: all 150 saved.

## Where it shows

- Product page (app `ProductDetailsCard`, web `DetailsSection`): category, rating, description, specifications,
  features, ingredients / directions / warnings, nutrition. French when the source gave it.
- Lists: a size chip on rows; the category's filters in the **Filters sheet** (app) / the **filters side panel** (web),
  never on the main page.

## Open

- Colour and other filter values are English (the sources' facets); a French phone shows "Black".
- Same-Day's French product info repeats the English text.
- PRs: Priceback #851, #852, #853, #854; Priceback-Prices #36, #37.
