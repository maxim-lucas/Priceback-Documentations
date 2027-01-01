# App Store rejections — the running record

Every App Review rejection PriceBack has taken, what actually caused it, and
what shipped to answer it. One entry per rejection, newest first.

**Why this file exists.** A rejection letter lives in App Store Connect, which
nobody re-reads, and the remedy lands in a commit message nobody greps. The
expensive part of a rejection is not the fix — it is the round trip. So each
entry ends with the durable rule, and §0 below is the checklist that must be
walked *before* every submission, because the second round is usually lost to
something the first round never reached.

---

## 0. Pre-submission checklist — walk this every time

A reviewer stops at the first problem. That means everything *after* the thing
they stopped at is unreviewed, and it is where the next rejection comes from.
Check the whole path, not just the last fix.

**Binary / code**

- [ ] No custom screen appears before an OS permission prompt with anything but
      neutral wording and a single forward route. See rejection #2 below.
- [ ] Every permission is requested from the action that needs it; custom UI
      only ever appears *after* a denial, with a route to Settings.
- [ ] The paywall renders real store prices, and Subscribe is enabled.
- [ ] No subscription copy states or implies a free period ("free", "gratuit",
      "essai", "on us", "N mois offerts") unless a matching introductory offer
      is live in ASC for that product. A discount is stated as a price, derived
      from the live store price. See rejection #1 below.
- [ ] Restore Purchases works and reports honestly when there is nothing to
      restore.
- [ ] Terms of Use (EULA) and Privacy Policy links are on the paywall itself and
      both open.
- [ ] Account deletion is reachable in-app and completes (5.1.1(v)).
- [ ] No feature that is known-broken is reachable in a production build. Gmail
      sync is the standing example — it is off in production on purpose.
- [ ] The app launches from cold three times on a real device.
- [ ] **The purchase screen promises only what works in this build**, the mail services of Email sync included.

**App Store Connect**

- [ ] **The IAP products are attached to THIS version** when they are not yet
      approved. They are attached per-version and do not carry forward. (On
      2026-12-31 all six are Approved, so there was nothing to attach.) Nothing in the binary can compensate:
      with no products, `Paywall.js` shows a price skeleton and *disables*
      Subscribe, which reads as a broken app.
- [ ] The reviewer access code is in App Review Information → Notes, with the
      instructions from `REVIEWER_NOTES.md`. Both providers fail on review
      devices; the code is the only path that works. **It is the FIRST
      instruction, and the code is written bare** — never "use your own Apple
      ID" first (the 4.0.1 reviewer did exactly that and never reached the
      purchases), never in angle brackets (`<code>` reads as a placeholder or
      gets typed with the brackets). See rejection #5.
- [ ] **The notes name the exact taps to every IAP submitted** (product name →
      screen → button), the Free Week included. "We cannot locate the In-App
      Purchases" is a 2.1(b) rejection on its own. See rejection #5.
- [ ] **The notes describe THIS binary.** Every feature they claim (ads, ATT,
      a screen) is in the build being submitted; anything the build does not
      have is not mentioned. **Check every button name on the release tag**: on
      2026-12-31 the notes still named four buttons that had been renamed, a
      free week that no screen sells, and "Coming soon" stores. 4.0.1's notes said "AdMob ads, ATT on the first
      ad-eligible screen": App Review went looking for it.
- [ ] **ATT is either reachable by the reviewer or absent from the binary.**
      Run `APP_ENV=production npx expo config --type introspect --json` with
      the EAS production environment's `ADS_ENABLED` value and read
      `ios.infoPlist.NSUserTrackingUsageDescription`. Present → the prompt must
      appear on a fresh install for the reviewer account (no server switch, no
      plan, no "Not now" in front of it), App Privacy declares tracking, and a
      device recording is attached. Absent → App Privacy declares no tracking
      and no Advertising Data. Anything in between is rejection #5.
- [ ] The notes also carry the **Canadian-storefront instruction** ("In-app
      purchases are sold on the Canadian App Store only … use a Sandbox Apple
      Account whose Country or Region is Canada"). The five IAPs exist on the
      Canadian storefront only — correct, Canada is the only market — so a
      reviewer on any other storefront gets no products. Since 2.9.0 went live
      (2026-09-17) that is what every run of Apple's own test fleet shows
      (Bugs #280); a reviewer who is not told will find an empty paywall.
- [ ] The App Privacy answers match what the binary actually does. They are
      maintained by hand and nothing syncs them to the build — if the ads lane
      is off, the binary declares no tracking, and ASC must agree. After any
      change open **See Details** and read every type: adding a purpose to a
      "linked" type saves it as not linked unless you choose Yes again.
- [ ] **Age rating → Advertising = Yes** when the build can show ads, even while
      the server switch is off.
- [ ] **A promise in the notes is kept.** "A screen recording is attached" means
      a file is attached. Otherwise delete the sentence.
- [ ] **The App Description of EVERY localization (en-CA, fr-CA, any other)
      ends with the Terms of Use (EULA) and Privacy Policy links.** The in-app
      paywall links do not count; App Review checks the product page. See
      rejection #4 below.
- [ ] **Pictures match the current build, every language, every slot**:
      screenshots, Header, Search Results, and the old ones still on a smaller
      iPhone size. Read the small text too. On 2026-12-31 the Apple set said
      "no tracking" and "coming soon", and the Play set showed stores the app
      does not support. No price offer, no web address and no other store's
      logo on the Header and Search Results pictures.
- [ ] **No text or picture with an end date stays after that date** (the
      promotional text can be changed without a review).
- [ ] **"Manually release this version" is selected.** Maxim publishes both
      stores by hand (2026-12-31). On Google Play the same thing is **Managed
      publishing: on**.
- [ ] Support URL and Privacy Policy URL both resolve.

**Google Play Console**

- [ ] **Sign in details carries the reviewer access code** (App content → Sign
      in details), with the Play block from `REVIEWER_NOTES.md`. Never
      "N/A – Google Sign-In only" and never "contact us for an account": Play
      reviewers may not use their own Google account, create one, or contact
      you. See rejection #3 below.
- [ ] **Ads, Advertising ID and Data safety** say what the file being uploaded
      does (`Play_Data_Safety_Answers.md`). Play refuses an upload that carries
      `AD_ID` without the declaration.
- [ ] The listing names only supported stores and real features, in every
      language (`Play_Store_Listing_Copy.md`), and the tags describe the app.
- [ ] Every paid feature is reachable by the reviewer account without buying
      anything — Play reviewers cannot purchase or start a trial. Any new
      subscription gate must be checked against `reviewer:appstore`.

### How long a review takes (read in App Store Connect, 2026-12-31)

| Kind of version | Waiting before the review starts |
|---|---|
| Ordinary update | usually 10 to 16 hours, then under an hour in review (4.2.5: 14 minutes) |
| The two versions with ads (3.6.9 and 4.0.1) | about 36 and 51 hours, and both were refused |

Google Play answered 4.3.0 (with ads, new texts, new pictures) in about half an hour. So everything a reviewer could
question is prepared **before** pressing Submit: one refusal costs Apple's whole waiting time again.

---

## 5. Guideline 2.1 — ATT prompt not found, and 2.1(b) — In-App Purchases not found (4.0.1, 2026-11-30)

- **Version:** 4.0.1 (70) · **Submission:** `74ddcd41-c7f2-484f-9e4d-9f7971f61f77`
- **Reviewed:** 2026-11-30, on an iPad Air 11-inch (M3), iPadOS 27.0
- **Answered by:** 4.0.3 (72, to be built), Priceback #821 (server, live), ASC changes below

### What Apple said

1. *"The app uses the AppTrackingTransparency framework, but we are unable to
   locate the App Tracking Transparency permission request."* Either show it
   (with a device screen recording in the notes) or, if the app does not track,
   update App Privacy to declare no tracking.
2. *"We cannot locate the In-App Purchases, such as Unlimited Monthly ($3.99 USD
   per month)."* Reply with the steps to find them, including any storefront
   restriction.

### What was actually wrong

**1. ATT: the binary could ask, but nobody could ever see it ask.** 4.0.0 and
4.0.1 were built with `ADS_ENABLED=true` in the EAS production environment, so
AdMob, `NSUserTrackingUsageDescription` and a tracking privacy manifest shipped,
and App Privacy was republished on 2026-11-25 to declare four tracking types.
But `adsService` requests ATT only when an ad is about to load: the server
`ADS_ENABLED` switch must be on (it is off, AdMob is not approved), the account
must be Pay-as-you-go (the reviewer account is shown Unlimited), and a custom
"Not now" primer stands in front of the system prompt. On a review device the
prompt is unreachable. The primer is also the 2.8.18 pattern (rejection #2), so
the day it became reachable it would have been the next rejection.

**2. IAP: the reviewer never reached a purchase screen.** Three causes, each
sufficient:

- The notes opened with *"NO DEMO ACCOUNT NEEDED. Tap Continue with Apple…"*.
  The access code came second, written as `<<ACCESS CODE>>`
  (brackets included). Production shows `reviewer:appstore` last seen on
  2026-10-30 with 3.4.0: the 4.0.1 reviewer used their own Apple ID.
- The reviewer was on the **US** storefront (they quote $3.99 USD). Every
  PriceBack IAP is on sale in Canada only (1 of 175 regions), so the store
  returned no products and the app said "Purchases are only available in
  Canada". The Canadian-storefront paragraph (§0) was **missing** from the
  4.0.1 notes.
- Had they used the code, `reviewer:appstore` is shown complimentary Unlimited
  (rejection #3, for Play): no paywall, and the Free Week, submitted with 4.0.1,
  is offered only on screen H to an account that never had a trial.

### What shipped

- **No ads in 4.0.3** (Maxim, 2026-11-30: ship without ads, deliver it in the
  next version). `ADS_ENABLED=false` in the EAS production environment, set the
  same day. Verified with `expo config --type introspect`: no ATT string,
  `NSPrivacyTracking: false`, no tracking domains, no Advertising Data type, no
  AdMob plugin (`withIosAdsPrivacyLane`). The ads comeback checklist gained
  step 0b (`Roadmap/Ads_Revenue_Concept.md` §4).
- **App Privacy**: on 2026-11-30 Coarse Location, Device ID and Product
  Interaction lost "Third-Party Advertising" and "used for tracking". ASC
  refused to drop the last tracking type while the live binaries carry the ATT
  string (*"Your app contains NSUserTrackingUsageDescription … upload a new
  build"*), so **Advertising Data stays declared until 4.0.3 is uploaded**, then
  it is removed (`Publishing-Compliance/Release_4.0.3_No_Ads.md`).
- **Priceback #821** (live): `reviewer:appstore` is shown as a free shopper to
  iOS requests only (`reviewerShownAsFree`), with the trial always open
  (`reviewerTrialView`), so App Review sees screen H's free week, the paywall
  and the packs. Android stays complimentary Unlimited for Play. Charges never
  follow it: scans stay free for the account.
- **Notes rewritten** (`REVIEWER_NOTES.md`, "App Store Connect Notes —
  paste-ready"): the access code first and bare, the Canadian sandbox, the taps
  to every IAP, "no ads, no tracking".
- **Open, Maxim's call:** add the United States to every IAP's availability so
  a reviewer on the US storefront sees products. The app itself stays Canada
  only, so no US customer can buy. Not done: it changes where products are on
  sale.

### Durable rules

> The binary's tracking capability, the App Privacy answers and the reviewer
> notes say the same thing. Either ATT is reachable by the reviewer on a fresh
> install (no server switch, no plan, no "Not now"), or it is not in the
> binary. Never `ADS_ENABLED=true` in the EAS production environment for a
> build whose ATT prompt depends on the server.

> The reviewer notes give the access code bare, before any other way to sign
> in, and name the taps to every IAP in the submission. (Since 4.3.0 the
> tracking question comes first in the notes, because it appears before
> sign-in.) The iOS reviewer account is a free
> shopper; the Android one is Unlimited.

---

## 4. Guideline 3.1.2 — no Terms of Use link in the product-page metadata (3.6.9, 2026-11-28)

### What Apple said

Automated message, review could not proceed: the submission offers
auto-renewable subscriptions (Unlimited Monthly, Unlimited Annual, Unlimited
Monthly (Free Week)) *"but does not include a functional link to the Terms of
Use (EULA) in the app metadata that appears on the app's App Store product
page."* Standard EULA → link in the App Description of every localization;
custom EULA → add it in App Store Connect.

### What was actually wrong

Metadata only, nothing in the binary. The paywall already carries the Terms and
Privacy links (§0), but the check is run against the **product page**, and the
App Description had no Terms link. **Root cause (Maxim, 2026-11-28):** an earlier
Claude session, working on another account, rewrote the App Description, and the
rewrite dropped the legal links that had been there. The paywall did not change.

### What shipped

No code change. Maxim resubmitted on 2026-11-28 with the build switched to
**4.0.1**, after this block was appended to the App Description of **every**
localization (full copy: `App_Store_Listing_Copy.md`):

- EN: `Terms of Use (EULA): https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`,
  `Terms of Service: https://priceback.ca/terms-of-service`,
  `Privacy Policy: https://priceback.ca/privacy-policy`
- FR: the same Apple EULA link, `https://priceback.ca/terms-fr`, `https://priceback.ca/privacy-fr`

All four priceback.ca pages were checked as returning 200 on 2026-11-28.

### Durable rule

> Every localization's App Description ends with the Terms of Use (EULA) and
> Privacy Policy links, as plain URLs. A new localization or a description
> rewrite keeps that block. The in-app links are a separate requirement and do
> not cover this one.

---

## 3. Google Play — "Login credentials are missing" (3.0.2, 2026-09-30)

### What Google said

Policy status → "Play Console Requirements: Violation of Play Console
Requirements". *Login credentials are missing — you have not provided any login
information for the review team.* Evidence: four screenshots ending on our
"Create your account" screen after the Google account picker.

### What was actually wrong

Nothing new in the sign-in code — which is why it looked inexplicable. The Sign
in details declaration had said "N/A – Google Sign-In only" since launch, and
Play's own form says reviewers *"are unable to create accounts, use their own
existing accounts"*. Earlier reviews got through because the reviewers signed in
with their own Google accounts anyway (production holds them:
`<firstname><lastname>.<5 digits>@gmail.com`, four created on 09-27/09-29).

What changed was #374, merged 2026-09-29 04:30 UTC: Price Check and Email Sync
moved behind the Unlimited subscription. Play's fleet signed in at 05:08–05:13
UTC, found premium features locked behind a purchase they may not make, and
filed it as missing credentials.

Two things we suspected and ruled out, with evidence:

- **The data cleanup deleting reviewer accounts** did not cause this. The Play
  fleet uses a fresh account per review, so deleting old ones loses nothing.
  It DID endanger our own reviewer account — `reviewer:appstore` is on
  `@priceback.ca`, matched the company-accounts classifier, and was absent from
  production on 2026-09-30. Now protected in code.
- **The reviewer access code** existed (PR #299) but was iOS-only by design.

### What shipped (3.0.3)

- The access-code link and session on Android, scoped to the reviewer account
  only (`_sessionsActive` in `authService.js`) — every Google user's request
  path is byte-identical.
- `reviewer:appstore` reports a complimentary, non-expiring Unlimited tier
  (read-side only) and is exempt from the single-device claim, so parallel
  reviewers never auto-flag it.
- The account is protected from `dataCleanup` and `staleSignups`.
- Sign in details rewritten from `REVIEWER_NOTES.md`.

### Durable rule

A store's reviewer must be able to reach **every** feature with credentials
**we** supply, on **that** platform, without buying anything. "They can use
their own account" is not a plan on Play, and a new paywall gate is a
review-access change, not just a pricing change.

---

## 1. Guideline 3.1.2(c) — a discount advertised in the language of a free trial

- **Version:** 2.8.20 (40) · **Reviewed:** 2026-09-14
- **Answered by:** 2.9.0 (41), PR #336 · Bugs entry #249
- **Predicted by the entry below.** §2 closes with *"everything past this screen —
  the paywall above all — went unreviewed and will be exercised next round."* It
  was, and this is what they found there.

### What Apple said

> One or more auto-renewable subscriptions are marketed in the purchase flow in a
> way that may mislead or confuse users about the subscription terms or pricing.
> Specifically: the app includes references to a free trial for the subscription,
> but the submitted subscriptions do not include a free trial period.

Their suggested remedy was to create the offer in App Store Connect and wire up
`Transaction.Offer.PaymentMode`. We did the opposite, deliberately — see
*What shipped*.

### What was actually wrong

The letter never names the control, and the first reading in-house was that Apple
had confused the **75 welcome credits** with a subscription trial. It had not.

The screenshot is the **Plan & credits** screen (`ManageSubscriptionScreen`), and
the object of the complaint is a single caption: the **Annual** half of the
billing toggle rendered **"2 FREE MONTHS"** — `paywall.twoFreeMonths`, drawn at
`Paywall.js:358` and `ManageSubscriptionScreen.js:314`.

To App Review, "free months" printed on an auto-renewable subscription **is** a
free-trial claim. `priceback_unlimited_annual` carries no introductory offer, so
there was nothing behind it.

Cleared at the same time, and worth recording because it was the first suspicion:
there is **no** user-visible "free trial" string anywhere in the app.
`FREE_TRIAL_CREDITS` and the `manage.trial*` / `profile.subscriptionSubTrial` keys
are internal names that all render *"Pay-as-you-go (Basic)"*.

**The copy was never wrong about the money — it was wrong about the kind of thing
on offer.** `shared/pricing.config.js` said so in its own comment: *"10 x the
monthly price — 12 months for the price of 10."* That is a discount. Apple has no
objection to accurate comparative pricing; it objects to a free period that does
not exist.

### The second defect, found while checking the arithmetic

`shared/pricing.config.js` hardcodes the annual price at **$49.99**. The
reviewer's screenshot shows **$39.99/year**. The bundled catalog and the screen
the reviewer saw disagreed — so the fixed "2 months" was not merely mis-*framed*,
it was **unverifiable**: at $4.99/$49.99 a year costs ~10 months of monthly
spending, at $4.99/$39.99 it costs ~8.

This is the same bug class `storePrices.js` already carries a scar from — a
hardcoded `monthlyEquiv: "$4.17"` that once rendered a USD figure beneath a CAD
price. **A price claim written into the bundle cannot track what a storefront
charges.** That is why the remedy derives rather than rewrites.

#### Resolved: the two numbers were never in conflict

Maxim confirmed the real prices on 2026-09-14: **$4.99 CAD/month and $49.99
CAD/year.** The reviewer's `$39.99` is the **USD storefront translation** of the
CAD 49.99 tier, not a different price — the same confusion recorded in
`ios-prices-wrong-in-app-store-connect`, where App Store Connect was correct all
along and the tester's region supplied the other number.

Checked in all four places the number is written down; every one already carried
`4.99` / `49.99`:

| Where | Monthly | Annual |
|---|---|---|
| `shared/pricing.config.js` (mobile) | 4.99 | 49.99 |
| `backend/shared/pricing.config.js` (byte-identical) | 4.99 | 49.99 |
| `priceback.subscription_plans`, **dev** `gnedluuylimjwdmtvswl` | 4.99 | 49.99 |
| `priceback.subscription_plans`, **prod** `xjfrlzwonyaorwktnkpj` | 4.99 | 49.99 |

**The seed does not lie, and the DB check was not optional.** `seedTierConfig`
reconciles prices with `coalesce(<existing>, excluded)` — a price already present
in a row is **never** overwritten by a reseed. Had prod held a stale number, the
catalog fix would not have reached it and no amount of re-running the seed would
have. It held the right one; this is recorded so the next person knows the check
is required rather than reassuring.

**And the derivation survives the region split by construction.** `annualSavings`
divides one storefront's annual by *that same storefront's* monthly and refuses
to compare across currency codes, so the US pair (39.99 / 3.99) and the Canadian
pair (49.99 / 4.99) both land on the same claim — 12 months for the price of 10,
`SAVE 16%`. A written-down "2 months" would have been wrong on at least one of
them. That is the whole argument for deriving, demonstrated on the very storefront
mismatch that exposed it.

### What shipped

- **`storePrices.annualSavings(monthlyInfo, annualInfo)`** — derives the saving
  from the two **live** StoreKit prices. Returns null (meaning *render nothing*)
  unless both prices are present, the currency codes match, and a real saving
  exists. The percentage is **floored**, never rounded up. "12 months for the
  price of N" prints only when N lands within 0.15 of a whole month; otherwise the
  percentage stands alone.
- The caption now reads `SAVE {percent}%`. The selected tier's card carries
  *"12 months for the price of {months} — {monthlyEquiv} a month instead of
  {monthlyPrice}."* Both languages, in the same edit.
- Every free-period word left subscription copy: `paywall.subscribeAnnualSub`,
  `manage.switchToUnlimitedAnnual`, `catalog.tier.unlimited.description`, and the
  `description` fallback in **both** `pricing.config.js` copies.
- **Deliberately kept:** `manage.planPaygPrice: "Free"`. Pay-as-you-go is not a
  subscription and genuinely costs $0 — a free *tier* is not a free *trial*. If a
  reviewer ever asks, that is the answer.

### Why it shipped unpinned

Every render test in the repo gives the Unlimited tier `annual: null`, so
`_anyAnnualPlan` was false, the billing toggle never mounted, and **no suite had
ever rendered this control.** A caption can only survive that long if nothing is
looking at it. `__tests__/paywallAnnualBadge.test.js` now gives the tier a real
annual SKU and renders both surfaces, asserting the derived number reaches the
label and that the rejected wording cannot.

### Durable rule

> No subscription copy may state or imply a free period — "free", "gratuit",
> "essai", "on us", "N mois offerts" — unless a matching introductory offer is
> live in App Store Connect for that product. A discount is stated as a **price**,
> and that price is **derived from the live store price**, never written down.

Guarded by `__tests__/noFreeTrialClaims.test.js`, which scans every
`paywall.*` / `manage.*` / `catalog.tier.*` key in **every** language block the
bundle defines, plus the customer-facing strings of both `pricing.config.js`
copies. It carries one justified allowlist entry (`manage.planPaygPrice`) and
mutation assertions proving the pattern actually catches the strings that were
rejected — including the French synonyms a reword would reach for first.

---

## 2. Guideline 5.1.1(iv) — a permission explainer that talked the user into it, and let them out of it

- **Version:** 2.8.18 (38) · **Submission:** `7fee471a-4ab2-4727-a1da-c164231963a3`
- **Reviewed:** 2026-09-09, on an iPad Air 11-inch (M3) — the app is iPhone-only
  (`supportsTablet: false`), so it ran in compatibility mode and rendered fine.
- **Answered by:** 2.8.19 (39), PR #326 · Bugs entry #239

### What Apple said

> The app encourages or directs users to allow the app to access the camera.
>
> - A custom message appears before the permission request, and to proceed users
>   press a "Allow access" button. Use words like "Continue" or "Next" on the
>   button instead.
> - A custom message appears before the permission request, and the user can
>   close the message and delay the permission request with the "Maybe later"
>   button. The user should always proceed to the permission request after the
>   message.

### What was actually wrong

`src/screens/PermissionsPrimingScreen.js` — the first-run priming screen, shown
once after onboarding — had two buttons: **"Allow access"** and **"Maybe later"**.

A pre-permission explainer is *allowed*. Apple's objection is narrower and worth
stating precisely, because getting it wrong in the other direction (deleting the
screen) costs a feature for no compliance gain:

1. The button may not use language that **pushes the user toward granting**.
   "Allow", "Enable", "Grant", "Autoriser" — all out. "Continue" / "Next" — fine.
2. The screen may not offer a route that **skips the OS prompt**. Once the user
   has read the explainer, the prompt must follow.

### What shipped

The screen keeps its explanatory job and loses everything else. It now has
**exactly one control**, it says **Continue**, and every route off it goes
through both OS prompts:

- "Maybe later" and its handler are gone. `perm.allow` and `perm.later` were
  **deleted** from EN and FR rather than re-worded — a key named `later` is a
  label waiting to be re-rendered by whoever edits the screen next.
- `App.js` gives the route `gestureEnabled: false`, and the screen swallows
  Android `hardwareBackPress`. A swipe and a bezel press are skip buttons
  wearing different hats.
- The pre-existing `finally` block that always navigates to Main is what makes
  removing the escape hatch safe: a thrown permission request can never strand a
  user on a screen that now has no exit of its own.

### The audit that came with it

Swept every permission surface in the app. **This screen was the only violation.**
Everything else already did the compliant thing — fire the OS prompt first, show
custom UI only *after* a denial, with a route to Settings, which is precisely
what Apple's own "Next Steps" paragraph recommends:

| Surface | Status |
|---|---|
| Receipt camera, tag camera, VisionKit preflight | compliant |
| All three photo-library pickers | compliant |
| Camera-roll suggestions (the Profile toggle *is* the user action) | compliant |
| Location (warehouse picker) | compliant |
| Android permission rationale | `PermissionsAndroid` only — never runs on iOS |
| ATT | not present in a production binary at all |

### One good signal in the rejection

The screenshot is of a screen that only renders **after** onboarding sign-in. So
the 2.8.16 launch crash (Bugs #228) is genuinely gone from this binary, and the
2.1 "App Review cannot sign in" blocker did not recur — the reviewer got in.

Apple listed no other issue, which means they **stopped here**. Everything past
this screen — the paywall above all — went unreviewed and will be exercised next
round. That is what §0 exists for.

### Durable rule

> A pre-permission explainer may **persuade**, but it may never use "Allow"
> wording on its button, and it may never offer a way out that skips the OS
> prompt — including a back gesture or a hardware back press.

Guarded by `__tests__/permissionsPriming.test.js`, which asserts exactly one
outermost pressable, the camera → notifications → navigate order, and a
forbidden-wording check run against **every language `getSupportedLanguages()`
reports**, so a third locale comes under it the day it is added.
