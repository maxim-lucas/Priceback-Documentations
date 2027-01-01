# PriceBack 4.0.2 app renders and store screenshots

> **The store pictures here are replaced since 2026-12-31 by `../app-renders-4.3.0/`.** The ad and video renders
> (`out/png`, `ads/`) stay usable; check each text against the current app first.

Exact renders of the 4.0.2 design, for ads, video overlays and the store listings. They are not
mock-ups: each screen is drawn by the app's **own components** (`src/components/spaces/*`, and for
Best Buy and the onboarding the real `StoreSpaceScreen` and `SlideStep`) in a browser through
react-native-web, laid out exactly as the screen file lays them out, with production data.

## What is here

| Path | What |
| --- | --- |
| `out/png/{en,fr}/deals.png` | Deals tab, Costco Gloucester #1362, the 10 biggest savings (exact `/api/deals` query, 2026-12-01, 407 live) |
| `out/png/{en,fr}/warehouse.png` | Warehouse prices, Gloucester, search "fanttik" |
| `out/png/{en,fr}/toclaim.png` | To claim on 2026-11-16: the real Ho-Ya soy sauce drop (Costco, bought Nov 15 at $8.49, $2.00 off from Nov 16) |
| `out/png/{en,fr}/lock.png` | Lock screen with the real `verifiedDrop` push (`backend/priceDropNotifier.js`, `lib/pushI18n.js`) for that drop |
| `out/png/{en,fr}/toclaim_bb.png` | To claim on 2026-11-21 with Best Buy live: Ho-Ya $2.00, Samsung 85" TV $851.02, AirPods Pro 3 $20.00 = $873.02 (real drops, all since claimed) |
| `out/png/{en,fr}/lock_bb.png` | The real $851.02 TV push, 2026-11-18 |
| `out/png/{en,fr}/bestbuy.png` | The Best Buy store space, drawn as shoppers will see it once `stores.enabled` is on (pre-launch content) |
| `out/png/{en,fr}/ob1..ob4.png` | The four onboarding slides; `ob*_stage.png` is each slide's artwork, cropped |
| `store/out/app-store/{en,fr}/` | 7 App Store screenshots, iPhone 6.9", 1320x2868 |
| `store/out/google-play/{en,fr}/` | The same 7 for Google Play, 1080x2340 |

All PNGs are 3x (1170x2532 for a 390x844 screen).

## Store screenshots

Styled like the app's onboarding: caps pill, Inter Tight headline, the four onboarding stage colours.
Slides 1-3 and 7 use the app's own onboarding copy (`onboarding.s*` keys); 4-6 are new copy in EN and FR.

1. Price drop alerts (lock screen, Ho-Ya) · 2. Claim at the store ($873.02, Costco + Best Buy) · 3. Scan (onboarding
art) · 4. Warehouse deals · 5. Warehouse prices · 6. Best Buy (the $851.02 TV push) · 7. All your stores, with the
"independent app, not affiliated" line · 02b: slide 2 with Costco only ($2.00).

Rules carried over from the published set (`../app-store-screenshots/`): no Costco logo, no free-period
wording, no guaranteed-refund claims, the not-affiliated line on the last slide.

**Hold slides 2, 6 and 7 until Best Buy is live** (they show Best Buy drops or say "Costco and Best Buy
today"). Before that, upload 1, 02b, 3, 4, 5.

Every drop shown is one of Maxim's own, as the app recorded it (`price_drop_notifications`). The Nov 8
burrata is deliberately not used: it was bought already $4 off, so under rule 8f it is not a drop.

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

## Ad demo screens (Dec 2026 ads)

`toclaim_jump.png` and `lock_jump.png` show the real Gloucester saving on the Fanttik T9 Apex Jump Starter (shelf $139.99, $30 off Nov 27 to Dec 6, production `savings` table) for a shopper who bought it on Nov 20 at the shelf price. It is a demo scenario for the ads with a fictional presenter, not a real user's purchase. Render with `python3 render.py toclaim_jump,lock_jump en`.
