# PriceBack 4.0.2 app renders and store screenshots

Exact renders of the 4.0.2 design, for ads, video overlays and the store listings. They are not
mock-ups: each screen is drawn by the app's **own components** (`src/components/spaces/*`, and for
Best Buy and the onboarding the real `StoreSpaceScreen` and `SlideStep`) in a browser through
react-native-web, laid out exactly as the screen file lays them out, with production data.

## What is here

| Path | What |
| --- | --- |
| `out/png/{en,fr}/deals.png` | Deals tab, Costco Gloucester #1362, the 10 biggest savings (exact `/api/deals` query, 2026-12-01, 407 live) |
| `out/png/{en,fr}/warehouse.png` | Warehouse prices, Gloucester, search "fanttik" |
| `out/png/{en,fr}/toclaim.png` | To claim, as on 2026-11-28: Bella Casara Burrata +$4.00 and Cremini Mushroom +$1.50 (a real Nov 8 receipt, real official savings) |
| `out/png/{en,fr}/lock.png` | Lock screen with the real `verifiedDrop` push copy (`backend/priceDropNotifier.js`, `lib/pushI18n.js`) for the Cremini drop |
| `out/png/{en,fr}/bestbuy.png` | The Best Buy store space, drawn as shoppers will see it once `stores.enabled` is on (pre-launch content) |
| `out/png/{en,fr}/ob1..ob4.png` | The four onboarding slides; `ob*_stage.png` is each slide's artwork, cropped |
| `store/out/app-store/{en,fr}/` | 7 App Store screenshots, iPhone 6.9", 1320x2868 |
| `store/out/google-play/{en,fr}/` | The same 7 for Google Play, 1080x2340 |

All PNGs are 3x (1170x2532 for a 390x844 screen).

## Store screenshots

Styled like the app's onboarding: caps pill, Inter Tight headline, the four onboarding stage colours.
Slides 1-3 and 7 use the app's own onboarding copy (`onboarding.s*` keys); 4-6 are new copy in EN and FR.

1. Price drop alerts (lock screen) · 2. Claim at the store · 3. Scan (onboarding art) · 4. Warehouse deals ·
5. Warehouse prices · 6. Best Buy · 7. All your stores, with the "independent app, not affiliated" line.

Rules carried over from the published set (`../app-store-screenshots/`): no Costco logo, no free-period
wording, no guaranteed-refund claims, the not-affiliated line on the last slide.

**Hold slides 6 and 7 until Best Buy is live** (they say "Now tracking Best Buy" / "Costco and Best Buy
today"). Before that, upload 1-5 only.

## Product photos

The renders were made in an environment that could not reach the product-image CDN, so the rows show
the app's own no-photo placeholder (`ProductImage`). The data carries the real image URLs: render on a
machine with internet and the photos load by themselves.

## Rebuild

```bash
npm ci
python3 make_page.py              # out/index.html (fonts, fixed clock)
node build.mjs                    # out/bundle.js from ../../../Priceback/src (or APP_DIR=...)
python3 render.py deals,warehouse,toclaim,lock,bestbuy,ob1,ob2,ob3,ob4 en,fr
python3 store/render_store.py     # the 7 store slides, App Store + Google Play, EN + FR
```

- Needs Python Playwright and Chrome (`/usr/bin/google-chrome`).
- `?now=` fixes the clock per screen (`render.py` `NOW`), so deadline chips are reproducible.
- `stubs/` replace native-only modules (AsyncStorage, auth, expo-*, navigation). Nothing in the app repo is changed.
- New screen: add a component to `src/screens.jsx` that copies the screen file's layout and uses its real components, and real data in `src/data.js`.
