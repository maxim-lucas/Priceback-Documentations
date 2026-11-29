# Meta Ads deferred deep links (Google Play and App Store)

Built 2026-11-29. App PR Priceback #803, website PR Priceback-Website #25.

A shopper taps a Meta ad, installs PriceBack, signs up, and lands on the screen the ad named, with its promo code
applied. With the app already installed, the same link opens that screen directly.

## Status

| Piece | State |
|---|---|
| `https://priceback.ca/open/…` web link | Live (website `main`) |
| App: direct link, Android install referrer | In `main`; reaches shoppers with the **next app build** |
| App: Meta SDK (deferred link on both stores, install reporting) | In `main`, **switched off**: needs `META_APP_ID` + `META_CLIENT_TOKEN`, then a build |
| Meta app and business access | **Not available.** `Operations/Meta_Business_Access_Setup.md` |
| Store declarations and privacy policy | **Owed before the first build with the SDK.** `Publishing-Compliance/Meta_SDK_Store_Declarations.md` |

**Never verified:** no native build with the SDK has been compiled, and no real ad has delivered a deferred link.
See *Verification owed*.

## The link

```
priceback://open/<destination>?promo=CODE&c=<campaign>          in Ads Manager
https://priceback.ca/open/<destination>?promo=CODE&c=…&s=…      websites, posts, emails
```

| Destination | Opens |
|---|---|
| `home` (default, and any unknown name) | Home |
| `scan` | Receipt scan |
| `receipts` | Receipts tab |
| `deals` | Deals tab |
| `guarantee` | Price-Drop Guarantee |
| `invite` | Invite a friend |
| `plans` | Paywall. **Never for a subscriber**: shown only when the server answers `creditExempt: false` and the phone agrees; otherwise Home |

- `promo`: 3–32 of `A-Z 0-9 _ -`. Applied through the normal `POST /api/me/promo-code`; the server decides. A refusal
  is silent (the paywall keeps its promo box). Offline: the link is kept and retried.
- `c`: campaign label for our analytics. `s`: source slug for the web link.
- A link can only pick from the list. It never carries a route name or parameters.

**A new destination** is added in two places: `AD_DESTINATIONS` in `src/services/adLink.js` and in the website's
`worker.js`.

## How each case works

| Case | Android | iPhone |
|---|---|---|
| App installed, Meta ad | Meta opens `priceback://open/…` | same |
| Not installed, Meta ad | Meta SDK `fetchDeferredAppLink` on first launch | same; Meta's match depends on the tracking permission |
| Not installed, `priceback.ca/open/…` | Play install referrer (`pb_link`, `pb_promo`) | **Not deferred.** App Store, then Home |
| Installed, `priceback.ca/open/…` | Chrome: opens the app. Facebook/Instagram browser: Play ("Open") | App Store ("Open"), or the "Open in PriceBack" link |

Meta documents deferred deep links as depending on its SDK (or a measurement partner), and third-party guides report
that on iOS the match needs tracking permission or Meta's aggregated measurement. Treat iOS as best effort.

## In the app

```
App.js  startAdLinks(navigationRef)  ──┬─ Linking (direct link)
                                       └─ resolveDeferredAdLink()   first launch of a fresh install, once
                                             1. startMetaSdk({ask:true})   iOS tracking prompt
                                             2. fetchMetaDeferredLink()    8 s limit
                                             3. Android: install referrer
                  saveAdLink  →  AsyncStorage `ad_link_pending_v1` (7 days)
NavigationContainer onReady / onStateChange → scheduleAdLinkDelivery (600 ms)
                  deliverAdLink  only when the root screen on top is `Main`
```

- The link waits through onboarding, sign-in, the trial screen and any paywall.
- A notification tap that launched the app goes first; the ad link opens when the shopper is back on Main.
- A directly tapped link wins over a deferred one.
- An app **update** is never asked (`onboardingComplete` already true), so existing shoppers see no new prompt at
  first launch of this version.
- Analytics events: `ad_link_received`, `ad_link_opened` (`source`: `direct` | `meta` | `play_referrer`,
  `destination`, `campaign`).

| File | Role |
|---|---|
| `src/services/adLink.js` | Grammar and destinations (pure) |
| `src/services/adLinkService.js` | Receive, keep, deliver |
| `src/services/metaSdk.js` | The only file that touches the Meta SDK |
| `config/metaSdkLane.js` | The one build switch |
| `config/metaTracking.js` | iOS permission wording (EN, FR) and tracking domain |

## The build switch

`linked = META_APP_ID (digits) and META_CLIENT_TOKEN (32 hex)`. Off: no SDK in the binary, no plugin, no declaration
change. One set without the other fails an EAS build.

Everything that follows it: `app.config.js` (plugin `react-native-fbsdk-next@13.4.3`, permission wording),
`react-native.config.js`, `scripts/laneAutolinking.js` (relaxes `expo.autolinking.exclude` at postinstall),
`scripts/assertAdsUnlinked.js` (fails the build when the resolver disagrees), both ads privacy-lane plugins
(`AD_ID`, `NSPrivacyTracking`, domain `ep1.facebook.com`).

SDK settings: auto-init **on** and auto-logged app events **on** (install reporting needs them, library issue #598),
advertiser ID collection **on** for Android; iOS sends it only after the tracking permission is granted.

**To switch on** (after the Meta app exists and the declarations are done):

```bash
eas env:create --environment production --name META_APP_ID --value <id> --visibility plaintext
eas env:create --environment production --name META_CLIENT_TOKEN --value <token> --visibility sensitive
# same two in --environment preview for the test build
```

Local build: the same two names in `.env.local`. `npm run lane:sync` modifies `package.json`; never commit that.

To switch off again: delete the two variables and build.

## Using it in Meta Ads

1. Campaign objective **App promotion**, app = the PriceBack app (one campaign per store).
2. In the ad, put the same value in **Deep link** and **Deferred deep link**, for example
   `priceback://open/scan?c=fall-launch` or `priceback://open/plans?promo=BLACK&c=bf`.
   Never put a Play Store or App Store address there.
3. For other placements (traffic ads, posts, creators), use `https://priceback.ca/open/guarantee?s=meta&c=…`.

Field names are from third-party guides; check them in Ads Manager.

## Verification owed (before any spend)

1. `preview` build with the two variables, **both platforms**. First thing that can fail: native compile with the SDK
   (Android resolves `facebook-android-sdk:18.+`; the 18.x POM asks Kotlin 1.8.20, so no AdMob-style Kotlin clash is
   expected; iOS pods `FBSDKCoreKit ~> 18.0`).
2. Meta **App Ads Helper** (developers.facebook.com/tools/app-ads-helper): "Test deep link" and "Test deferred deep
   link" with `priceback://open/guarantee`, app uninstalled first, then fresh install and sign-up.
3. Events Manager shows the install / app activation for both platforms.
4. Android web link: on a phone without the app, open `priceback.ca/open/deals?s=test`, install from that Play page.
   Needs a Play-installed build (a sideloaded APK has no referrer).
5. Subscriber account: `priceback://open/plans` opens Home, no paywall.

## Cost

No server change, no scheduled job, no new service. The web link is one Cloudflare Worker request per tap.

## Old app builds

Builds before this one ignore `priceback://open/…` (the app just opens). No backend or database change.

## Not built

- iOS universal links / Android App Links on `priceback.ca/open` (needs `apple-app-site-association`,
  `assetlinks.json` and an app entitlement).
- Deferred links on iPhone outside Meta (would need a measurement partner).
- Purchase events to Meta (optimising for subscriptions). RevenueCat has a Meta integration; decide separately.
