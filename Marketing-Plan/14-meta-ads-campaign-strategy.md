# Meta Ads — campaign strategy, audiences and runbook (2026-12-04)

> ## Where things stand (updated 2026-12-04, night) — read this first
> - **Android campaign** "Priceback Launch": published by Maxim, **In review**, $3/day, Ontario audience
>   (45 costco.ca-verified warehouses, women 40–65+, interest Costco Wholesale Canada), English copy,
>   reel `Warehouse_Drop_40.mp4` (French subtitles, accepted by Maxim), carousel/app-store details and
>   Meta AI enhancements off. App: Meta app `934470459690263` ("Social-Media-Management").
> - **iPhone campaign** "Priceback Launch - iPhone - Ontario": **draft, not published** (duplicate of
>   the Android one). Blocked: the ad set only lists *Apple App Store (iOS 13.7 or earlier)* and shows
>   a "very narrow" audience.
> - **The Meta app is owned by the Priceback business and shared with ad account Prosoft Inc**
>   (Events Manager → Datasets → app → Settings). The earlier "no apps / not connected" findings were
>   wrong: the developer-site profile simply had no role on the app. **No new developer account or app
>   is needed** (sections 9–10 and 13 are historical).
> - **Next step (not done yet):** Events Manager → the app's Settings → *Meta's attribution for iOS 14+* →
>   **Acknowledge and create ads** (consent step, approved by Maxim; the click was refused by the
>   browser tool because the page redirected to a Facebook login). Then re-open the iPhone ad set and
>   check an iOS 14+ store option appears and the audience gauge returns to Broad. The app sends no
>   events (no SDK), so iPhone optimization will be weaker than Android.
> - **Open account issue:** the business's only admin was Maxim's personal profile, removed by
>   mistake (billing problem on that profile). The profile used in the browser is a restricted member
>   ("Your request is pending" on Business Settings). Recover via Account Quality (personal profile)
>   and Meta Business Support (admin access). A Facebook Page/business has no login of its own and a
>   shared company profile breaks Meta's one-person rule: do not create one.
> - **Not chosen:** Traffic campaign to `priceback.ca/app` (device-aware store redirect already
>   exists in `Priceback-Website/worker.js`). Maxim does not want it; keep only as a fallback.
> - **Two "Fix error" items** on the ads (Android "Updated: Creative" and the iPhone "New") were seen in
>   the *Review draft items* list; their text was not captured. Re-read them at the next publish review.
> - Browser notes: typing 45 addresses in one call froze the tab (type in batches); some Meta pages
>   force a login switch (personal vs Prosoft/work account), never enter credentials for the user.

First paid campaign on Meta, run from the **Prosoft Inc** ad account (`1116794840684638`). This
file is the single place for: what was built, why, the checked data behind it, the limits Meta
imposes, and how to repeat it for another province. Update it when anything below changes.

## 1. Campaign as built (draft → live 2026-12-04)

| Item | Value |
|---|---|
| Campaign | "Priceback Launch", objective **App promotion**, **Advantage+ app campaign: On** |
| Budget | $3.00 CAD / day (campaign budget), Meta may spend up to $5.25 in a day, $21 in a week; bid strategy "Highest volume" |
| Ad set | "Priceback", performance goal **Maximize number of app installs** |
| Creative | English reel `Warehouse_Drop_40.mp4` (15.9 MB), uploaded by Maxim by hand (the browser tool is capped at 10 MB) |
| Button | **Download** (Install now), destination = the app store of the campaign's app |
| Billing | Automatic payments, MasterCard on file, no outstanding balance, threshold CA$3 |

Start date: today. The draft carried the stale date Nov 21, 2026 — **always re-check the start
date of a copied draft**.

## 2. Audiences

Saved audiences live in Ads Manager → Audiences (account `1116794840684638`).

| Audience | Locations | Age / gender | Interest | Language | Est. size |
|---|---|---|---|---|---|
| Costco Shoppers (Quebec) | 22 Quebec warehouse addresses, +1 mi | min age 25; suggestions 40–60, female | Costco Wholesale Canada | French (Canada) | 155–182K |
| **Costco Shoppers (Ontario)** | **45 Ontario warehouse addresses, +1 mi** | **40 – 65+, women only** | **Costco Wholesale Canada** | none (English reel) | **12.1–14.8K** |

Rules decided by Maxim (2026-12-04):

1. **Warehouse addresses win** over every other location rule. Address pins, not a province.
2. **Age 40–65, women only, Costco as the main interest** — for every province's list.
3. **No origin / birthplace targeting.** Meta offers none and removed the old ethnic options on
   purpose; a stand-in (excluding languages, expat interests, …) is the same thing by another
   route and risks the account. Do not build one. Names in the database say nothing reliable
   about where someone was born.
4. Interests that could be added next to Costco were looked up and **not** added: *Coupons
   (coupons & discounts)* ≈ 616–724M worldwide, *MoneySavingExpert.com* ≈ 7–9M (UK site),
   "flyers" returns only a hockey team. They are too broad to help; Costco stays alone.

### Meta limits that shape the audience

- **Locations are "or", never "and".** "Living in Ontario" cannot be crossed with warehouse
  pins. Address pins reach people *recently* at that spot; "living in" exists only for countries,
  regions and cities.
- **Under Advantage+ app campaign only locations are hard limits.** Age range, gender and
  interests become *suggestions* ("Audience settings have been updated … any age range or gender
  settings are suggestions"). Meta leans toward them but may reach others when it expects
  installs. A saved audience built with the **original audience options** (strict age and
  gender) is converted to suggestions when attached.
- A strict age/gender/interest/Download-button campaign needs a **Traffic** campaign instead
  (loses install optimization, needs the redirect page below). Kept as the fallback.
- Meta's age maximum list ends "64, 65+": 40–65 is entered as 40 – 65+.
- Bulk addresses: Locations → *Add locations in bulk* → type **Addresses**, radius **1 mi**, paste
  `;`-separated full addresses with `, Canada`. Type in batches of ~10; one 45-address burst froze
  the tab. Meta's *Match locations* step must read `N matched, 0 errors`.

## 3. Warehouse addresses: verified source

The 45 Ontario addresses are `backend/data/warehouses.json` (`province: "ON"`), from the official
list (weekly check adds new openings). On 2026-12-04 **each one was compared with its own page
on costco.ca** (`/warehouse-locations/<city>-ON-<warehouseId>.html`: street, postal code):
**45 / 45 identical**, and Meta matched 45 / 45 with 0 errors.

- A list produced by Gemini was compared: it **misses #1667 Newmarket (107 Harry Walker Pkwy S)**,
  prints **2200** Islington instead of **2260** (#1655), and has different postal codes on 10
  warehouses. costco.ca disagreed with Gemini on all of them. Do not use an LLM list for an audience.
- Meta rewrites a few: #1798 "6670 Catherine St" → "6670 Tecumseh Rd E, Windsor" (same Forest
  Glade neighbourhood, < 0.5 km; irrelevant at 1 mi), #1105 Ancaster → "Hamilton",
  #1273 Stoney Creek → "Hamilton", #1811 → "L9Z 1V1 Lyons Ct". They still match.
- To redo a province: re-run the comparison against costco.ca before pasting. The script is a
  50-line Node `fetch` over `warehouses.json`; keep ≥ 1 s between requests.

## 4. What our data says (prod, aggregates only, 2026-12-04)

693 active accounts, 19 paid (a subscription started or a credit pack bought). Sample is small:
every figure below is a hint, not a result.

| Signal | Result |
|---|---|
| Province | **Ontario 5.6 % paid (10 / 178)** vs **Quebec 2.1 % (9 / 424)** — Ontario ≈ 2.7× |
| Costco membership | **Executive 7.4 % (7 / 95)** vs Gold Star 2.0 % (12 / 596) — ≈ 3.7× (not targetable on Meta; use in messaging) |
| Platform | iOS 3.1 % (13 / 426), Android 3.0 % (6 / 201): same rate; **68 % of users and 13 of 19 payers are on iPhone** |
| Age, gender, birthplace | **Not stored.** The 40–65 / women setting comes from the Quebec audience, not from our data |

Re-measure after the campaign with Meta's own age / gender breakdown and widen if men or other
ages install.

## 5. Download button → the right store

- **Native (the campaign as built):** an Advantage+ app campaign sends the tap to the store of
  the app it promotes. The ad set shows **Google Play Store** with app "Social-Media-Management"
  (Meta app `934470459690263`), fixed once the campaign exists. **A campaign is bound to one store.**
  => as built it can only serve **Android**; iPhone users (68 % of our users) never see it.
  To cover iPhone: a second campaign for the App Store with the iOS app registered on the Meta
  app, same audience. Open decision (section 7).
- **Device-aware link (website destination):** `https://priceback.ca/app?s=<slug>` (Cloudflare
  worker `Priceback-Website/worker.js`): iPhone/iPad → App Store `id6795860374`, Android → Google
  Play `com.priceback`, other → home page. `?s=` is logged and passed to Play as the install
  referrer. Needs a Traffic-type campaign, not Advantage+ app.
- **Deferred deep link: not needed.** It only opens a chosen screen *after* install; it plays no
  part in choosing the store, and the app has no Meta SDK handler for it today.

## 6. Runbook for another province

1. Take that province's rows from `warehouses.json`; compare each with costco.ca (section 3).
2. Audiences → Create audience → Saved audience → **Switch to original audience options**.
3. Name `Costco Shoppers (<Province>)`; bulk addresses, 1 mi; age 40–65+; Women; interest
   *Costco Wholesale Canada*; language only if the reel language needs it (English reel → none).
4. Save, then ad set → Audience → *Use a saved audience*.
5. Check the start date, the budget and the button before publishing. Publishing spends money:
   Maxim presses Publish.

Planned: English-speaking provinces after Ontario has run a day (Maxim, 2026-12-04).

## 7. Open items

- iPhone coverage: second (App Store) campaign, or a Traffic campaign with `/app?s=meta-<province>`.
- Device limits (iOS 15+, Android 11+ as the stand-in for "device 0–4 years old"): not set;
  Meta has no device-age filter and it is unconfirmed this campaign type exposes OS controls.
- The Meta app attached to the campaign is named "Social-Media-Management": confirm it is the
  right app and that both store listings are registered on it.
- Tracking: the campaign sends no `?s=` source; installs are attributed by Meta only.

## 8. Ad creative: Warehouse_Drop_40 (Oral-B iO 2-pack, $40 off $169.99)

The reel is the Oral-B iO 2-pack warehouse drop from the reel run log (item 2777483, $40 off
$169.99). Copy rules: follow the real claim order (buy, scan once, notification, claim at the
membership counter within 30 days); no guarantee, no first-person testimonial (the presenter is a
generated persona), no "free" claim, no "found $X on my receipt".

| Field | Text |
|---|---|
| Primary text 1 | Paid full price, then it went on sale? Costco will refund the difference if the price drops within 30 days of your purchase, but nobody checks every receipt. PriceBack scans your Costco receipt, watches every item you bought, and notifies you the moment one drops, so you can claim it at the membership counter on your next trip. Scan your first receipt in seconds. |
| Primary text 2 | Your Costco receipt could be worth more than you think. PriceBack watches the price of everything you bought and tells you when an item drops, so you can get the difference back at the membership counter. Scan once, and we do the checking for you. |
| Headline 1 / 2 | Never miss a Costco price drop / Get your Costco price drops back |
| Button | Install now |

Creative settings chosen on 2026-12-04:
- Crop: **Original** for all three shapes. The "will not show on certain placements" warning is
  only the horizontal 16:9 crop of a vertical reel; cropping would cut the speaker out.
- **Meta AI companion images: none selected.** The generated ones say "PriceBack found a $40
  price drop on my receipt" and "Download free": a testimonial over a generated presenter and an
  unverified free claim.
- **Advantage+ enhancements off:** *Video touch-ups* (Meta expands/crops the video with AI) and
  *Text improvements* (Meta rewrites approved text). Keep both off so only approved claims run.
- Do not select the "Add app store details" format display unless the store text is reviewed.

## 9. Account block seen 2026-12-04

While editing, Ads Manager showed: *"We think someone may have tried to access your account
without permission… you won't be able to create or modify ads until you authenticate your
account (#3858385)"* with a **Start authentication** button. Existing ads keep running; creating
or editing ads is blocked until the account owner authenticates. Only the account owner can do
it (identity / login step). Also: *"Video not ready for use in an ad: still being processed
(#1885252)"* after an upload; wait for processing to finish.

Plan agreed: save this Android campaign, duplicate it for **iPhone** (App Store, same audience,
same copy), and **run iPhone first** (68 % of users, 13 of 19 payers).

## 10. Findings after authentication (2026-12-04, evening)

- **The uploaded reel is the French cut.** `Warehouse_Drop_40.mp4` (30.2 s, 15.9 MB) has burned-in
  French subtitles ("J'ai acheté ces deux brosses à…"); it is not the English Ontario reel. It is not
  listed in `Approved/MANIFEST.csv` (same product as reels 434 / 1303, Oral-B iO 2-pack $40).
  Raw takes in `Approved/2_raw_source_takes/` carry no captions; subtitles cannot be removed from a
  finished edit, only re-edited from the raw take.
- **The "carousel" in the preview is Meta's auto format** built from the app-store listing
  screenshots (Creative setup → *App store details*, and *Format display options*). It shows
  whatever the Google Play listing currently holds, so old screenshots come from the Play listing.
  Fix: turn the format display / app-store details off, and refresh the Play listing screenshots.
- **The Meta app is not reachable from this account.** The app attached to the ad set
  (`934470459690263`, shown as "Social-Media-Management", PriceBack icon) belongs to Maxim's
  personal developer account. Meta for Developers, logged in with the Prosoft login, lists **no
  apps**. The app is Android-only in the ad set. For iPhone and a clean setup the app must live in
  the Prosoft business portfolio: a new Meta app (Business type) linked to Prosoft Inc, with the
  Android platform (package `com.priceback`) and the iOS platform (App Store id `6795860374`),
  then selected in the ad set. Creating it is an account-level step; do it with Maxim's go-ahead.
- Required tooling to cut a new reel: ffmpeg is not installed on the workstation.

## 11. Preview fixes applied to the Android draft (2026-12-04)

- Format display options: **Carousel off**, *Show app store details* (video slideshow) off, only
  **Single media / uploaded video** on. This removes the old Google Play screenshots from the ad.
- In this campaign type placements are automatic; the only control is the account-wide
  *Excluded placements* (account controls), not changed. Per-group media can be edited under
  "Feeds, In-stream" / "Stories, Status, Reels, Search results, Apps and sites".
- Feed shows the vertical reel as a 4:5 crop (Meta default); Stories/Reels show it full frame.
  No re-encode was needed for ratio.
- **The reel audio and burned-in subtitles are French** ("40 $, ça a pas l'air de grand-chose.").
  Do not publish it with English copy to Ontario: use the English cut, or French copy.
- The ad still shows an error marker in the draft tree (app ownership, see section 10).

## 12. Status 2026-12-04 night

- Android campaign "Priceback Launch" was published by Maxim: **In review**, $0 spent. Two edits
  (campaign + ad set) were still unpublished when checked, then a "Publishing 1 of 2" ran.
- **iPhone draft created by duplicating it** ("Priceback Launch - iPhone - Ontario", draft,
  unpublished). Duplicate dialogs: untick "Add an image", 1 copy, no A/B test.
- In the iPhone ad set, *Mobile app store* offers only: Google Play, **Apple App Store (iOS 13.7
  or earlier)**, Apple App Store for iPad, Facebook Canvas, Amazon, Games, Meta Quest, Horizon.
  There is no iOS 14+ entry; the "13.7 or earlier" option would only reach very old iPhones and
  was not kept. The app field was left empty.
- Searching the App Store URL `https://apps.apple.com/ca/app/priceback/id6795860374` finds the
  app **PriceBack – "Not connected to your ad account"**. The app must be connected to ad account
  `1116794840684638` by an admin of the Meta app (Maxim's personal developer account owns it).
  Until then neither store can be chosen cleanly for iPhone.

**Correction (same night):** the app selected in the iPhone ad set is the same Meta app
("Social-Media-Management", `934470459690263`) and it **is** connected to the ad account. Its
App Store link resolves to `http://itunes.apple.com/app/id6795860374` (PriceBack on the App
Store). The "Not connected" result came from searching the URL, which finds a different PriceBack
app object. Real remaining problem: with *Apple App Store (iOS 13.7 or earlier)* the ad set's
audience gauge turns "very narrow" (that option targets old iOS versions), and no iOS 14+ store
entry is listed. Do not publish the iPhone draft with that option until an iOS 14+ entry exists
(likely needs the iOS platform / SKAdNetwork settings of the Meta app, owned by the personal
developer account).

## 13. Decision 2026-12-04 (late): new Meta app owned by a Priceback login

Cause (Maxim): the personal account that created the Meta app was removed from the Priceback
business by mistake (a billing problem on that profile), so the app lost its link to the business
and the Prosoft login cannot open it. Decision: **solution 2**, a new developer account and a new
app owned by Priceback, using the mailbox **prosoft-inc@hotmail.com** as that account's email.

Steps (login, password and codes are done by Maxim only):
1. Create the Meta/Facebook login with prosoft-inc@hotmail.com; register it as a developer.
2. Add it as an admin of the Priceback business portfolio (Business Settings → People).
3. Create app "PriceBack" (use case: app ads with Meta Ads Manager, business: Priceback), contact
   email prosoft-inc@hotmail.com; add Android `com.priceback` and iOS `6795860374`.
4. Connect the app to ad account `1116794840684638`.
5. Re-point the Android campaign (duplicate; a published campaign cannot change app) and the iPhone
   draft; re-check the two "Fix error" items; check the iPhone store list now offers iOS 14+.

## 14. Correction: the Meta app is business-owned (checked in Events Manager, 2026-12-04)

Events Manager → Datasets → *Social-Media-Management* → Settings shows: **Owner: Priceback
(business 1406740401360408)**, shared with **ad account Prosoft Inc (1116794840684638)**, App ID
`934470459690263`, status Inactive (no events received; no SDK events). So the app **is** owned
by the Priceback business and connected to the ad account; earlier "no apps" on
developers.facebook.com only meant the logged-in profile had no role on the app. **No new
developer account or new app is needed** (sections 10 and 13 are superseded).

iPhone: the missing iOS 14+ store option is controlled by the app's iOS 14+ attribution setting
in the same Settings tab: *Meta's attribution for iOS 14+* ("Acknowledgement on eligibility:
I understand that although my app isn't sending enough events, I can start using Meta's
attribution for iOS 14+ anyway" → *Acknowledge and create ads*), plus *Apple's SKAdNetwork →
Configure events*. Until that acknowledgement is made, the ad set only lists "Apple App Store
(iOS 13.7 or earlier)" and shows a "very narrow" audience. The acknowledgement is a consent
step: Maxim decides.

## 15. Result of the iOS 14+ acknowledgement attempt and the Facebook SDK question (2026-12-04, late)

- The first click on *Acknowledge and create ads* was refused by the browser tool (redirect to a
  Facebook login). On reload the app's Settings tab no longer showed the yellow acknowledgement box,
  only *Meta's attribution for iOS 14+ → Check app eligibility*. The iPhone ad set's *Mobile app store*
  list is **unchanged**: Google Play, Apple App Store (iOS 13.7 or earlier), Apple App Store for iPad,
  Facebook Canvas, Amazon, Games, Meta Quest, Horizon. Audience gauge still "very narrow".
- **Is the Facebook SDK required?** Not to show the ad or to count installs on Android (Meta reads the
  Google Play install referrer). For iOS 14+ Meta measures through Apple's SKAdNetwork and its own
  Aggregated Event Measurement, which normally rests on the app sending events through the Facebook SDK
  (the app's data source is "Inactive, never received events"). It is likely, but not proven, that the
  missing iOS 14+ store option is due to the missing SDK/events. Adding the SDK means an app release
  (e.g. `react-native-fbsdk-next`), a new App Tracking Transparency prompt, and changes to the App
  Store privacy label and the Play data-safety form. Decision pending: do not add it just for a $3/day
  test.

## 16. Android status check and the iPhone path (2026-12-04, late)

- **Android ad is not delivering yet:** Ads Manager shows the ad as *Preparing* (not Active), $0 spent,
  and *Unpublished edits* with "Review and publish (4)". The edits are my creative changes
  (carousel/app-store details off, Meta AI enhancements off, text). Until they are published, the live
  ad is the earlier version and may still show the app-store carousel with old Google Play screenshots.
  Publishing edits to an ad in review can restart its review: Maxim decides.
- **Facebook SDK is not in the app** (app 4.0.2, build 71): no `react-native-fbsdk-next`; only
  `expo-tracking-transparency` and the Google Mobile Ads lane. Adding it needs a native change, a
  release, an ATT/privacy-label/data-safety review, and per the lab-lane rule it must ride a build that
  can be released safely (the ads SDK broke prod builds twice).
- **What "iOS 14+ blockage" means:** since iOS 14.5 Apple needs the user's consent to track; Meta
  measures iPhone installs only through SKAdNetwork / Meta's own aggregated measurement, which the app
  normally feeds with SDK events. Without it the ad set offers only *Apple App Store (iOS 13.7 or
  earlier)*, i.e. almost no iPhones. It cannot be skipped inside an app-install campaign.
- iPhone options: (1) SDK in the next build, (2) a link campaign to `priceback.ca/app` as a stopgap
  for iPhone only (Maxim does not want Traffic), (3) wait.

## 17. Android edits published (2026-12-04, late)

Maxim approved publishing the Android creative edits only. Published from the Android campaign's own
editor (campaign `120252745467820439`): Meta answered "Ad updated, 1 ad was updated"; the ad went
from *Preparing* to **Processing** (review restarts after a creative edit). Still unpublished and
untouched: the iPhone draft (campaign `120253339657270439`, 3 items in "Review and publish (3)").
iPhone / SDK / Traffic decisions are on hold at Maxim's request.

## 18. iOS 14+ eligibility and the iPhone campaign (2026-12-04, late night)

- Maxim ran *Check app eligibility* for Meta's attribution for iOS 14+: **eligible**. It is not what
  unlocks the iOS 14+ store option: a brand-new duplicate of the Android campaign (test draft,
  discarded) still lists only Google Play, *Apple App Store (iOS 13.7 or earlier)*, *Apple App Store
  for iPad*, Facebook Canvas, Amazon, Games, Meta Quest, Horizon.
- **The iPhone campaign "Priceback Launch - iPhone - Ontario" (`120253339657270439`) was published
  by someone other than the assistant (status *In review*, $3/day) with *Apple App Store (iOS 13.7 or
  earlier)* and a "very narrow" audience.** Fields are now locked. It will barely deliver (old iOS only).
  Android campaign (`120252745467820439`) shows *Preparing*. Decision pending: pause the iPhone campaign
  until a real iOS 14+ path exists (SDK in the next build, or another route).

## 19. Why the iOS 14+ store option does not show (investigation, 2026-12-04, late night)

- **iPhone campaign paused** at Maxim's request (toggle Off, "1 campaign was updated"). Android
  campaign unchanged ("Preparing"). A leftover draft "Priceback Launch - Copy" (assistant's test
  duplicate) is still listed *In draft*; delete it when convenient.
- Eligibility alone did not change the store list (tested on a fresh duplicate). Candidate reasons, from
  Meta's own documentation, in order of likelihood:
  1. **SKAdNetwork not configured for the app.** Events Manager → app dataset → Settings → *Setup tasks
     for iOS app events → Apple's SKAdNetwork → Configure events* opens a wizard (*Use Recommendations /
     Import from partner app / Customize*). Every option is built on app events; the app has sent none
     ("Inactive, never received events"). Meta's docs say iOS 14.5+ campaigns need SKAdNetwork
     configured (via the SDK, the App Events API, or a partner).
  2. The promoted store URL must be an iTunes listing: the app's link resolves to
     `itunes.apple.com/app/id6795860374` (fine).
  3. One ad account per app for SKAdNetwork campaigns: only Prosoft Inc has the app (fine).
  4. Propagation delay after eligibility: possible, unproven (Meta documents none).
- Not done: starting the SKAdNetwork wizard (it changes the app's measurement setup; Maxim decides).

## 20. First delivery numbers (2026-12-04, night)

Ads Manager, range "Today and yesterday": Android "Priceback Launch" **$0.55 spent, 24 impressions**
(≈ $23 CPM, 0 installs yet; status text still "Preparing"). iPhone campaign: $0 (paused, Off).
Meta's budget panel had suggested about 1K people reachable on $3, i.e. a CPM near $3. A 24-impression
sample is too small to judge (CPM swings widely in the first hours of a new ad set). Likely drivers:
(1) audience is small: 45 warehouses x 1 mile, women 40-65 as a suggestion, and Android-only (the
iPhone campaign is paused) so a fraction of the 12-15K estimate; (2) "Highest volume" installs bidding
on a new ad set with no install history; (3) learning phase needs about 50 installs per week, far above
what $3/day gives. Levers if the CPM stays high after ~1,000 impressions: widen the pin radius from
1 mi to 5-10 mi, let age/gender stay suggestions (already), raise the budget temporarily, or add
iPhone once an iOS 14+ path exists. Note the date picker defaults to "Last 30 days" ending
yesterday, so today's spend does not show until the range includes today.

**Update (Maxim's phone screenshot, 19:42):** Meta app shows Android campaign: **Reach 1, Impressions 20,
spend CA$0.46, 0 installs** (frequency 20). Meta served the same single account 20 times, so the real
reachable pool at 45 warehouses x 1 mi (Android only, people recently at the pin) is tiny, far below
the 12-15K audience estimate and the "about 1K" budget estimate. The spend is not wasted on volume but on
repetition. Proposed fix (needs Maxim's OK): widen the pin radius from 1 mi to 10 mi and re-check reach
after ~1,000 impressions. Schedule still shows the stale start "Nov 21, 2026 - ongoing" (harmless).

## 21. Correction: Meta cannot count the app's installs today (2026-12-04, night)

Earlier (sections 15-16) the assistant said Android installs can be counted through Google Play
without the Facebook SDK. **That was not supported by Meta's documentation.** Meta's Android install
measurement runs through the *Meta Install Referrer* (direct integration, needs code in the app plus the
Install Referrer Decryption Key from the Meta app's Basic settings) or through a mobile measurement
partner (AppsFlyer, Adjust, Branch...) or the Facebook SDK / App Events API. The app has none of them
(`Social-Media-Management` dataset: "Inactive, never received events"), so **Ads Manager will show 0
"Mobile App Install" even if people install, and "Maximize installs" has nothing to learn from.**
No source found confirms Meta can report installs with no SDK and no MMP at all.
Consequences: the Android campaign can still deliver and send people to the Play listing, but its install
result must be measured outside Meta (Play Console acquisition, daily new accounts in our own database).
Real fix, same as for iPhone: a build with the Facebook SDK (or the Meta Install Referrer).
Sources: developers.facebook.com/docs/app-ads/meta-install-referrer, AppsFlyer Meta integration notes.

## 22. Google Ads: new-advertiser offer (Canada), checked 2026-12-04

Official page (business.google.com/ca-en/google-ads/, banner "up to $1800 CAD in ad credit"):
| Offer | Credit | Spend required |
|---|---|---|
| A | $600 CAD | **$600 CAD in the first 60 days** |
| B | $1,200 CAD | $1,800 CAD in the first 60 days |
| C | $1,800 CAD | $3,600 CAD in the first 60 days |
The offer is picked before sign-up and applied when billing is entered; the credit is granted **after** the
spend threshold is met (you pay the first $600 yourself). New advertisers only (a Google Ads account
that already existed disqualifies; third-party sources disagree on extra rules: redeem within 14-20 days
of account creation, credit expires about 60 days after it is applied). Confirm on the offer's terms page
inside the account before relying on it. "Double the first $600" = offer A. At $600 / 60 days the
budget is about $10/day, not $3/day.
Why Google for PriceBack: Android installs are counted by Google Play itself (no SDK needed), a Search
campaign can target intent phrases ("costco price adjustment", "costco price match refund"), and app
campaigns run on Search, YouTube, Play and Display. Not verified: CPC levels, iOS install counting
(needs Firebase/SKAdNetwork). Policy watch: no implied Costco affiliation in ad text (trademark).
Account creation and payment are Maxim's steps; no Google Ads account was created or signed in.

## 23. Cost of the alternatives (benchmarks, 2026-12-04; vendor data, not PriceBack's own)

- **Apple Ads (Search Results):** cost per tap in Canada about US$1.17 (AppTweak 2025 median, all categories)
  to US$3.36 (SplitMetrics 2024-25); US finance apps about US$3-3.55 per tap and about US$8 per install;
  US utilities about US$2.90 per install. With roughly half of taps converting, expect about US$2.5-7 per
  install. Daily and total budget caps are set in the account.
- **Google Ads:** global average search CPC about US$5.4 (2025); Canada figure found only for 2023
  (about US$1.2); Android app install median about US$1.2 globally, North America about US$5.3. Niche,
  low-competition phrases may be cheaper: unverified, check Keyword Planner with Canada selected.
  The new-advertiser offer (A: $600 credit after $600 spend in 60 days) means about $10/day: too much for a test.
- **Unit economics (our own data):** 19 paying accounts of 693 (2.8 %; Ontario 5.6 %). At US$2.5-7 per
  install, a paying account costs about US$45-250 to acquire, against a US$49.99 yearly plan or US$3-10
  credit packs. Paid install ads do not pay back at today's conversion; improving the free-to-paid
  conversion and free channels come first.
