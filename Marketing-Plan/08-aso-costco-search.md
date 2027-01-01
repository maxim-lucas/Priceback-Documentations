# Store search: being found for "costco", "best buy" and what the app does

Rewritten on 2026-12-31 with 4.3.0 (first version: 2026-09-30). The texts themselves are in
`Publishing-Compliance/App_Store_Listing_Copy.md` and `Play_Store_Listing_Copy.md`; the pictures in
`app-renders-4.3.0/`. This file says **why** they are written that way, and where we stood before.

**Asked by Maxim, 2026-12-31:** appear when people search for Costco or Best Buy, and for what the app does, *"without
losing our ranking now"*; name every feature, price drop detection first, then the shopping list; *"the main target is
to maximize the downloads to increase the income (subscription, credits and ads revenue)"*.

**What to expect.** For the bare words "costco" and "best buy", the stores' own apps stay first; nobody can change that.
The places to win are the longer searches: costco price drop, costco price adjustment, costco refund, best buy price
match, price drop tracker. On the App Store we are already in the first ten for most of them.

## What each store reads

| Store | It searches in | Costco and Best Buy |
|---|---|---|
| App Store | the name (30), the subtitle (30) and the keywords (100). **Not** the description | never in the name or the subtitle (5.2.1). They are in the keywords, and were already in the approved live version |
| Google Play | the title (30), the short description (80) and the **full description** | never in the title. In the short and the full description, with the sentence that says we are independent |

On both, **the downloads, the ratings and how long people keep the app** count as well, not only the words. Apple may
also read the words inside the screenshots; it is not proven, so the captions use the search words anyway.

## Where we stood on 2026-12-31, before the new texts

Canada, measured with `tools/store-rank.js`. Apple's numbers come from its public search service; the App Store app can
order a little differently.

**App Store, English**

| Words | Position | Words | Position |
|---|---|---|---|
| priceback | 1 | costco refund | 8 |
| price drop refund | 1 | price drop tracker | 28 |
| best buy price match | 1 | costco receipt | 31 |
| best buy price drop | 1 | costco deals | 34 |
| price adjustment | 5 | price match | 84 |
| costco price drop | 5 | refund | 94 |
| price drop | 6 | costco | 115 |
| costco price adjustment | 7 | | |

Absent: best buy, costco canada, price tracker, receipt scanner, receipt, grocery deals, savings, warehouse deals,
shopping list, hidden savings, costco shopping list.

**App Store, French**

| Words | Position | Words | Position |
|---|---|---|---|
| remboursement costco | 8 | baisse de prix | 20 |
| ajustement de prix costco | 10 | reçu | 58 |
| baisse de prix costco | 12 | remboursement | 75 |
| ajustement de prix | 16 | | |

Absent: costco québec, promotions, économies, circulaire, aubaines, rabais, comparateur de prix, liste d'achats, liste
d'épicerie.

**Google Play, English:** priceback 1, best buy price match 27, price drop refund 29. Absent from the thirty or so apps
shown for everything else, "price drop tracker" and "costco shopping list" included.

What people type on the App Store, from Apple's own suggestions: costco canada, costco same day, best buy canada, price
tracker, price drop alerts, price match, receipt scanner, receipt tracker, flyers canada, grocery flyers.

## What changed with 4.3.0, and why

| Change | Why |
|---|---|
| Apple English keywords: "price drop", "price adjustment", "price match" cut into single words, each written once; `canada`, `tracker`, `list` added | Apple joins the words by itself. Writing "price" four times wasted about 18 of the 100 characters. **Every word of the old list is still there** |
| Apple English subtitle kept: "Track price drops, get refunds" | it holds "price", "drops" and "refunds", the words of our best positions. Not worth the risk |
| Apple French subtitle translated ("Baisses de prix, remboursement") | the French page showed an English subtitle |
| French (Canada) page added, with its own keywords: `rabais`, `circulaire`, `épicerie`, `liste`, `best buy` | new words, while the "French" page keeps the old ones |
| Play short description: "Costco & Best Buy price drop tracker: money back, shopping list, hidden savings" | the strongest text after the title; the old one had no "tracker", no list, no savings |
| Play full description: every feature, in order, with the words people type | Google reads all of it |
| New pictures, the first one being the price drop | people decide on the first pictures: this is the step from "seen" to "downloaded" |
| Play tags: Personal finance instead of Self-help and Social | the tags decide which similar apps we are shown with |

**Feature order, everywhere** (Maxim): price drop detection, shopping list, warehouse prices, **hidden savings** (savings
in the warehouse that are not in Costco's official flyer), deals, receipt scanner, claim steps, then the rest.

## What is left, strongest first

1. **A longer name.** The closest rivals all have a description in their name; ours is one word. Proposed for both
   stores: **"PriceBack: Price Drop Tracker"** (29 of 30). It would put "price drop tracker" in the field that counts
   most, and free `price`, `drop` and `tracker` in Apple's keywords for other words (flyer, scanner, alert). Apple
   accepts a new name only with a new version. **Maxim's decision.**
2. **Ratings.** Since 4.2.3 the app asks for one after the second claimed receipt (`services/reviewPrompt.js`). Answer
   every review.
3. **Downloads from outside:** the website, the videos, the social pages, each with its own `priceback.ca/app?s=…` link.
4. **Compare pictures on real visitors**, free on both stores, once 4.3.0 is public.
5. Apple's Custom Product Pages: one for Best Buy, one for the shopping list, linked from the matching posts.

## Measure again

Two weeks after 4.3.0 is public on each store, then once a month:

```bash
node Marketing-Plan/tools/store-rank.js > ranks.txt
```

Add a dated column here. If a word that was in the first ten falls by more than ten places and stays there for two weeks,
put its old text back: the earlier texts are in the git history of the two listing files. Look at the downloads in App
Store Connect (Analytics → Sources → App Store Search) and Play Console (Store analysis) next to the positions: the
position is only the means.

## Website

`/blog/tutorials` (and `-fr`) shows every video of the @priceback channel by itself, about fifteen minutes after it is
uploaded, through `/api/tutorials`. Titles and descriptions are the ones on YouTube: write each in the video's language.
