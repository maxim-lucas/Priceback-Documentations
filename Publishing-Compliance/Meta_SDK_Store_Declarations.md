# Meta SDK: what to declare before the first build that carries it

Written 2026-11-29. The SDK is off until `META_APP_ID` and `META_CLIENT_TOKEN` are set
(`Technical/Meta_Deferred_Deep_Links.md`). Do these first; Play checks the advertising ID declaration at upload.

## What the SDK sends to Meta

App install and open events, device and OS information, IP address (coarse location can be derived), the advertising
identifier (Android; iPhone only after the tracking permission), and the app link it received. No receipts, no account
data: the app passes Meta nothing about the shopper. Confirm against Meta's current SDK data disclosure.

## Open decision (Maxim)

- **Android consent.** As built, Android sends the advertising ID without an in-app opt-in (the phone's own ad setting
  applies). Quebec's Law 25 asks that technologies that identify or profile be off until the person turns them on.
  Get a view on this, or have an in-app opt-in added for Android (and Quebec) before switching on.
- On iPhone, a fresh install now sees Apple's tracking prompt at first launch, without the ads explainer screen.

## Checklist

- [ ] Privacy policy EN + FR on priceback.ca (draft below; legal text is published only from the website repo).
- [ ] Play Console → Data safety: **Device or other IDs** and **App interactions**: collected and shared, purpose
      Advertising or marketing (and Analytics). Check the existing AdMob answers cover them.
- [ ] Play Console → Advertising ID: **Yes**, Advertising or marketing.
- [ ] App Store Connect → App Privacy: Device ID, Advertising Data, Product Interaction, Coarse Location:
      used for tracking, linked as declared today; purposes include Developer's Advertising or Marketing.
- [ ] App Review note: "On a fresh install the app asks App Tracking Transparency permission at first launch, to
      measure Meta ad installs and open the screen the ad pointed to. Declining changes nothing."
- [ ] After the first build, check the merged artifacts: `AD_ID` in the Android manifest; `NSPrivacyTracking` true and
      `ep1.facebook.com` in `PrivacyInfo.xcprivacy`; the permission wording in both languages.

## Privacy policy draft (for approval, not published)

**EN.** *Advertising measurement (Meta).* The app includes Meta's software development kit to measure our ads on
Facebook and Instagram and to open the screen an ad pointed to. It sends Meta information about your device, the
installation and opening of the app and, where permitted, your device's advertising identifier. It does not send your
receipts or account details. Meta handles this information under its own privacy policy. You can refuse tracking on
iPhone, or limit or delete your advertising ID in your Android settings.

**FR.** *Mesure publicitaire (Meta).* L'application intègre la trousse de développement de Meta pour mesurer nos
publicités sur Facebook et Instagram et ouvrir l'écran visé par une publicité. Elle transmet à Meta des
renseignements sur votre appareil, l'installation et l'ouverture de l'application et, lorsque c'est permis,
l'identifiant publicitaire de votre appareil. Elle ne transmet ni vos reçus ni les détails de votre compte. Meta
traite ces renseignements selon sa propre politique de confidentialité. Vous pouvez refuser le suivi sur iPhone, ou
limiter ou supprimer votre identifiant publicitaire dans les réglages Android.
