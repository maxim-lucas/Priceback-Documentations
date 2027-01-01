# Store pictures of PriceBack 4.3.0

The App Store and Google Play pictures, English and Quebec French, and the tool that draws them. **In the stores since
2026-12-31** (they become public when Maxim publishes 4.3.0). They replace `../app-store-screenshots/` and
`../app-renders-4.0.2/`.

Every screen is drawn by the app's **own components and its own texts**, from the source of the release, in a browser.
So a picture can't show a button, a word or a screen that the app does not have. The shopper, the prices, the item
numbers and the products are made up (`src/demo.js`, drawings in `art/`): no customer data, no brand, no store logo.

## Which pictures

| Where | Files | Size |
|---|---|---|
| App Store, iPhone 6.9" (smaller iPhones use them too) | `store/apple/{en,fr}/01…10` | 1320×2868 |
| App Store, Header (iOS 27 and later) | `store/apple/{en,fr}/header.png` | 3840×1646 |
| App Store, Search Results (iOS 27 and later) | `store/apple/{en,fr}/search-results.png` | 3840×2560 |
| Google Play, phone, 7" and 10" tablets | `store/play/{en,fr}/01…08` | 1080×1920 |
| Google Play, feature graphic | `store/play/{en,fr}/feature-graphic.png` | 1024×500 |

The captions, in both languages, are in `Publishing-Compliance/App_Store_Listing_Copy.md` ("Pictures"). The order is the
one Maxim gave on 2026-12-31: price drops first, then the shopping list, the warehouse's prices, hidden savings, deals,
the scan, the claim, Best Buy, the savings, and everything on one list.

## Draw them again

Once: Node, Python with `playwright` and `Pillow`, Google Chrome, then `npm ci --legacy-peer-deps --ignore-scripts` here.
`APP_DIR` is a checkout of the app **at the release tag**, with its `node_modules`.

```bash
APP_DIR="D:/path/to/priceback-at-the-tag" node build.mjs     # out/bundle.js, from the app's source
python make_page.py                                          # out/index.html: fonts, and the clock fixed to one day
python render.py                                             # out/png: every screen and every part, EN and FR
python store/shoot.py                                        # store/: every picture at its exact size
```

One picture: `python render.py list,push fr`, then `python store/shoot.py apple-2,play-2,feature fr`.
To look at many at once: `python sheet.py out.png 300 5 store/apple/en/*.png`.

- The captions and the layout are in `store/slides.js` and `store/slides.html`; the data in `src/demo.js`; what the
  server would answer in `src/server.js`.
- A new screen: add it to `src/screens.jsx` with the app's real screen, and to `SCREENS` in `render.py`.
- `render.py` and `shoot.py` stop on a page error, a missing picture or a wrong size.
- `out/png/` is not in git: the commands above make it again.

## Rules the pictures follow

- **Nothing that the release does not do**, including the small text inside a screen. The earlier Apple set said "no
  tracking" and "coming soon", and the earlier Play set showed stores the app does not support.
- "Hidden savings" shows clearance and manager markdowns found in the warehouse, never a saving from the flyer.
- No retailer logo. Costco and Best Buy are named in the captions, and the last picture says that PriceBack is
  independent.
- No free period, no guaranteed refund, no "best" or "#1".
- **Header and Search Results (Apple):** no price, discount or offer, no web address, no other store's logo; no
  transparency. The words must stay inside the safe area: Header 1646×661 at x 1097, y 493; Search Results 2168×1030 at
  x 836, y 765.
- **Feature graphic (Google):** no price words, nothing important near the edges.

## Uploading

- **Google Play mixes up the order when several files are uploaded at once.** Upload them to the library, then tick
  them one by one in the right order and press "Attach to listing". Do it for phone, 7" and 10".
- **App Store Connect keeps the order** of the files given (ten at once is fine, under 10 MB in all).
- Apple: French (Canada) and the smaller iPhones take the pictures by themselves. Check that no iPad or "iPhone Duo"
  picture is left: the app is for iPhone only.
- Google Play asks whether pictures were made with AI. It was left unanswered on 2026-12-31 (the release was approved):
  the answer is Maxim's.
- Reload the page afterwards and look at each language again.

## Next

Once 4.3.0 is public, Apple's **Product Page Optimization** and Google's **store listing experiments** can compare these
pictures with another set on real visitors, at no cost. Try the first picture first: it is the one seen in the search
results.
