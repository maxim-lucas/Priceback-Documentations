# AdMob Setup and Store Declarations

**Status (2026-12-12): Android only.** Since Priceback #915 an iOS EAS build never links the SDK, whatever
`ADS_ENABLED` says (`config/profiles/eas.js` `adsBuildSwitch`); an Android build links it when `ADS_ENABLED=true` in
the EAS production environment. iOS stays as 4.0.3 (no ads, no ATT, App Privacy: no tracking). iOS ads come back only
with a code change there, after `Roadmap/Ads_Revenue_Concept.md` §4 step 0b.

**Status (2026-11-25):** the SDK links in a production build made with `ADS_ENABLED=true` (`config/adsSdkLane.js`, Phase E step 19); without it, absent as before. Original status: code merged and **ABSENT from production builds** (not merely inert —
the lab lane keeps the SDK out of the binary entirely). Buildable and testable
on `eas build --profile lab` as of 2026-08-31.
**Owner:** Maxim Lucas · **Date:** 2026-08-23, last revised 2026-08-31
**App version:** targeting 2.9.0

This is the runbook for the parts of the ads rollout that **cannot be done from
the repo**: creating the AdMob account, registering the apps, minting the ad
units, publishing `app-ads.txt`, and answering the two stores' privacy forms.
Work through it top to bottom — several steps block later ones, and two have
multi-day latency.

---

## ✅ Done 2026-11-09 — account, apps, units (record)

| What | Value | Where it lives |
| --- | --- | --- |
| Publisher | `pub-4663837040719790` (Google identity maxim.louka) | AdMob |
| Android app | `ca-app-pub-4663837040719790~9487798112` (Play `com.priceback`) | `app.json` |
| iOS app | `ca-app-pub-4663837040719790~8238065080` (App Store `6795860374`) | `app.json` |
| Banner, Android | `ca-app-pub-4663837040719790/5611901740` | EAS production `ADMOB_BANNER_UNIT_ANDROID` |
| Banner, iOS | `ca-app-pub-4663837040719790/3439540683` | EAS production `ADMOB_BANNER_UNIT_IOS` |
| Rewarded, Android | `ca-app-pub-4663837040719790/6545709469` (item `credit`, 1) | EAS production `ADMOB_REWARDED_UNIT_ANDROID` |
| Rewarded, iOS | `ca-app-pub-4663837040719790/9813377341` (item `credit`, 1) | EAS production `ADMOB_REWARDED_UNIT_IOS` |

- Account status: **being verified** (Maxim confirmed the program-policy attestation and resubmitted). Both apps: *Requires review — limited ad serving* until `app-ads.txt` is crawled.
- `app-ads.txt`: `google.com, pub-4663837040719790, DIRECT, f08c47fec0942fa0`, in Priceback-Website PR #21 (not live until merged).
- **Not done yet:** server-side verification URL on the two rewarded units (needs a backend with `/api/ads/ssv` deployed); prod `app_config` `ADMOB_REWARDED_AD_UNITS` = `6545709469,9813377341` (needs that backend too); payments/tax (W-8BEN-E) in AdMob → Payments; store declarations (Phase D).
- The build guard no longer requires TEST units to share the app id's publisher (Google serves them under any app id), so lab builds use the real app ids with the committed test units.

## ✅ Done 2026-11-25 — Phase D store declarations (record)

Made in the consoles on 2026-11-25, before the first ads build was uploaded.

**Google Play** (Ads + first Data safety approved the same day; second Data safety update in review):
- App content → **Ads: Yes**. **Advertising ID: Yes — Advertising or marketing.**
- Data safety: **Device or other IDs** collected + shared (Advertising or marketing); **App interactions** collected
  (Analytics, Advertising) + shared (Advertising); **Crash logs** and **Diagnostics** collected, not shared
  (App functionality, Analytics). Crash logs/Diagnostics/App interactions were missing from the live form although
  `Play_Data_Safety_Answers.md` listed them — the file and the console had drifted.
- Developer website on the listing is `https://www.priceback.ca/` → 301 to `priceback.ca/app-ads.txt` (200,
  text/plain). Google's crawler follows same-domain redirects.

**App Store Connect → App Privacy** (live immediately): now mirrors `app.json` `ios.privacyManifests` exactly —
Device ID, Advertising Data, Product Interaction, Coarse Location: linked, **used for tracking**, Third-Party
Advertising; Physical Address (postal code) added (it was in the manifest but missing from ASC).

**Privacy policy**: it said "we do not use data for cross-context behavioural advertising" and never named AdMob —
a contradiction with both labels. Fixed EN + FR (§ 3a Advertising) in Priceback-Website PR #24. **Must be merged
before the ads build reaches review.**

**Done 2026-11-25 (evening, 3.6.9):** Play "Changes ready to publish" (Ads declaration + Data safety) published, read
back empty with "App update published". `ADS_ENABLED=true` set in the EAS **production** environment (read back);
3.6.9 / 68 built from tag `v3.6.9` with it (Android → Play internal, iOS → App Store Connect). iOS version **3.6.9**
created in App Store Connect.

**Still owed before / at submission:**
- iOS: App Review notes (step 17) on version 3.6.9 — **not pasted**: the Notes field carried over from 3.6.4 holds
  3,971 of Apple's 4,000 characters (reviewer access instructions), so the ~520-character ads paragraph needs Maxim to
  shorten the existing text first. The paragraph is in the v3.6.9 GitHub release notes.
- ~~iOS build must be made with `ADS_ENABLED=true`~~ done (3.6.9).
- Age rating re-check (step 18) on both stores.
- `ADMOB_REWARDED_AD_UNITS` on prod `app_config` is **empty** (step 9d) — rewarded credits stay off until set;
  `/api/ads/ssv` is deployed on production (answers 400 to an unsigned call). SSV URL on the units unverified.
- `skAdNetworkItems` is still 13 ids and `NSPrivacyTrackingDomains` still the placeholder list (attribution only).

## 0. Read this first — expectations and the one irreversible risk

**Revenue at current scale will be small.** Store availability is Canada +
Egypt only and the install base is tiny (the Play listing was a paid app until
2026-08-17). Banner ads at this volume realistically earn **cents to low dollars
a month**. Everything below is a fixed compliance cost paid regardless of
volume. It is worth doing as groundwork; it is not a near-term income change.

**The one thing that cannot be undone:** serving a **real ad unit from a
non-production build**. Every developer device, internal tester and CI emulator
then generates impressions an advertiser paid for that no human saw. AdMob
calls this *invalid traffic*, and enforcement is not a warning email — it is ad
serving disabled or the **publisher account terminated, for the whole app,
retroactively, with earnings clawed back**.

The repo is built so this cannot happen by accident:

- `config/profiles/common.js` commits **Google's test unit ids**, never real ones.
- Real ids exist only as EAS env vars in the **production** environment.
- `app.config.js` → `assertAdsConfigIsShippable()` makes a real unit id in any
  non-production build a **fatal build error with no override**.

Do not work around those guards. If a build fails with that error, the
configuration is wrong, not the check.

---

## Phase A — AdMob account (start now; step A3 has multi-day latency)

1. **Create / confirm the AdMob account** at <https://apps.admob.com> using the
   **same Google identity that owns the Play Console listing** for
   `com.priceback`. If an AdSense account already exists on that identity,
   AdMob attaches to it — you cannot hold two.
2. **Payments profile** — AdMob → Payments → set up. Choose individual vs
   business to match the entity that owns the app and holds the bank account
   (Prosoft Inc, if that is the intended payee).
3. **Tax info (Canada)** — AdMob → Payments → Settings → Manage tax info. As a
   Canadian publisher paid by Google you complete the **US tax form**
   (`W-8BEN` individual / `W-8BEN-E` entity) claiming the Canada–US treaty
   rate. ⏳ **Google's review of tax forms takes days.** Start it before you
   need to be paid, not after. Confirm GST/HST handling if registered.
4. Record the **publisher ID** (`pub-XXXXXXXXXXXXXXXX`) — everything downstream
   keys off it.

## Phase B — Register apps and mint ad units (blocks the build)

5. **Android app** — AdMob → Apps → Add app → Android → *"Yes, it's listed on a
   supported app store"* → search `com.priceback` → link the Play listing.
   Record the **Android app ID** (`ca-app-pub-…~…`).
6. **iOS app** — same flow, App Store, bundle `com.priceback`, ASC app id
   `6795860374`. Record the **iOS app ID**.
   > Link to the live store listings rather than "not listed yet". That is what
   > unlocks store-verified reporting and app-ads.txt matching later.
7. **Create one Banner ad unit per platform.** Format **Banner** (adaptive
   sizing is a client-side request parameter, not a separate format). Name them
   explicitly, e.g. `PriceBack Android — Anchored Adaptive Banner`.
   ⚠️ **Ad format cannot be changed after creation.** Record both **unit IDs**
   (`ca-app-pub-…/…`).

8. **Put the two APP ids into the repo** — `app.json`, the
   `react-native-google-mobile-ads` plugin entry, replacing the
   `ca-app-pub-0000000000000000~0000000000` placeholders:

   ```jsonc
   ["react-native-google-mobile-ads", {
     "androidAppId": "ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY",
     "iosAppId":     "ca-app-pub-XXXXXXXXXXXXXXXX~ZZZZZZZZZZ",
     ...
   }]
   ```
   App ids are **not secrets** — they ship in every binary's manifest. They
   belong in `app.json` because the config plugin writes them into the native
   manifest/plist at prebuild, where `extra` cannot reach.

9. **Put the two UNIT ids into EAS production only** — never into the repo:

   ```bash
   eas env:create --environment production --name ADMOB_BANNER_UNIT_IOS \
     --value ca-app-pub-XXXXXXXXXXXXXXXX/IIIIIIIIII --visibility plaintext
   eas env:create --environment production --name ADMOB_BANNER_UNIT_ANDROID \
     --value ca-app-pub-XXXXXXXXXXXXXXXX/AAAAAAAAAA --visibility plaintext
   ```
   `plaintext` is correct — unit ids are extractable from any binary, and
   marking them sensitive only makes debugging harder.

   > **Do not set these in `development`, `preview`, `dev` or `device`.** The
   > build will fail on purpose if you do — see §0.

### Phase B2 — Rewarded ad units + server-side verification (added 2026-11-09)

"Watch a short ad, earn free credits" (Pay-as-you-go only). Design, economics and
the code map: `Technical/Rewarded_Ads_Earn_Credits.md`.

9a. **Create one Rewarded ad unit per platform** (format **Rewarded**, e.g.
    `PriceBack Android — Rewarded credits`). Reward item `credit`, amount `1` —
    the amount AdMob shows is cosmetic: **the server decides what a view pays**,
    never the ad unit.
9b. **Turn on server-side verification on each rewarded unit** → callback URL
    `https://<production backend host>/api/ads/ssv` (no query string), then
    **Verify URL**. The backend answers 200 to every correctly signed call, so the
    check passes even before the unit is listed in `ADMOB_REWARDED_AD_UNITS`.
    ⚠️ Set it only once a backend carrying `GET /api/ads/ssv` is deployed —
    against an older backend the check fails (404).
9c. **Rewarded UNIT ids into EAS production only**, same rule as banners:

    ```bash
    eas env:create --environment production --name ADMOB_REWARDED_UNIT_IOS \
      --value ca-app-pub-XXXXXXXXXXXXXXXX/RRRRRRRRRR --visibility plaintext
    eas env:create --environment production --name ADMOB_REWARDED_UNIT_ANDROID \
      --value ca-app-pub-XXXXXXXXXXXXXXXX/SSSSSSSSSS --visibility plaintext
    ```
    `assertAdsConfigIsShippable()` now checks the rewarded unit by the banner's
    rules: real unit outside production → fatal, no override; test unit in an
    ads-enabled production build → fatal unless `ALLOW_TEST_ADS_IN_PRODUCTION=1`;
    publisher must match the app id.
9d. **Tell the backend which units are ours** — prod `app_config`
    `ADMOB_REWARDED_AD_UNITS` = both unit ids, comma-separated. 🔴 This is a
    security control, not bookkeeping: Google signs **every** publisher's
    callbacks with the same keys, so without it anyone's AdMob app could point
    its SSV at our URL and mint our credits.
9e. Set `AD_REWARD_ECPM_USD` from the AdMob report (Rewarded, Canada) after the
    first weeks; credits per view = ⌊eCPM ÷ 1000 × `AD_REWARD_REVENUE_SHARE` ÷
    $0.01⌋. Then `AD_REWARD_ENABLED = true` (needs `ADS_ENABLED` too).

## Phase C — app-ads.txt (blocks full demand; ~24h+ crawl latency)

10. AdMob → Apps → **app-ads.txt** shows the exact line to publish. Add it to
    the **website repo** (`priceback.ca` is a separate repo) so it is served at
    **`https://priceback.ca/app-ads.txt`** as `text/plain`, HTTP 200, **no
    redirect**:

    ```text
    google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
    ```
11. **Both store listings' "Developer website" field must point at
    `priceback.ca`** — that is the only way crawlers find the file. Fix it in
    Play Console and App Store Connect if it points elsewhere.
12. Wait for AdMob to report the file as **"Found"** (24h to a few days).
    Until then expect materially reduced fill — this is the usual reason a
    correctly wired banner shows nothing on day one.

## Phase D — Store declarations (before submitting the ads build)

These are **mandatory** and Play will block the release without D2/D3.

> 🔴 **Order (2026-11-25): declarations first, upload second — the internal track
> included.** Since ads left the lab lane, a production build made with
> `ADS_ENABLED=true` carries `com.google.android.gms.permission.AD_ID` (measured
> in the merged release manifest). Play checks the Advertising ID declaration
> **at upload**, on every track, so an internal-track `eas submit` of that build
> is refused exactly like the 2.8.x upload was (#306) if step 15 still says
> "no". Do 13–15 in Play Console, then build and submit. The reverse holds too:
> once step 15 says "yes", a build *without* the permission is fine (Play only
> refuses the permission without the declaration). On iOS the ATT string and
> the tracking privacy manifest ship with the same switch; App Store Connect
> refuses **Submit for Review** (not the TestFlight upload) until step 16 is
> done.

### Google Play Console

13. **App content → Ads** → "Does your app contain ads?" → **Yes**. This adds
    the *Contains ads* badge to the listing.
14. **App content → Data safety** — the change the restored `AD_ID` permission
    forces:
    - **Device or other IDs** → Collected **Yes**, Shared **Yes**, purpose
      **Advertising or marketing**, not ephemeral.
    - **App activity → App interactions** → add **Advertising or marketing** as
      a purpose.
    - Re-confirm the *encrypted in transit* and deletion-request answers.
    > Cross-check against `Publishing-Compliance/Play_Data_Safety_Answers.md`
    > and update that file in the same pass so the two do not drift.
15. **App content → Advertising ID declaration** → declare the permission and
    select **Advertising or marketing**. ⚠️ Play **blocks the release** if
    `com.google.android.gms.permission.AD_ID` is in the manifest without this.
    This is the specific gate that the config-plugin change opens.

### App Store Connect

16. **App Privacy** → add:
    - **Identifiers → Device ID** — Used for Tracking ✔, linked to identity,
      purpose *Third-Party Advertising*.
    - **Usage Data → Advertising Data** — Used for Tracking ✔, same purpose.
    - Answer **Yes** to *"Does this app use data for tracking?"*
    > These must match `app.json`'s `ios.privacyManifests` exactly — Apple
    > cross-checks the declaration against the shipped manifest.
17. **Version → App Review notes** — state plainly:
    > The free tier shows AdMob banner ads. App Tracking Transparency is
    > requested on the first ad-eligible screen (Home, below the tracked
    > products list, or any scan screen) before any IDFA access. Subscribers
    > see no ads and are never shown the ATT prompt.
    > Pay-as-you-go users can also choose to watch a rewarded video ad
    > (Profile → "Watch a short ad") for free in-app credits; it is optional,
    > capped per day, and never shown to subscribers.

    Rewarded ads granting **in-app credits** are allowed on both stores (the
    credit is a consumable the app already sells; nothing is paid out in real
    money). Do not word it as "free money" or a cash reward.

    Reviewers reject ATT implementations they cannot reproduce — give them the
    exact path.
18. Re-check the **age rating** answers on both stores now that ads are present.
    The app requests `MaxAdContentRating.PG`.

## Phase E — Ship dark, then light

> ⚠️ **Rewritten 2026-08-31.** Step 19 used to read *"the build-time switch is
> `true` on the production EAS profile"*. That was true when this runbook was
> written and became actively dangerous: a committed `ADS_ENABLED: "true"` on
> the production profile is **Bugs #217**, which made every production build
> impossible for two days (`assertAdsConfigIsShippable` refused at EAS's "Read
> app config" phase, both platforms, 30 s in, reported only as "Unknown
> error"). It was removed in PR #293. **Do not put it back** until a real AdMob
> app id is in `app.json`; `adsConfig.test.js` flips on its own the moment one
> is, and starts requiring the flag instead.

### Where the switches actually live now

Ads are gated in **four** places, and all four must be true before a banner
mounts. Phase E is about the last two.

| gate | where | today |
| --- | --- | --- |
| is the SDK in the binary at all? | `config/adsSdkLane.js` → `adsSdkLinked = labEnabled \|\| adsEnabled` (since 2026-11-25), applied to the config plugin, `expo.autolinking.exclude` (relaxed by `scripts/laneAutolinking.js`), the AD_ID / ATT / privacy-manifest plugins and `assertAdsUnlinked` | follows the build switch below |
| build-time ads switch | `config/profiles/common.js` → `adsEnabled`; `ADS_ENABLED=true` in the **EAS production environment** (never committed in `eas.json`) | **false** in production until Maxim sets it; `"true"` on the `lab` profile |
| remote kill switch | backend `app_config` → `ADS_ENABLED`, read via `/api/me` | **false** on both environments |
| subscriber check | `src/services/adsService.js` | fails closed — "unknown" means hidden |

A production build today compiles **no ads code at all**, so "ship dark" is no
longer the accurate description of it: the code is *absent*, not inert. That
distinction cost four Android builds (Bugs #222/#224) and is the reason the lane
exists.

19. **Release with ads off.** Nothing to do: `adsEnabled` is `false` in the
    committed defaults and the production profile sets no `ADS_ENABLED`. Ship
    and let the release reach users first.

    ~~Moving ads OFF the lab lane is a separate change~~ — **done 2026-11-25**
    (Priceback `feat/ads-sdk-in-store-builds`). The exclusion and the plugin
    filter were not deleted; both now follow one rule, `config/adsSdkLane.js`,
    so a production build links the SDK exactly when it is built with
    `ADS_ENABLED=true`, and a build without it is byte-identical to before.
    `assertAdsUnlinked` (eas-build-post-install) now fails in both directions:
    SDK linked without the switch, or the switch without the SDK (an ads build
    that would earn $0). Measured locally, `bundleRelease` with the switch:
    `:react-native-google-mobile-ads:compileReleaseKotlin` passes on Expo 55's
    Kotlin 2.1.20 (SDK 16.0.0 / play-services-ads 24.6.0); the merged manifest
    carries our app id, `DELAY_APP_MEASUREMENT_INIT` and AD_ID; R8 ran out of
    heap at the template's 2 GB, fixed by `plugins/withAndroidGradleHeap.js` (re-run at 4 GB: BUILD
    SUCCESSFUL, R8 kept the AdMob classes)
    (4 GB).

    **Turning ads on in the internal (and then store) build**, in this order:
    Phase D steps 13–15 in Play Console → `eas env:create --environment
    production --name ADS_ENABLED --value true` (the ADMOB_* units are already
    there) → `<build app>` → internal track → step 20 on a real phone → step 21.
    The internal binary is the one promoted to production, so it must be built
    with the production profile, real units and the switch.

20. **Verify on real hardware** from a release build that links the SDK — the
    internal-track production build with `ADS_ENABLED=true`, or a `lab` build.
    Never a dev-client build. Test with a **Pay-as-you-go** account: `ads.payg`
    is `isPayAsYouGo` (`backend/server.js`), true only when the account has no
    plan tier (or `free`) and is not the App Review account — an account on any
    plan sees no ad, by design. Until AdMob approves the account, real
    units no-fill and the slots stay collapsed (no gap) — that is not a bug:
    - free user + flag on → banner in all six slots, showing a **Test Ad**;
    - subscriber → **no banner and no gap**;
    - ATT prompt appears once, at the right moment, free users only;
    - R8 stripped nothing (this failure is release-only and silent — the banner
      simply never fills).
21. **Flip the remote flag**: set `ADS_ENABLED = true` in the backend
    `app_config` table. Clients pick it up on their next `/api/me` reconcile —
    minutes, no release. **This is also the kill switch**; setting it back to
    `false` removes every banner just as fast.

    To test a `lab` build before any of that, flip the row on the
    **development** project (`gnedluuylimjwdmtvswl`) only — that is the backend
    the `lab` profile points at. Prod's row stays `false`.
22. Watch AdMob fill rate and Sentry for a few days. Only then set the real unit
    ids (step 9) and cut the release that carries them.

---

## Where the repo stands (2026-08-31)

Everything that can be done without an AdMob account is done, on the
`development` branch (`feat/ads-buildable-on-lab-lane`). Phases A–D are yours.

**Done:**

- The Android build deadlock is broken. `react-native-google-mobile-ads` is
  pinned to **16.0.0**, the last release shipping play-services-ads 24.6.0
  natively — Kotlin metadata 2.1.0, which is what React Native 0.83.6's pinned
  Kotlin 2.1.20 can read. `plugins/withAdsSdkKotlinPin.js` is deleted: it forced
  24.6.0 under 16.5.0, whose own Kotlin calls `AgeRestrictedTreatment`, a 25.x
  API — trading a metadata error for an unresolved-reference one (Bugs #222).
- `scripts/laneAutolinking.js` makes `expo.autolinking.exclude` lane-aware. It
  only ever relaxes, and only on the lane, so a missed run costs a developer a
  banner and can never leak the SDK into production. Measured both ways:
  lane off → 14 modules, ads absent; lane on → 15, ads present.
- `app.json` carries Google's **sample app ids** rather than the all-zero
  placeholders, so the publisher-agreement check passes on the lab lane and the
  SDK will initialize. A new guard makes an ads-enabled *production* build
  carrying a sample app id fatal — the sample ids are valid, so the crash that
  used to backstop this is gone.
- `ADS_ENABLED: "true"` on the **`lab` profile only**.

**Not verified — no EAS build has been run.** Whether the SDK compiles on
Android under 16.0.0 is exactly what `eas build --profile lab -p android`
answers, and nothing short of it does. A tag and a green test run prove a commit
was cut, never that a binary was produced.

**Still blocked on you:** Phases A–C (account, tax forms, app ids, unit ids,
`app-ads.txt`) and Phase D (the two stores' declarations). Do **not** flip
Play's Advertising ID declaration or Data Safety, or ASC's App Privacy, until
ads actually ship to production — a declaration ahead of the binary is the same
class of mistake as #301, pointing the other way.

---

## Guardrails to preserve

| Guardrail | Where | Why it exists |
| --- | --- | --- |
| Real unit id outside production → fatal build | `app.config.js` | Invalid traffic → account termination. **No override by design.** |
| Test unit in ads-enabled production → fatal | `app.config.js` | Fills 100%, earns $0, invisible until a payout that isn't. Override: `ALLOW_TEST_ADS_IN_PRODUCTION=1`. |
| Publisher-id mismatch → fatal | `app.config.js` | A unit from another account never fills; the only symptom is a blank space. |
| `AD_ID` must stay unstripped | `__tests__/withAndroidPermissionCleanup.test.js` | Re-stripping zeroes the advertising ID on API 33+ and halves revenue silently. |
| Committed defaults are test ids + ads off | `__tests__/adsConfig.test.js` | Keeps the dark ship and the invalid-traffic guard honest. |

### ⚠️ EEA / UK guardrail — do not widen availability without reading this

There is **no UMP consent form** in the app. That is safe *only* because store
availability is **Canada + Egypt**, so no EEA/UK users exist. Google enforces
its EU user-consent policy **by user geography, not by your intent**.

**Adding any EEA/UK country to store availability without first wiring
`AdsConsent` (requestInfoUpdate → loadAndShowConsentFormIfRequired, before
`mobileAds().initialize()`) would serve ads non-compliantly.** The SDK for this
is already bundled with `react-native-google-mobile-ads`; only the code and a
translated privacy-options entry in Profile are missing.

## Still owed (not blocking the dark ship)

- [ ] **Privacy policy** on `priceback.ca` (separate repo), EN + FR: disclose
      advertising, the advertising identifier, and Google as a recipient.
      **This must land before the store declarations in Phase D.**
- [ ] `NSPrivacyTrackingDomains` in `app.json` currently holds a **documented
      placeholder list**. Replace it from the SDK's own manifest after an iOS
      prebuild: `find ios/Pods -name PrivacyInfo.xcprivacy`, then take the
      union declared by `GoogleMobileAds` and `UserMessagingPlatform`.
      ⚠️ When ATT is denied, iOS *fails* requests to listed domains — never
      list a domain the app itself needs.
- [ ] `skAdNetworkItems` in `app.json` holds **13** of Google's 50+ ids.
      Refresh from
      <https://developers.google.com/admob/ios/privacy/strategies> before the
      store build. Missing ids cost attribution coverage only, never runtime
      behaviour.
- [ ] **Unverified:** that `react-native-google-mobile-ads@16.5.0` builds
      cleanly under Expo SDK 55 prebuild. Gate this with `npx expo prebuild
      --clean` plus a `preview` EAS build on both platforms **before** the
      production build. Fallback ladder: 16.4.0 → 16.3.4; do not go below
      16.3.x, where the New-Architecture/bridgeless fixes landed.
