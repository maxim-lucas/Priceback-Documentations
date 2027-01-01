# Ads revenue concept — Pay-as-you-go only, Deals first

**Asked by Maxim, 2026-11-24:** *"plan also a full ads style concept to maximize the revenue of the app specially in
the deals section (pay as you go only) all subscribers cant see any ads anywhere. implement the mechanism also … if
AdMob fail the design doesnt show any gabs … before ad activation it should remain as of today."*

> **2026-11-30 — the ads SDK is OUT of store builds again (Maxim).** 4.0.1 was rejected under Guideline 2.1: it
> carried AdMob and the ATT prompt (`ADS_ENABLED=true` in the EAS production environment), but the prompt only fires
> once the server `ADS_ENABLED` switch is on (it is off: AdMob is not approved) and never for a subscriber, so App
> Review could not find it. `ADS_ENABLED` is now `false` in the EAS production environment; from 4.0.3 the binary has
> no AdMob, no ATT string and a privacy manifest that claims no tracking (`plugins/withIosAdsPrivacyLane.js`). Bringing
> ads back is §4, **including step 0b** (`Publishing-Compliance/App_Store_Rejections.md` §5).
>
> **2026-12-31 — the ads SDK is BACK in the store builds of both stores, from 4.3.0 (84).** Priceback #1021. Google
> approved it the same day; Apple's version is ready and waits for the recording of step 0b (c). The server switch stays
> off until both are public, and Maxim publishes both by hand.

Status: **mechanism shipped OFF** (app, branch into `main-test-features`). Nothing changes on screen until the build
switch, the server switch and the AdMob units are turned on — that is Maxim's call (CLAUDE.md, ground rules §6: a
behaviour is switched on only once measured).

---

## 1. The rules that do not move

| Rule | Where it is enforced |
|---|---|
| A subscriber never sees an ad, anywhere, not for one frame. | `src/services/adsService.js` (`shouldShowAds`) fails closed: build switch `extra.adsEnabled` + `extra.adsSdkLinked`, server `ADS_ENABLED`, a **resolved** free plan (`premium.active === false`), the server's Pay-as-you-go verdict `ads.payg` from `/api/me`, a configured unit id. The hook starts `false` and resets on blur. |
| Pay-as-you-go only. A trial or a plan in force is not Pay-as-you-go. | `ads.payg` is the server's word (subscriberAccess / `isCreditExempt`), never the phone's cache. |
| Before activation the app is exactly as today. | Screens mount **no ad component** while the gate is closed (`adsOn ? <AdBanner/> : null`), and the Deals list is **not interleaved** (`interleaveAds` only runs once the gate opened). Pinned by `__tests__/dealsAds.test.js`. |
| A failed / no-fill / slow ad leaves no gap. | `components/AdBanner.js` invariant 3: until `onAdLoaded`, the slot is a bare unstyled view around the SDK view (zero height): no card, no padding, no label, none of the caller's margins. A failure renders `null`. Pinned by `__tests__/AdBanner.test.js` ("no gap before the ad loads"). |
| Ads are labelled and never confusable with content. | The "Ad" label + "Remove ads" link above the creative, drawn only with a loaded creative. |
| No accidental-click surfaces. | "Remove ads" above the creative, never beside or below it; ads never as the first or last row of a list, never two in a row. |

## 2. Placements (one table: `src/constants/adPlacements.js`)

| Slot | Screen | Format | Rule | Why |
|---|---|---|---|---|
| `dealsFeed` | Deals list | **Medium rectangle 300×250** (`mrec`), inside the white list card | first after 4 deals, then every 8, at most 4 per list; never first/last | Deals is the most-viewed browse surface of a free shopper and the one with commercial intent; MREC in-feed has the best eCPM of the banner formats |
| `dealsFooter` | Deals list end | Anchored adaptive banner | only when the list has deals | end-of-content, zero intrusion |
| `warehousePricesFooter` | Warehouse prices end | Anchored adaptive banner | — | second browse surface |
| existing | Home, Purchases, scan intros, barcode not found, credit history, help | Anchored adaptive banner | unchanged (`AdBanner slot=…`) | end-of-content spaces (#558) |
| rewarded | Me · Earn free credits | Rewarded video | daily cap from `/api/me` `ads.reward` | the shopper chooses it; pays in credits (#558, `Technical/Rewarded_Ads_Earn_Credits.md`) |

Changing a rate (`firstAfter`, `every`, `max`) is one line in the table; every screen reads it.

## 3. Revenue levers, in order (next phases, not built)

1. **Turn on what is built** (Deals feed + footers + existing banners + rewarded), measure fill and eCPM per slot for
   two weeks (`AdMob → Reports by ad unit`; one ad unit per slot so the report separates them).
2. **Native ads in the Deals feed** (`NativeAd` / `NativeAdView`, react-native-google-mobile-ads ≥ 14): a "Sponsored"
   card drawn like a deal row. Typically 1.5–3× a banner's CTR. Same slot, same rule, same gap-free contract.
3. **Interstitial at a natural break** — never on open, never during a scan: e.g. after the 4th deal opened in one
   session, at most one per 10 minutes and two per day. Off by default, behind its own server switch.
4. **Mediation** (AppLovin / Meta Audience Network through AdMob mediation) once volume justifies it: raises fill in
   Canada at low volume.
5. **Remote tuning**: move the placement table to `/api/me` (`ads.placements`) so rates change without a release;
   the phone table stays the fallback.

## 3b. Android + web ads, on hold until the next app version (Maxim, 2026-12-12): CLOSED by 4.3.0

> **2026-12-31:** the hold is over and the plan below changed: the ads version is 4.3.0 on **both** stores, iPhone
> included (#1021, not #915). Steps 1 to 4 are done; the privacy policy covers the iPhone too. Step 5, the server switch,
> waits until both versions are public and for Maxim's go. Step 6 has not started.

> "hold the ads now, we should build the latest updates in the next version (app) before enabling ads to avoid being
> blocked upon approval it takes weeks … add it to the roadmap to be done in the next days"

**Why the wait:** an ads declaration or an ads build sent to review now could hold the pending app updates in store
review for weeks. Ship the current updates first, as their own version; turn ads on in the version after.

**Ready (2026-12-12):** web ads are live (AdSense on priceback.ca, app.priceback.ca, partners.priceback.ca; `ads.txt`).
Priceback #915: the ads build switch is Android-only; iOS never links AdMob (stays as 4.0.3, no ATT).

**To do in the next days, in this order, after the next app version is approved on both stores:**
1. Play Console (account that owns PriceBack): App content → Ads **Yes**, Advertising ID **Yes**; Data safety back to the
   2026-11-25 answers (`Publishing-Compliance/AdMob_Setup_And_Store_Declarations.md`). Read back.
2. Priceback-Website #26 (privacy "no ads") rewritten: ads on Android and the web, none on iPhone. Merge before step 4.
3. EAS production env `ADS_ENABLED=true` (iOS is safe by #915).
4. Android-only release (`<build app>` for Android): bump, tag, GitHub release, `eas build -p android --profile production`,
   Play submission (Maxim's go-ahead).
5. Prod `app_config.ADS_ENABLED=true` once Play shows Ads: Yes and the ads build is live.
6. Later, separately: rewarded ads (verify the SSV URL on both rewarded units, set `ADMOB_REWARDED_AD_UNITS`, then
   `AD_REWARD_ENABLED`).

## 4. Turning it on (checklist)

0. ~~Prerequisite — the SDK is not in store builds.~~ **Done 2026-11-25** (Priceback `feat/ads-sdk-in-store-builds`):
   one rule, `config/adsSdkLane.js` (`adsSdkLinked = labEnabled || adsEnabled`), read by the config plugin filter,
   autolinking, the AD_ID / ATT / privacy-manifest plugins, `assertAdsUnlinked` and `adsService`. A production build
   with `ADS_ENABLED=true` in the EAS production environment links the SDK; without it the build is unchanged.
   Measured locally (`bundleRelease`): the ads module compiles on Kotlin 2.1.20 (SDK 16.0.0); R8 needed more than the
   template's 2 GB heap → `plugins/withAndroidGradleHeap.js` (4 GB). **Store declarations (Play Advertising ID, Data
   safety, Contains ads) must be done BEFORE the first upload of that build, internal track included** —
   `Publishing-Compliance/AdMob_Setup_And_Store_Declarations.md` Phase D.

0b. **App Review must be able to see the ATT prompt (rejection §5, 2026-11-30).** Before the build that brings the SDK
   back is submitted: (a) the ATT prompt is requested at first launch on a fresh install, for every account, the
   reviewer's included, whatever the server switch and the plan say (the request is harmless for a subscriber; the ads
   gate still decides whether an ad is shown); (b) no custom screen before it offers a way out ("Not now" is the 2.8.18
   rejection, 5.1.1(iv)): one Continue button, then the system prompt; (c) a screen recording on a physical iPhone
   showing (a) and (b) goes in App Review Information → Attachment; (d) App Privacy declares the tracking types again;
   (e) the reviewer notes' "No ads, no tracking" paragraph is replaced. Never set `ADS_ENABLED=true` in the EAS
   production environment before (a)–(c) are in the binary.
   **4.3.0, 2026-12-31:** (a) and (b) are in the binary (Priceback #934, `adsService.requestAttAtLaunch`); (d) published and
   read back; (e) replaced, and the notes now open with the way to the question. **(c) is missing: it needs Maxim and a
   real iPhone.**

1. AdMob: one banner unit per slot (`dealsFeed` MREC, `dealsFooter`, `warehousePricesFooter`), app-ads.txt crawled.
2. Build: `ADS_ENABLED=true` in the EAS production environment (no lab lane), unit ids in `extra.admobBannerUnitId` (today one id serves every
   slot; per-slot ids are a follow-up in `getBannerUnitId(slot)`).
3. Server: `ADS_ENABLED` on; confirm `/api/me` sends `ads.payg` for a Pay-as-you-go test account and not for a
   subscriber, a trial or an admin.
4. Device check as a subscriber (fresh install and an existing one): no ad anywhere — `/health` → `subscriberAccess`
   stays clean.
5. Store declarations: `Publishing-Compliance/AdMob_Setup_And_Store_Declarations.md` (data safety, ATT copy).

## 5. Tests that pin it

- `__tests__/dealsAds.test.js` — the feed rule (never first/last/consecutive, max), gate closed = list unchanged and no
  ad mounted, gate open = MREC rows + footer, a failed ad leaves the deals intact, no deals = no footer.
- `__tests__/AdBanner.test.js` — no card/label/margins before load, card + label after load without remounting, MREC
  size, failure after load collapses.
- `__tests__/adsService.test.js` — the gate itself (subscriber, unknown plan, server switch, Pay-as-you-go word).
