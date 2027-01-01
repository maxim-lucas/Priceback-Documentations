# Release 4.0.3 — the store build without ads (answers App Review, 4.0.1)

> **History only.** Replaced by 4.3.0 (2026-12-31), which carries ads on both stores: `REVIEWER_NOTES.md` and
> `AdMob_Setup_And_Store_Declarations.md`. Do not copy the texts below into a store form.

**Decided by Maxim, 2026-11-30:** ship without ads, *"document it to be delivered in the next version, fix also any
declaration change due to removing ads"*. Why: `Publishing-Compliance/App_Store_Rejections.md` §5.

4.0.1 (70) cannot be resubmitted: its binary carries `NSUserTrackingUsageDescription`, and App Store Connect will not
accept "no tracking" for it. The answer is a new binary, **4.0.3 / build 72** (4.0.2 / 71 is tagged and was built with
`ADS_ENABLED=true`, so it has the same problem).

## Already done (2026-11-30)

| What | Where | State |
|---|---|---|
| `ADS_ENABLED=false` | EAS → production environment | set, read back |
| Production config resolved with it: no ATT string, `NSPrivacyTracking: false`, no tracking domains, no Advertising Data, no AdMob plugin | `npx expo config --type introspect` | verified |
| iOS reviewer account shown as a free shopper, trial open; Android unchanged | Priceback #821 | merged, live |
| App Privacy: Coarse Location, Device ID, Product Interaction → no Third-Party Advertising, not used for tracking | ASC → App Privacy | published |
| Ads comeback checklist: step 0b (ATT reachable by App Review) | `Roadmap/Ads_Revenue_Concept.md` §4 | written |
| The rejected version renamed **4.0.1 → 4.0.3**; App Review Notes replaced with the paste-ready block (3,414 chars, code bare) | ASC → iOS App Version | saved 2026-12-01, read back |
| Description EN + FR: "EARN FREE CREDITS / GAGNEZ DES CRÉDITS GRATUITS" (rewarded video) removed, "with no ads / sans publicité" dropped from the Unlimited line; EULA + Terms + Privacy links kept | ASC → Description | saved 2026-12-01 |
| What's New EN + FR: the "earn free credits by watching a short video" line removed; 4.0.2's two lines added (deeper savings, compare with nearby warehouses) | ASC → What's New | saved 2026-12-01 |
| Version bump 4.0.3 / 72 / 72 on `main` (no tag, no build) | Priceback #822 | merged |
| Privacy policy EN + FR "no ads in the current version" | Priceback-Website #26 | open, merge at release |

## The release, in order

1. **`<build app>`** with version 4.0.3 (bump done in #822 → tag `v4.0.3` → GitHub release → `eas build --profile
   production` both platforms). In the build log check `[app.config] … adsSdk=absent`. The `eas-build-post-install` guard
   (`assertAdsUnlinked`) fails the build if AdMob still resolves.
2. **iOS, once build 72 is processed in ASC:**
   1. The version is already 4.0.3 (renamed from the rejected 4.0.1, notes and texts done). Select build 72; attach
      **all six IAPs** (Unlimited Monthly, Annual, Monthly (Free Week),
      Starter, Pro, Max). They do not carry forward.
   2. **App Privacy → Data Types → Edit → untick Advertising Data → Publish.** ASC accepts it only now (it refused on
      2026-11-30 because 4.0.1 carries the ATT string). Then read the page back: "Data Used to Track You" must be gone
      and no type may say "Used for tracking purposes" or "Third-Party Advertising".
   3. **App Review Information → Notes:** paste the block from `REVIEWER_NOTES.md` → "App Store Connect Notes —
      paste-ready". It starts with the access code, written bare. Sign-in required: unticked (the code is not a
      username/password).
   4. Description of every localization still ends with the EULA + Terms + Privacy links (rejection #4).
   5. What's New: from the v4.0.3 GitHub release. Do **not** mention ads.
   6. Submit, then **reply to App Review on the 4.0.1 thread** (text below), so the reviewer who wrote it reads it.
3. **Android, BEFORE the 4.0.3 upload reaches production:**
   - **Store listing (EN + FR):** remove any "watch a short video / earn free credits" and "ad-free / no ads"
     subscription wording, as was done on the App Store (not checked on 2026-12-01: the Chrome profile used had no
     Play Console access).
   - App content → **Ads → "No"**, once 4.0.3 is the only release on every track. (Play refuses an AD_ID permission
     without the declaration, never the reverse, so the upload itself is safe either way; the declaration must
     simply be true once nothing with ads is live.)
   - App content → **Advertising ID → "No"** (4.0.3 has no `AD_ID`: `withAndroidAdsPrivacyLane` strips it with the
     lane off).
   - **Data safety:** remove "shared" for Device or other IDs and App interactions, and the "Advertising or marketing"
     purpose everywhere. Keep Crash logs / Diagnostics (App functionality, Analytics) and App interactions collected
     (Analytics). Update `Play_Data_Safety_Answers.md` in the same session so the file and the console agree.
4. **Website (Priceback-Website), merged the day 4.0.3 is live on both stores:** the privacy policy (EN `§ 3a`, FR
   `§ 3a`) stops saying "The free tier shows ads from Google AdMob". Prepared as a PR, not merged before the release:
   older binaries still contain the SDK until users update.
5. **Read back** each console after saving, and tick §0 of `App_Store_Rejections.md`.

## Reply to App Review (4.0.1 thread), ready to send with the 4.0.3 submission

> Hello, thank you for the review.
>
> **App Tracking Transparency.** PriceBack does not track users. Version 4.0.3 (build 72) contains no advertising SDK
> and does not use App Tracking Transparency, and our App Privacy information now declares no tracking.
>
> **In-App Purchases.** Our in-app purchases are sold on the Canadian App Store only. Please use a Sandbox Apple
> Account whose Country or Region is Canada (Settings > Developer > Sandbox Apple Account); on another storefront the
> store returns no products and the app says "Purchases are only available in Canada". To reach them:
> 1. On the sign-in screen tap "Have an access code?", enter <ACCESS CODE> and tap Sign in.
> 2. Setup: postal code M5V 3L9, province Ontario, tick both agreements, tap Finish.
> 3. Unlimited Monthly (Free Week): the "Start free. Pick your trial." screen opens next. Tap "Start my free week".
> 4. Unlimited Monthly, Unlimited Annual and the credit packs: tab "Me" > "Unlimited or credits".
>
> The same steps are in the App Review Information notes. Thank you.

## If Maxim allows the US storefront (open)

Adding the **United States** to each IAP's availability (ASC → the product → Availability) makes the products appear
for a reviewer on the US storefront; the app itself stays Canada-only, so no US customer can install it. Then the
storefront paragraph in the notes and the reply can stay as a fallback rather than the only path. Not done: it changes
where products are on sale.
