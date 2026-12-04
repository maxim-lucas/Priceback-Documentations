# Warehouse positions: each warehouse on its own building (2026-12-01)

Companion to `Technical/Warehouse_Names.md`. A warehouse's position (latitude, longitude) is the point of **its own
Costco building**, found from **its own street address**. It is never another warehouse's point, never the site's
gas bar or pharmacy, and never a guess.

## Who reads a position

| Reader | Source | When a correction reaches it |
| --- | --- | --- |
| Admin price checker, "nearby prices" (`GET /api/admin/prices/nearby`, `services/adminNearbyPrices`) | `lib/officialWarehouses` → `backend/data/warehouses.json` | the backend deploy |
| Warehouse prices `nearby=1` / `businessCentres=1`: the app (`/api/me/warehouse-prices/history`) and the public prices site (`/api/public/warehouse-prices/history`) | `lib/nearbyWarehouses` → same file | the backend deploy |
| The phone's warehouse picker, nearest first (`GET /api/v1/warehouses.json`, cached 24 h) | `priceback.warehouses.latitude / longitude` | the boot seed (below), at the deploy |

Nothing else holds a copy: `shared/`, the web desk's synced `src/shared/`, and the app's bundled
`src/constants/costcoWarehouses.js` carry no coordinates. A warehouse without a position is skipped by
`nearbyWarehouses` and sorts last in the picker.

## The rule

1. **The curated list holds the positions**: `backend/data/warehouse-coords.json` (the geocode cache, keyed by number),
   merged into `backend/data/warehouses.json` by `scripts/gen-warehouses-json.js`. Both files carry the same value for
   every warehouse.
2. **A position comes from the warehouse's address** (`streetAddress` + `postalCode`, from costco.ca), geocoded by
   `backend/scripts/backfill-warehouse-coords.js` with OpenStreetMap Nominatim. Only an OSM `shop=wholesale`
   building named Costco counts: never a `fuel`, `pharmacy`, `fast_food` or `tyres` node, never a bare street. When the
   address lands on the street, the script takes the single Costco building within ~1 km of it, or nothing.
3. **Never guessed.** No building in OSM, no position. A warehouse that opened before OSM mapped it stays without one
   until a re-run finds it (`--refresh <codes>`).
4. **Never shared.** Two warehouses within 250 m are one geocode copied, not two buildings. The script refuses such a
   result, and `backend/tests/officialWarehouses.test.js` fails the build on one. Its message names each pair and says
   "DIFFERENT CITIES" for the worst kind. If two clubs are ever truly co-located, that test is the place to allow the
   pair explicitly.
5. **The DB follows the list at boot.** `db/seed.js` `seedWarehouses` writes the list's positions onto existing rows in
   one set-based `UPDATE … WHERE latitude IS DISTINCT FROM …`. It writes zero rows once healed and never clears a
   position. Nothing else writes one: `warehousesRepo.upsert` only fills a NULL, and request paths may not call it
   (CLAUDE.md, "Warehouses come from the official list only"). So a corrected position needs a deploy, not a
   migration.
6. **A position never changes a warehouse's identity.** Code, city, name, address and postal code stay as they are,
   so receipts, price rows and favourites linked to the warehouse are untouched.

### Re-geocoding

```bash
cd backend
node scripts/backfill-warehouse-coords.js --refresh 1798,1811   # or: --refresh all
node scripts/gen-warehouses-json.js     # only where data/warehouse-postal.json is present (else it drops addresses);
                                        # otherwise copy the new lat/lng into data/warehouses.json by hand
node --test tests/officialWarehouses.test.js tests/seedWarehousesGuard.test.js
```

Nominatim asks for at most one request a second and a User-Agent; the script does both. A cloud session needs
`nominatim.openstreetmap.org` in its environment's allowed hosts. It was added to the Default environment on
2026-12-01.

## Root cause, 2026-12-01 (PR maxim-lucas/Priceback#820)

**Reported:** warehouse 1775, "Business Centre", city Quebec, had lat 45.6229343, lng -73.5579155. That is Anjou in
Montreal, about 150 km from Quebec City. Was it a duplicate of Anjou under the wrong city?

**It was not.** costco.ca lists warehouse 1775 as the Quebec City Business Centre, 999 rue du Marais, Québec
G1M 3T9, opened 2025-12-05 (Narcity covered the opening on the former Réno-Dépôt site). The row's identity, address
and postal code were right; only the position was wrong.

**Why.** The first version of the script geocoded the text `"Costco <city> <name>, <province>, Canada"`, then
`"Costco, <city>"`, and kept Nominatim's first hit. Where a city has several clubs, the first hit is whichever Costco
point OSM ranks first, often the same one. "Costco Quebec Business Centre, QC" fell through to a Montreal hit. The
script had no address to work from then, and nothing checked that two warehouses differed. The audit found about 30
warehouses sitting on another warehouse's point, often its pharmacy or food court node:

- **Across cities:** 1775 Quebec BC on 1446 Anjou; 503 Quebec on 527 Montreal Marché Central; 1667 Newmarket and
  1668 East Gwillimbury BC; 512 Kitchener and 1248 Waterloo; 1316 Thorncliffe Park, 535 Downsview and 1655 Toronto NW.
- **Within a city:** Calgary N/S/SW (on Calgary E's building); Edmonton E/N/W/W BC (on Edmonton W's food court);
  Winnipeg E/S/BC; Mississauga C/N/BC; Markham and Markham E; Scarborough and Scarborough BC; Burnaby and Burnaby
  Willingdon; Saskatoon and Saskatoon S; Saint Hubert and Saint Hubert BC; Ottawa Gloucester BC on Nepean.
- **Hidden by the first pass:** 524 Etobicoke, 1217 Calgary E and 531 Mississauga S each held a point that turned out
  to be another club's building once that club was fixed. 1076 Rocky View was 32 km off. 257 Sudbury had no position.

**The check that found it** was offline: each position against its postal code's area centroid
(`src/constants/postalFsaCoords.js`, GeoNames). 503 and 1775 were 220–234 km from their own postal area.

**Fix.** All 35 positions were re-geocoded from the address, each match checked as a wholesale building. The table is
in the PR. The script was rewritten to the rule above, the seed heal was added, and the tests were added: the
shared-point test failed on the old data with 68 pairs and passes on the new.

**Effect** (the real `nearbyWarehouses` output): Quebec City's two clubs now list each other, Sainte-Foy and Lévis
as nearby, instead of Montreal's clubs. Anjou no longer lists Quebec's Business Centre at 0 miles. The phone's
nearest-warehouse order is right in Quebec City, Calgary, Edmonton, Winnipeg, Mississauga and Toronto.

## Open

- **1798 Windsor E** (6670 Catherine St) and **1811 Wasaga Beach** (345 Lyons Court) opened on 20 and 21 Nov 2026 and
  are not in OSM yet: no position. Re-run with `--refresh 1798,1811` later. Wasaga's street-level result fell in
  Stayner, 10 km off, which is why a street is never accepted.
- **1790 Lloydminster**: no Costco in OSM to check against. Its position is consistent with its postal area and is kept.
- **530 London N postal code**: stored `N4H 4L1`; the right code is N6H 4L1, which costco.com and Ontario Health
  list. costco.ca prints the typo, `collect-warehouse-postal.js` reads costco.ca, and the seed never overwrites a
  stored postal code. A fix needs a decision: override the source, and heal or hand-fix the DB row. Postal codes
  matter for the admin's per-address price checks.
- **156 Edmonton E has no address on file.** costco.ca: 13650 50 St NW, T5A 4Y3. Its position is that building now.
