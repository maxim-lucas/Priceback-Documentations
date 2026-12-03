# Higgsfield one-shot reel guide

How to write a Higgsfield (Seedance 2.5) request so that the clip comes back as a complete reel, needing no cuts.

Maxim, 2026-12-02 17:23: *"I prefer one shot, one complete reel to be fully generated and not edited."*

The rules are distilled from every rule Maxim set and every fix the edits needed from 2026-12-01 to 2026-12-02 (waves 4xx–19xx). Run log: `v4_plan.md`.

## 1. What is added after generation (and nothing else)

**Rule since 2026-12-02 22:37 (Maxim):** *"i dont want you to edit the videos, keep them raw once i approve you edit the reels without even the zoom in and out … just put the ending card and subtitles nothing more for now"*
- A finished take is audited, then sent to Maxim **raw**: untouched, no trim, no zoom, no cards.
- Only after he approves it does it get its edit. That edit is ONLY these overlays on the untouched take:
  - the real notification (alpha cutout, no black edges, at the moment she says the amount, placed off her face; Maxim 22:50);
  - the French subtitles;
  - the end card (v2, dissolving in after her last word).
  
  It has no zoom, no claim card and no trim. Script: `runr.sh <idx> <notif_key> <trigger_word>` (`rawedit.py`).
- Anything more (cards, zooms, trims) only when Maxim asks.
- The list below is the older edit set, kept for reference.

The take itself is never cut, frozen, blurred, sped up or reordered.

Allowed after generation, all as overlays on the untouched take:

- The real PriceBack notification card, shown when she says the amount. It never covers her face.
- The real claim card (to-claim screen).
- The end card, which dissolves in after her smile.
- French (Québec) subtitles.
- Trimming silence before her first word and after the end card: nothing in between.

If a take needs anything more than this, it is not delivered. Write a better prompt instead.

## 2. Request settings

| Setting | Value |
| --- | --- |
| Model | `seedance_2_5` |
| Mode | `omni_reference` |
| Aspect ratio | `9:16` |
| Resolution | `720p` (unlimited plan covers 480p/720p) |
| Duration | 30 s, with a 70–80 word script. A shorter script gets a shorter duration: see §4. |
| Audio | `generate_audio: true` |
| Billing | `use_unlim: true` only (never credits) |
| Reference image 1 | A first approved presenter (see §3) |
| Reference image 2 | The product, only if it is plain (no box, no big logo). Otherwise none: describe it in words. |

## 3. Presenters: the first approved models only

These are the women of reels 426, 427, 428, 431, 434 and 435.

| Presenter | Media id |
| --- | --- |
| Brunette with bangs | `cdc4e6b9-b3f2-448b-9a09-bbb7d58735d3` |
| Long blonde | `42f5b410-85fc-4581-9b92-44b531ae2767` |
| Brunette | `c465260f-0479-4181-8982-7be7c9ce238a` |
| Wavy blonde | `090d8a81-827c-4568-b7cb-dfa581bc1ea3` |

- In the prompt she is "a pretty Canadian woman around 30, natural and confident".
- Scripts fit her: a young woman or young mom running a household budget.
- Rotate presenters so no two reels in a row share one.

## 4. Script: fill the clip, no dead air

**Measured on 2026-12-02:**

- Approved reels (426–434): 66–90 words in 30 s, speech from 0 s to about 29.7 s.
- Reels with "empty space" (12xx–16xx): 31–47 words in 30 s, leaving 10+ s of silence that had to be cut. That was the root cause of the jumpy edits.

**Rules:**

- **Word count.** A 30 s clip needs 70–80 words, about 2.8 words a second including natural pauses. For a shorter script, set `duration` to words ÷ 2.8 + 2 s, rounded up.
- **Start and finish.** She starts talking within the first half-second. She finishes about 1 s before the end, then smiles and holds.
- **Each line once.** Every line is said once, in order. No repeats; 602 and 1007 repeated a line.
- **Every word clear.** Numbers are written as words ("two ninety-six ninety-nine"). Avoid hard or rare words: "Slicky", "deck" and "Eve" were misheard or garbled.
- **Say "Price-Back".** Write it as one brand word, said "price back", naturally, as the reason she got the money.
- **Timing varies, never a date.** Real savings, with the purchase made before the saving starts. Vary the gap: 3, 9, 11, 16, 22, 25 days. Never "the next day" every time.
  - Say it relatively: "bought it eleven days ago, today it dropped", "this week it dropped".
  - Never a calendar date (Maxim, 2026-12-02 22:17).
- **Only real drops of $70 or more** (Maxim 22:25), from any date in the database.
- **Biggest savings first** (Maxim 22:17): TVs $300–600, Dyson $200–300, laptops, drones. See `Reel_Hook_Guidelines.md` §0b for the missed-drop, what-is-free and other-store scenarios.
- **Numbers match the card.** The days and amount she says match the notification card: N days later, days left, $.
- **Shape.** A relatable hook line, then the purchase, the drop and Price-Back telling her, then the payoff with a feeling, then a smile.
- **Nothing that can't be backed.** No stock claims without stock data, and no "claim at the desk" scene.
- **No phones (Maxim, 2026-12-02 18:20 ET).** Never a reel about a cell phone or smartphone. Costco sells phones through the wireless kiosk, which is a different concept, and PriceBack does not track them. Tablets (iPad), TVs, laptops and other electronics are fine. This applies to new generations only: takes already made with a phone (1402, Moto G for her mom) are kept (Maxim: "this video is good, keep it … don't remove any of the videos").

## 5. Prompt blocks

Use these verbatim, in this order.

**A. Camera and look** (fixes the polished "AI" faces of waves 6–9, the tripod and phone in frame in 702, and the wide third-person shots in 432/433):

> Vertical 9:16 real phone footage, {D} seconds. She films herself with her phone's FRONT camera at arm's length, like an Instagram story; the phone itself is never visible. Framed from mid-chest up with clear headroom above her head; her face stays in the upper half of the frame, never a head-only close-up. Natural matte skin with real texture, no shine, no glow, no beauty filter, no airbrushing, no studio or cinematic light, no background blur effect; flat everyday light, mild phone-camera noise. She is the woman from reference image 1: same face, hair, makeup level and clothes all the way through. A pretty Canadian woman around 30, natural and confident. Her face is always sharp.

**B. Setting.** Use one of the three below. Each must make physical sense.

- **Home** (kitchen, living room, bedroom, bathroom, office desk, garage):
  > ONE continuous shot, in her {room} {time of day}, {2–3 plain details}. She is the only person in the scene. NO logos, NO lettering, NO screens turned on anywhere.
- **Costco aisle** (no signs, no desk, no runaway cart, no labelled items: fixes 416–418, 421–424, 504 and 1101):
  > ONE continuous shot, in the middle of a long aisle inside a real Costco warehouse in Canada: tall orange-and-blue steel pallet racking with shrink-wrapped pallets on both sides, concrete floor, white overhead light, a few shoppers far away. NO store signs, NO hanging signs, NO banners, NO logos, NO price signs, NO lettering anywhere: not on walls, racking, boxes or the cart. NO checkout, NO counter, NO staff in the shot. With one hand she pushes a plain grey shopping cart; the cart moves only when she pushes it, and she stops it to talk. In the cart, only plain unlabelled things: {paper towels, bananas, oranges, eggs}.
- **Car or outdoors** (1301, 1902):
  > ONE continuous shot, {in the driver's seat of her parked car / outside} in her own snowy driveway {time}; NO car badges, NO logos on the steering wheel, NO licence plates, NO dashboard screen.

**C. Product.**

- With reference image 2:
  > {She holds / Beside her is} the exact {plain description} from reference image 2, out of any box; she lifts it toward the camera for two seconds, then lowers it.
- Without a reference: describe it plainly, add "with no visible logo or lettering", and turn it slightly away.

**D. Speech** (fixes dead air, repeats, mumbles and dropped lines):

> She talks to the camera, {one real feeling}. She says, exactly: "{script}" Spoken in natural Canadian English (Ontario accent), warm, conversational, real feeling, every word clearly pronounced at a natural pace. Each line is said ONCE only, never repeated. She speaks continuously from the first second, one line flowing into the next with no silent pause longer than half a second; her reactions are quick and lively (a laugh, a raised eyebrow) while she keeps talking, never a frozen stare or dead air. Say every number exactly as written. 'Price-Back' is one brand word, said 'price back', clearly. After her last line she smiles, holds the shot for about one second in silence, and only then does the clip end; the last word is never cut off.

**E. Nothing fake:**

> No on-screen text, no captions, no subtitles, no logos added, no app screens, no phone screen visible, no cash, no readable words anywhere in the frame. Everything physically correct: nothing moves by itself.

## 6. Never: each item cost a take

| Never | Seen in | Prompt fix |
| --- | --- | --- |
| Product box held to camera | 1103 (garbled box text) | Product out of its box, or no product at all |
| Big brand logo on the product | 1101 ("Sicsrk" for Shark), 803, 805 | Plain product, logo turned away, or described without a reference |
| Other branded electronics in shot | 1006 (BOSE on a TV), 604 (car badge) | "NO logos, NO lettering anywhere"; TVs off and seen from the side |
| Readable text on a product the front camera sees | 1002 (mirrored BOSE) | Keep lettering off the products she holds |
| Receipt in hand | 421, 505, 1604 (printed side to camera) | No receipt in the scene; she only talks about it |
| Checkout, desk or counter | 401, 416–418, 422–424 | Story ends in the aisle or at home |
| Cart rolling by itself, labelled cart items, cart-handle text | 504, 433, 1001, 1101 | Plain grey cart she pushes; plain items |
| A phone as the product | rule of 2026-12-02 (1402 kept) | Pick a tablet, TV, laptop or other item: phones are sold through the wireless kiosk and are not tracked |
| Children in a reference image or frame | 1304 (blocked by safety filter) | No children anywhere, even in a photo on a screen |
| Silent start | 1008 (7 s unboxing) | "She speaks continuously from the first second" |
| Script too long or too short | 1004 (last line dropped); 12xx–16xx (dead air) | 70–80 words for 30 s |
| Repeated or mumbled line | 602, 1003, 1007 | "Each line is said ONCE only" and plain words |
| Cinematic, tripod or third person | waves 6–9, 702, 432/433 | Camera block A, verbatim |

## 7. Before submitting

- Check the script word count against the duration.
- Check that the days and amount in the script match the rendered notification card. Render the card first, from real Ontario savings.
- Use a presenter from §3 and rotate.
- Check that the product reference image is plain: no box, no big logo, no children, no screen text. Otherwise drop it.
- Use the setting and speech blocks verbatim.
- Submit a few at a time and audit each take before submitting more. Audit one reel at a time with the checklist in `Reel_Hook_Guidelines.md` §0.
