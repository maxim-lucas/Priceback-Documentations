# Reel production rules (PriceBack)

**Every session that makes PriceBack video content reads this file first and follows all of it.** These are Maxim's rules, given on 2026-12-01. Change a rule only when Maxim asks. When he adds one, add it here in the same session.

The video tool is Higgsfield. Use the free-trial unlimited generations only (`use_unlim: true`), never credits. If unlimited is refused, stop and tell Maxim.

> **Generation rules for a one-shot reel (no cutting) live in [`Higgsfield_OneShot_Reel_Guide.md`](Higgsfield_OneShot_Reel_Guide.md).** Read it before every Higgsfield request.

## 0. Process: do not waste work

1. **Analyze before generating.** Settle the product, the drop, the dates, the receipt, the presenter and the script first, then generate.
2. **One video for approval first.** Get Maxim's approval of the presenter stills, the script and one finished video before making more.
3. **Edit in post, on the raw Higgsfield clip.** The generation itself carries no text, captions, logos, app screens or cards. That way the raw output can be re-edited at any time without regenerating.
4. **Audit every take before delivery.**
   - Transcribe it (faster-whisper `medium`, primed with the script) and compare it to the script word by word. A mispronounced word, brand or number rejects the take.
   - Check frames for the product, the receipt, the hands, the setting and the skin.
5. **No packaging or zipping** unless Maxim asks. Deliver links or files.

## 1. Scenario: real, varied, and still valid when posted

1. **Real products, real drops, matching brand.**
   - Every product, price, saving and date comes from production data: the `savings` table, plus the shelf price (`product_regular_prices`, kind 1) for that province.
   - Prefer savings of $8 or more per item.
   - The product on screen is that exact product. Use the retailer's real product photos as image references, never an invented box.
2. **Future-proof dates.**
   - Every scenario is set at least 2–3 weeks ahead: the time it takes to prepare and post the campaign.
   - Purchase date, drop, claim deadline and "days left" must still be valid on the posting day.
   - Example of what went wrong: a TV bought in October was already out of its window.
   - Pick savings that started recently and run past the posting window.
   - The purchase is the day before the saving starts, at the shelf price.
   - The claim window closes ON purchase + 30 days, exclusive (`trackingWindow`).
3. **Every video is a different case and a different product.**
   - Never reuse an example. The Fanttik jump starter appeared in every Dec 1 video, and all those videos were deleted.
   - Vary the angle, the speech and the feature shown.
4. **Each language version is its own video.** A French video is not a translation of the English script pasted as-is.
5. **Cover every feature across the series:**
   - warehouse prices;
   - in-warehouse deals;
   - stock by warehouse;
   - price-tag scan cross-reference;
   - receipt-scan drops;
   - deals that match past receipts;
   - Best Buy drops;
   - more stores coming.
6. **The real claim order (Costco):**
   1. Buy at full price.
   2. Scan the receipt once, at home.
   3. A PriceBack notification arrives within 30 days.
   4. The shopper is at Costco anyway for groceries, or returning something, and stops at the membership counter with the receipt while the item is still on sale.

   Never claim from home, on an old receipt, or on an item that was already discounted when bought (rule 8f).
7. **The cart is already full of today's groceries** when the shopper claims. Nobody goes to Costco only to claim. The product being claimed is never in the cart.
8. **Small drops add up.** A $3 drop feels like nothing, but over the weeks drops add up: $3 + $15 + $5 + $12 = $35 CAD.
9. **Canada only.** Prices are Canadian dollars. Cash never appears, because the models draw US bills.

## 2. Store props: exact designs

1. **Receipts look exactly like the store's real ones, and are as long as real ones.**
   - **Costco:** the thermal black COSTCO WHOLESALE logo, then the warehouse name, number and address. Then a member line, item number + abbreviated name + price + `H` tax flag, SUBTOTAL / TAX, and `**** TOTAL` in a black inverted bar. Then the bilingual card block (`COMPTE`, `DATE/HEURE`, `MONTANT`), `TOTAL NUMBER OF ITEMS SOLD = n`, a barcode, Thank You / Merci, and `Whse / Trm / Trn / OP`.
   - **Best Buy:** the black BEST BUY logo, store address, `S- R- BUS.DATE`, `SALE`, item + SKU + price, SUBTOTAL, `TAX HST 13.00% of …`, TOTAL, card. Never in colour.
   - Costco receipts are long and narrow: a real trip has about 20 items. The arithmetic must close: subtotal, HST 13% on `H` lines only, total.
   - Generator: Higgsfield sandbox `/home/user/pb/v4/receipt.js` + `receipt_gen.py`. Logo: Wikimedia `Costco_Wholesale_logo_2010-10-26.svg` filled black. References: Maxim's own receipts on the admin desk (Gloucester #1362, Gloucester BCTR #802) and his Best Buy Orléans receipt.
2. **Fake identifiers, random but realistic.**
   - Member numbers, card digits, reference, invoice, terminal, transaction, operator and barcode are all random.
   - Never a real member number, and never a pattern like 1234567890.
3. **Shelf price signs render the exact real design.** Take it from real price-tag photos (admin desk, Tag reviews), never an invented sign. If the exact sign can't be shown, leave it out of the scene.
4. **Physically correct store.**
   - Chilled items come from the walk-in cooler.
   - Claims happen at the membership counter near the entrance.
   - The setting always makes physical sense.
5. **The video model never draws a brand mark that stays on screen (Maxim, 2026-12-01).** Wave 1 showed the same receipt black in one shot and in colour in the next, and the store sign as "COSTCO" in one video and "COSCO" in another. Seedance can't keep a logo consistent even with the exact reference, so no generated logo is trusted:
   - **Store signs are kept out of the shot in the prompt.** Frame the aisle toward the racking and pallets. Say "no store signs, no banners, no red-and-blue logo anywhere, no lettering on the walls". At the service desk, the camera faces the staff and the counter, not the sign above it.
   - **The receipt never faces the camera in the prompt.** She holds it folded, or the printed side faces the staff or her cart, and it is never raised toward the lens. When the receipt must be read on screen, it is our own render (`receipt.js`) as an app card or a composite, never the model's paper.
   - **Packaging and boxes turn their labels away** ("no readable words on any box or bottle"). Wave 1 printed "VOLEOSE" on a water case.
   - **The claim desk is not generated.** Asked for "the membership service desk, not a checkout", Seedance drew a checkout lane (belt, registers, lane numbers, hanging signs) in 4 of 5 takes (401, 407, 416, 417). The story ends in the aisle, receipt folded in hand: "on the way out, I get my $100 back at the membership desk". The app's to-claim card is the proof on screen.
   - **Post fixes must be invisible, or the take is rejected (Maxim, 2026-12-01 18:36).** On the first delivered batch:
     - The 403 freeze-frame over the receipt read as "a cut and a bug in the middle".
     - The 415 blur left shady areas around the presenter and around the warehouse exterior.
     - So: no freeze-frames, no mid-line jump cuts and no visible blur patches. A take with a sign, logo or receipt problem that can't be fixed invisibly is regenerated, not patched. A clean cut on a shot change, or an app card that naturally covers a corner, is fine.
   - **POV phone videos (Maxim, same review of 406):**
     - Short and straight to the point: about 12–15 s, three tips at most, no slow intro.
     - Every second has to add value.
     - The phone is held steady from a locked, stable angle (phone on a stand, or both hands braced), so the screen replacement never jitters.
     - The screen follows the camera: the preview shows what the phone's lens would see as it moves (the receipt sliding into the frame, moving as the phone moves, the green frame staying fixed). It is never a still image pasted in.
   - **Post check, every clip, before the edit:**
     - `signblur2.py`: finds a red sign with white letters (never lips or skin) and blurs it into the background. Blurred like depth of field.
     - `fixlogo.py <in> <out> <t0-t1,…>`: finds an AI receipt logo (red box + blue bar) and replaces it with the real black thermal logo, keeping the hands over it.
     - A contact sheet every 0.4 s around each receipt and sign moment, and every 2 s over the rest. A clip with a coloured logo, a misspelled brand or a readable invented word left on screen is not delivered.

## 1b. No two reels alike (Maxim, 2026-12-02 01:03)

Waves 3 to 5 were "copy-paste": the same woman explaining one product's drop while walking down an aisle, the cart rolling by itself, and the same hook-card-card-end edit. Every new reel must differ from every reel already made on all four of these:

1. **Scenario: the savings story.**
   - One big item, one drop.
   - One grocery receipt hiding many small drops over the 30-day window: a drop or two every week, so 6 to 10 drops add up. Real case: a receipt from Nov 8 at Gloucester picked up 10 drops in 4 weeks (Dawn, Finish, Kirkland shrimp; Activia, Kicking Horse coffee, Dove; Kirkland chicken, Oikos, Rougemont; Beemster), $38.70.
   - Several drops landing on the same Sunday morning.
   - A return and a claim on the same trip.
   - Checking the warehouse price and stock before driving.
   - Totalling a year of claims.
   - A skeptic friend converted.
   - A gift bought early.
   **Vary WHEN the drop happened (Maxim, 2026-12-02 10:06).** Waves 7 to 9 all said "the next day it dropped", because every purchase was set the day before the Nov 23 savings. Never repeat a timing within a wave. Use real savings whose start dates allow a real gap, and set the purchase date from it:
   - 5 days later;
   - a week and a day later;
   - 12 days later;
   - nearly three weeks later, "I'd forgotten about it";
   - 29 days later, two days before the 30-day window closed;
   - the notification arriving while she's at Costco for something else;
   - the drip receipt.

   Query: `savings` where `valid_from` is not the batch date (Nov 14, 18, 20 and Dec 1 starts exist). The past tense "last month" is fine for recaps.
2. **Act and setting.** Mix every wave: about half at Costco (the proven home → aisle selfie format of 426 to 435, with no full-label cart in the foreground) and half at home or in the car. Use many places:
   - unpacking groceries in the kitchen;
   - pinning the receipt to the fridge;
   - morning coffee as notifications come in;
   - loading the trunk in the parking lot;
   - two friends at a kitchen island;
   - the dining table with the family budget;
   - the couch at night;
   - a POV of the app.
3. **Camera.** Mix these:
   - selfie;
   - a friend filming her;
   - a static tripod shot at a table;
   - top-down hands;
   - over-the-shoulder.
   
   Physics stays real: a cart moves only when she pushes it with a hand on the handle. If she is filming and walking, she walks without a cart, or the cart stays parked.
4. **Edit and animation.** Each concept gets its own motion design, never the same template twice in a row:
   - a weekly timeline that adds drops week by week, with a running total;
   - notifications stacking one after another;
   - the receipt with its items lighting up one by one;
   - a dialogue edit with speaker-coloured subtitles;
   - a big counter;
   - a POV screen with the live app.
   
   **Notification cut-outs:** made with `fixnotif.py`, which floods the dark wallpaper out, anti-aliases the edge and trims to the bubble. They are placed with `alpha: true` (no extra radius, no box shadow). The end card uses `filter: drop-shadow`, never `box-shadow` on a rounded image: a box-shadow or a smaller radius leaves black corners.
   **Animation set in `edit_v4.jsx`** (since 2026-12-02): every card takes `anim`, one of:
   - `pop` (the old default);
   - `slideDown` (a real phone banner from the top, placed at y ≈ 150);
   - `slideIn` (from the side);
   - `rise` (slow);
   - `hold` (fade only).

   Subtitles take an optional `color` (dialogue: one colour per speaker). The hook takes `style: "card"` (a white card with dark text) as well as the lime kicker. When a card is at the top, check that `fixsubs.py` did not move a subtitle up under it: it moves a subtitle by time overlap, not by position.

   **The aisle costs us takes (wave 5 audit, 2026-12-02):** 4 of 6 aisle reels were rejected:
   - 502, 506: garbled brand text on milk and cartons in the cart ("CASSP", "Cassco");
   - 505: the printed side of the receipt held to the camera for 20 s;
   - 504: an empty cart rolling toward the camera with nobody pushing it, plus a garbled milk label.

   A full cart in the foreground means Seedance draws fake labels. Home, car and parking-lot settings with plain or turned-away products pass far more often.
   **Edit rules from Maxim's 2026-12-02 12:01 review:**
   - **No payoff text in the first seconds.** The hook overlay showing "$100 back" at 0 s killed the curiosity. Her spoken opening is the hook. No text over the first ~3 s. The amount first appears when she says it (the notification card), integrated into the moment.
   - **Cards never cover the face.** `placecards.py` detects the face at each card's time and puts the card below the chin if there is room, otherwise above the head.
   - **No abrupt endings.** Never end on the last word. The end card dissolves in over ~0.6 s, starting just after the last word. Prompts ask for "after her last line she smiles and holds about one second in silence".
   - **Every presenter says PriceBack in the video**, naturally, as the reason she got the money ("Price-Back caught it", "It's Price-Back", "I only know because of Price-Back"). The end card alone is not enough. Waves 10 and 11 forgot it: never again.
   - **Raw takes are re-edited, never regenerated:** a delivered reel with an edit problem gets a v2 from its raw file. The same idea is not generated again; new takes are always new ideas.
   - **No jump cuts inside a take (Maxim, 2026-12-02 17:18).** Shortening every pause with cuts (`tighten.py`, 14:40) made the reels jumpy, with no transitions and reactions chopped. Maxim wanted the dead air avoided *at generation*, not cut out in the edit.
     - Edit: one continuous take. Only the silent head before her first word and the tail after the end-card dissolve are trimmed (`trimonly.py`). Cutting between two scripted shots (home → aisle) is still fine.
     - Generation: the prompt asks her to speak continuously, no silent pause longer than half a second, reactions quick and lively while she keeps talking. Write enough script to fill the clip (about 55–65 words for 30 s).
   - **No product box held to the camera, and no big brand logo on the product.**
     - Wave 11 lost 2 of 3 takes this way: 1103's shaver box front came out as garbled words ("Fhcidure Waeer"), and 1101's vacuum logo read "Sicsrk" instead of Shark.
     - Show the product out of its box, at an angle where its logo is small or turned away, or not at all: the app card names it.
     - Wave 13's Costco take (1303) has no product in frame for this reason.
5. **Speech.**
   - Open differently every time: a question, a confession, a number, a dialogue line.
   - Give the presenter one real feeling.
   - Never reuse a line from an earlier reel. "Price-Back told me", "on the way out", "membership desk" and "that's two weeks of groceries" are now used up as stock phrases.


## 0b. Content direction (Maxim, 2026-12-02 22:17 ET)

Maxim: *"target the most highest savings, TVs for 600$, airpods for 70$, dyson for 200$ or more … dont mention the dates anymore in the reels … always with scenario variations. save these guidlines too"*

1. **The biggest real savings first.** Pick the largest real drops in the data: TVs ($300–600), Dyson ($200–300), laptops ($300–400), drones, soundbars. Small drops ($10–40) only when the story is "small drops add up".
2. **No calendar dates in the reel.** Not spoken, not in a subtitle, not on an end card. Say relative time only: "I bought it eleven days ago and today it dropped", "this week it dropped". The rendered app cards keep their real "N days left".
3. **Scenario: the missed drop.**
   - Someone finds out, too late, that the price dropped and went back up, and missed $200 or more because they did not know PriceBack yet.
   - Real basis: the Samsung QN80H 65" was $600 off for one day only, then went back up.
   - The feeling is regret turned into a tip ("if I'd had Price-Back…"), never shame.
4. **Scenario: what is free.** In some reels, not all:
   - The tools are free. The warehouse savings finder shows the hidden savings at your own warehouse, live.
   - Price-drop alerts are free to try: one week of Unlimited (unlimited drops), or free credits worth about $5 of drops with no time limit.
   - Wording must match the app (the `trialChoice.*` strings, `FREE_TRIAL_CREDITS` 75 = about $5 of drops at 15 credits per $1).
5. **Scenario: other stores, not only Costco.** After the Black Friday sales, some items go even lower at any store to clear stock, and nobody notices except PriceBack.
   - Example: Best Buy. Maxim's real Best Buy drop was a Samsung 85" that dropped $851.02, 21 days after he bought it.
   - Check first: Best Buy is still `enabled = false` (admin preview). A Best Buy reel is posted only once Best Buy is on for shoppers.
6. **Vary everything** (still §1b): setting, opener, feeling, presenter, who speaks, how the drop is found.
7. **End card v2 is the approved design** (Maxim, 22:25: "this one is better"). `endcard2.js` lays out:
   - a big amount;
   - the real app in a phone, or the notification alone when the card would show a "Claim by <date>" badge;
   - the real notification;
   - one line on what is free;
   - the brand and "Free on iPhone & Android".
10. **The quality bar is 2001 / 2002** (Maxim, 22:46: *"finaly they are perfect, same quality from now on"*). One-shot guide blocks, 70–80 words, first presenters.
11. **The 401 concept, redone to the guidelines** (Maxim 22:46). Home with the product, then a HARD CUT to Costco: she pushes a cart already full of groceries, holds the receipt and shows it for one second, then hands it to a smiling employee at the membership service counter.
   - The counter is a service counter, NOT a checkout lane: no conveyor belt, no registers.
   - Use a different story and a different product each time (2301: Dyson R2 robot vacuum, $200).
12. **The store's real name, real logo and real receipt** (Maxim 22:46). Pass them as references every time a store brand can appear:
   - Costco logo: media `1c553147-0c86-4c99-9a0b-369d9d2328e0`, red COSTCO over blue WHOLESALE, rendered from `costco_logo.svg`.
   - Receipt: media `947a9403-aae7-4e67-8b46-fb3b86c91fe3` (`costco_receipt_bw_ref.jpg`), a realistic synthetic Costco receipt with random ids. Never Maxim's real receipt or member number.
   - Receipts are ALWAYS black and white, like the real ones: the logo is printed in black, with no red or blue anywhere on a receipt (Maxim, 22:52). The colour logo is for the cart handle and the building only. The old colour reference `7b1bc246` is retired.
   - The prompt allows only that lettering: correct spelling, never mirrored.
   - For Best Buy, add the real Best Buy logo the same way before generating.
   - **Why a coloured receipt still came out (owned, 2026-12-02 23:06):** Maxim had already flagged a colour receipt at 17:35 ET. The fix then was to hide the receipt (printed side away) instead of making black-and-white a hard rule, and the 401 redo (2301) was then sent with the old colour receipt reference. From now on, before any submit, check every receipt reference is the B&W one (`947a9403`) and the prompt says "BLACK ink only, no red, no blue". A take that still shows a coloured receipt or a wrong logo is KEPT; if Maxim approves the story, regenerate the same prompt with the B&W references.
14. **The face AND the person stay visible (Maxim, 2026-12-02 23:10, on PB_804):** the notification and the subtitles covered the lady. `placecards.py` put subtitles at y 200 (over her hair) and the cards at y 1150 (over her chest). Fix used on 804 (`edit/804f`): no hook card, no claim card; subtitles at the bottom band (y 1715, over the lap and table, max 2 lines); the notification 720 wide at y 1695 over the lap; the one line spoken during the notification sits just above it (y 1555). Check the frame grid: nothing above the hands, ever. A seated, waist-up presenter leaves only the bottom band free.
15. **The receipt still came out in colour with the B&W reference (2302, 2026-12-03).** Seedance copies the colour Costco logo (reference image 2) onto the receipt header, whatever the prompt says, and it turned "membership service counter" into a checkout lane (lane number, card terminal) in 2301 and 2302; 2302's store shot was also filmed by someone else, not a selfie. Next store scene: do NOT pass the colour logo reference (only the presenter + the B&W receipt), keep the cart handle plain, and describe the desk as "a tall reception-style desk, no conveyor belt, no cash registers, no card terminals, no lane numbers", and "she films herself with the front camera the whole time". Test on one take before using it again.
   **Tested on 2504 (2026-12-03): it works.** Without the logo reference the receipt came out truly black and white, and she filmed herself the whole time. The desk was much closer to a membership desk (no conveyor, no lane number) but still had a small terminal and a price sign: add "no price signs, no screens" next time. This is now the method for every store scene.
13. **Never reject or discard a take (Maxim, 2026-12-02 23:06):** *"dont reject anything and discart, just save"*. Every finished take is saved (D:\PriceBack_Reels\Remaining\1_raw_takes_for_review) and sent to Maxim raw, with the audit's findings as notes (gaps, wrong logo or receipt colour, a repeated line). Maxim decides. The audit informs; it never deletes or hides a take.
9. **Raw first, then a minimal edit** (Maxim 22:37 + 22:50). Send every take raw. Once Maxim approves one, add only:
   - the real notification, a clean alpha cutout with no black edges or border, shown when she says the amount and never over her face or anything important;
   - the FR subtitles;
   - the end card.
   
   No zoom, no claim card, no trim. Anything else only on request. See the one-shot guide §1.
8. **Only drops of $70 or more** (Maxim, 2026-12-02 22:25: *"no more drops lower than 70$ from real drops in the database any dates"*).
   - Every reel's saving is a real drop from the database, of at least $70.
   - It may come from any date range, but the reel itself never says a date.

## 0. Delivery audit: every reel, every time, one at a time (Maxim, 2026-12-02 17:22)

Maxim: quality dropped once reels were handled in batches and details were missed. Process one reel at a time. Nothing is sent until every line below passes, checked on a contact sheet at one frame per second (`audit.py`) plus the transcript.

1. **Look.** Real front-camera selfie at arm's length, flat everyday light, phone noise. Not polished or cinematic. A first approved presenter (new generations).
2. **Framing.** Mid-chest up with headroom, face in the upper half, never a head-only close-up.
3. **Nothing fake on screen.** No signs, garbled words, wrong or mirrored logos, product boxes held to camera, labelled cart items. No cart moving by itself, no checkout desk, no cash, no receipt print facing the camera. The setting makes physical sense.
4. **Speech.** Every line is said once, in order, in Canadian English. She says "Price-Back". Numbers match the card. No mumble, no repeat.
5. **Timing story.** The days and amount she says match the notification card ("N days later", days left, $).
6. **Hook.** No payoff text in the first ~3 s. The card appears when she says the amount.
7. **Cards and subtitles.** The card never covers her face, and no subtitle sits on a card or on her mouth. French subtitles are correct and timed to her lines.
   - Every subtitle stays on screen for at least 0.8 s. Whisper can squeeze a short line ("C'est PriceBack" on 1302 got 0.28 s). When it does, extend the line until the next one starts. `audit.py` lists these as SHORT SUBS.
   - A number never wraps away from its unit. Write `40 $` and `1 448,99 $` with no-break spaces. (1303 broke as "mes 40 / $.") `placecards.py` adds the no-break spaces.
   - No silent stretch over 2 s. `audit.py` lists these as SILENT GAPS. A gap like that comes from the generation and is never cut out: it is noted for Maxim, and the take is still saved and sent (rule 0b.13; 1701: 7.5 s of holding a watch up with no speech).
8. **Edit.** One continuous take, no jump cuts. Only silent head and tail are trimmed. Natural reactions are kept.
9. **Ending.** She finishes her last word, smiles, and the end card dissolves in. Nothing is cut off.
10. **Data.** The product, price and saving are real Ontario savings, and the % and days left on the card are right.

## 2a. Presenters: the first approved models only (Maxim, 2026-12-02 15:21 ET)

- **Every new Higgsfield generation uses one of the first approved presenters as reference image 1.** Maxim: "they were younger, hotter and more attractive and even the acting was better".
  - These are the women of reels 426, 427, 428, 431, 434 and 435.
  - Brunette with bangs (426, 431): `cdc4e6b9-b3f2-448b-9a09-bbb7d58735d3`.
  - Long blonde (427, 435): `42f5b410-85fc-4581-9b92-44b531ae2767`.
  - Brunette (428): `c465260f-0479-4181-8982-7be7c9ce238a`.
  - Wavy blonde (434): `090d8a81-827c-4568-b7cb-dfa581bc1ea3`.
- The 40–60 personas (601–606 stills) are no longer used for new generations. Takes already generated or in edit with them are finished as they are.
- Scripts fit these presenters: a young woman or young mom (late 20s to 30s) managing a household budget, not a grandmother. Everything else in this guide still applies: front-camera selfie, real savings data, varied timing, says "Price-Back", no boxes or big logos on camera.

## 2b. Audience: who we are talking to (Maxim, 2026-12-02, from current subscriber data)

- **Women aged 40–60.**
- **They own a standard or premium smartphone, 1–4 years old.** They are not on a very low budget and can afford a subscription.
- **Inflation is squeezing their grocery bill.** They will pay for a subscription that saves them more than it costs, all year long.
- **What that means for every reel:**
  - Presenters are women in their 40s and 50s: natural, well kept, attractive and relatable. They look like a mom or homeowner who manages the family budget, not a 25-year-old influencer.
  - Homes are tidy, comfortable and middle to upper-middle class.
  - Hooks and scripts speak to:
    - the household budget and the family grocery run;
    - year-round savings ("it pays for itself", "every receipt, every month");
    - the peace of mind of not checking prices yourself.
  - No slang aimed at Gen Z.
  - Neat and premium on screen: sharp faces, no blur anywhere, no garbled brands, clean app screens. That neatness converts.

## 3. Presenter

0. **Camera = her own phone, front camera, flat light (Maxim, 2026-12-02 10:06).** Waves 6 to 9 drifted to "filmed by an unseen camera" / a tripod with warm lamp light, slow push-ins and soft background blur. That reads polished and AI. The reels Maxim approved (426 to 435) all opened with this block, which is now mandatory in every prompt:
   - "Vertical 9:16 real phone footage. She films herself with her phone's FRONT camera at arm's length, like an Instagram story; the phone itself is never visible."
   - "No studio or cinematic light; flat everyday light, mild phone-camera noise."
   - No lamp-lit evening glow, no shallow depth of field, no dolly or push-in, no cinematic grade.
   - A second person in the shot means a friend holding the phone, still handheld and imperfect, never a tripod or a cinematic two-shot.
   - Persona stills (601 to 606) are used as image references for the face.
   - Front-camera takes can **mirror product logos** (1002: "BOSE" backwards). Check every logo; if it is mirrored, hflip the whole clip (invisible, allowed).
   - In a front-camera close-up the face sits low. Place cards at y ≈ 1560 (below the chin), never 1150. Check that no card covers the mouth in the audit frames (1001 and 1005 had to be rebuilt).
   - **Framing (Maxim, 2026-12-02 12:02):** never a head-only close-up. In the prompt: "arm's length, framed from mid-chest up, clear headroom above her head, her face in the upper half of the frame".
   - A cart handle may carry garbled lettering. A uniform reframe (crop scale ~1.18, anchored at the top) that pushes it out of frame is allowed; blur is not.
1. **Natural, not AI-styled. This is the most important rule.**
   - An ordinary pretty woman, not a model.
   - Front camera at arm's length, flat light, phone noise.
   - Matte skin with pores and slight redness. No shine, no glossy highlights, no beauty filter, no plastic smoothness, no perfect symmetry, no cinematic grade.
   - No pimples or major blemishes ("real, not ugly"). Casual clothes.
2. Once Maxim picks a presenter, her still is the image reference for every video she appears in.
3. **POV videos are welcome.** For a phone screen in the shot, show the real app, never an AI-drawn screen. Generate the phone with a plain green screen, then replace it in post with real app renders or a screen recording.

## 4. Voice and language

1. **Pronunciation and dialect must be right.**
   - Canadian English (Ontario).
   - Write brand names phonetically in the prompt ("Price-Back", "Eco-Flow") and spell numbers the way they should be said.
   - Reject a take with any wrong word.
2. **French only with a real Québec French voice.** The Dec 1 French videos were rejected for a bad accent. Without a convincing Québec voice, skip French audio.
3. **Subtitles: no English subtitles.** Add French subtitles only, timed to the English lines, in post.

## 5. Hooks and script

1. **Hooks are professional, in the first 2 seconds, straight to the point, and built on a frustration shoppers have today:**
   - nobody checks prices every day;
   - Costco won't tell you;
   - the 30 days slip by.
2. **Four shapes:**
   - **Gap:** "Paid $299.99. It's $269.99 now."
   - **Relatable moment:** "When the thing you bought last week goes on sale."
   - **Claim + proof:** "Costco owed me $30. Nobody was going to tell me."
   - **Curiosity gap:** "Everyone shops at Costco… nobody checks this."
3. **Tight copy.** No filler, no slow intro, no large gaps between text lines.
   **Narration carries the video (Maxim, 2026-12-01).** The Dec 1 videos had good ideas and good acting, but the narration was weak. Write every script like a senior copywriter:
   - a tension → turn → payoff arc;
   - concrete specifics (the item, the day, the exact dollars);
   - one feeling the viewer recognizes;
   - short spoken sentences with rhythm;
   - a closing line worth repeating ("Stop leaving money at Costco").

   No generic filler ("this app is amazing"). Every line earns its seconds. Scripts are approved before generation.

   **Natural, everyday sentences, in English and in the French subtitles (Maxim, 2026-12-01).** Write the way people actually talk:
   - "Costco was sitting on my thirty dollars", not "thirty of my dollars".
   - French reads as natural Québec speech: "on compte nos cennes", "j'ai pas une heure à passer à scroller".
   - Never a word-for-word translation.
   - If a generated line sounds stiff, cut it in the edit rather than keep it.
4. **Hooks get stronger every round.** Both the spoken hook and the on-screen hook must stop the scroll in under 2 seconds. Use a specific number, a sharp frustration, or a surprising claim, and test new shapes each wave.
5. **A scan happens once**, as one smooth action with a single tap.
6. **The caption carries a comment keyword** ("Comment RECEIPT…"), only once an auto-DM answers it.

## 6. Edit style (post, Higgsedit)

1. **The video stays full-size, full-screen, the whole time.** No split layout that pushes the video down: Maxim rejected it as unprofessional.
2. **Proof is small and animated.**
   - Use the real app renders (`Marketing-Plan/app-renders-4.0.2/`, built by the render harness with the exact production push copy) as small rounded cards that pop in below the face.
   - They never cover the face and never stay long.
3. **Hook title at the top** for the first 2–3 seconds.
4. **End card:**
   - straight, never tilted;
   - tight spacing, premium;
   - repeats the hook's number;
   - shows the real notification for the same product and drop;
   - three short benefits, one CTA;
   - "Independent app, not affiliated with Costco Wholesale" (plus Best Buy when shown).
5. **Premium brand.** Every detail is checked: product, receipt, sign, dates, numbers, pronunciation, skin, spacing.
6. **Edit like a senior editor at a top social agency (Maxim, 2026-12-01).**
   - **Zooms follow the story.** Punch in (about 110–125%, quick ease) on the hook, the number and the emotional line. Punch out, or let it breathe, on context shots (the cart, the counter, the product). Use a slow push-in on a line that builds. Use a snap zoom on the payoff ("$30 back").
   - **Cuts follow the voice.** Cut on breaths and dead air, keep the rhythm tight, and pair every zoom with a beat.
   - Use subtle motion and sound design (whoosh or pop on cards and zooms), held well under the voice.
   - Never zoom so far that the face crops badly. Never let a card cover the face.
   - **Zoom density (Maxim, 2026-12-01):**
     - Change the framing on every spoken line: alternate a wide (~1.04) and a tight (~1.15) framing, with a slow drift inside each line.
     - Number and payoff lines get the strongest punch-in (~1.24).
     - Tooling: `autozoom.py` builds the keys from the transcript, and `zoom.py` applies them.
7. **App cards have clean rounded edges.**
   - The notification is cut out with a transparent rounded mask (`*_rgba.png`), never a rectangle with the dark lock-screen corners showing.
   - The card's corner radius matches the real iOS notification.
8. **Garbled AI text is never left on screen.**
   - This covers receipt headers, store signs, packaging and cart handles.
   - Cover it with a real app card at that moment, frame it out with a zoom, or cut the shot.

## Reference reels (Maxim, 2026-12-01)

These are read for their structure, not copied.

| Reel | What it does |
| --- | --- |
| [Dc_SnFsxmwN](https://www.instagram.com/reel/Dc_SnFsxmwN/) | Shows the gap between two options |
| [Dd96Gexx4DJ](https://www.instagram.com/reel/Dd96Gexx4DJ/) | Relatable-moment hook, POV hands |
| [DgLoSmxKNT7](https://www.instagram.com/reel/DgLoSmxKNT7/) | Bold claim with proof |
| [Df6VWK9hPZJ](https://www.instagram.com/reel/Df6VWK9hPZJ/) | Curiosity gap headline |
