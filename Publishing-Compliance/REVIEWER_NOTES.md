# Reviewer notes: PriceBack, current for 4.3.0 (the ads version)

What the store reviewers read, and the answers ready for their questions. Rewritten on 2026-12-31: every button name
and every step was checked against the 4.3.0 code.

| Store | Where to paste | Limit | Which block |
|---|---|---|---|
| App Store Connect | the version page → App Review Information → Notes | 4,000 characters | "App Store Connect notes" |
| App Store Connect | same place → Attachment | one file | the iPhone screen recording of the tracking prompt |
| Google Play Console | Policy and programs → App content → Sign in details | 500 characters | "Google Play sign-in details" |

> 🔐 **Never write the access code in this file.** The code is the `REVIEWER_ACCESS_CODE` variable
> on the production Railway service, and both store forms hold it. Replace `<ACCESS CODE>` when pasting, without any
> bracket.

**At every release:** open the app's texts on the release tag and check each button named below. A wrong button name
sends the reviewer to a screen that does not exist.

---

## App Store Connect notes (4.3.0)

Entered on 2026-12-31 (3,881 characters with the real code).

```text
PriceBack helps Canadians reclaim money from retailer price-adjustment policies. Scan a receipt, we track current prices for the items on it, alert you when one drops, and show you how to claim it. We take no part in any retailer transaction: the user files the claim with the retailer directly.

1. TRACKING PROMPT (App Tracking Transparency): AT FIRST LAUNCH, BEFORE SIGN-IN
On a fresh install, about one second after the first screen ("Welcome"), "About ads in PriceBack" opens with a single button, "Continue". Tap it and the system tracking prompt appears. It is asked once per install, for every account. No ad request is made and the advertising identifier is not read before the answer. Every feature works the same whatever the answer.
If you do not see it: delete the app, check that Settings > Privacy & Security > Tracking > Allow Apps to Request to Track is on, then install again. A screen recording on an iPhone is attached.

2. SIGN IN WITH THE ACCESS CODE
On the sign-in screen tap "Have an access code?" (the small link below the sign-in buttons), enter the code <ACCESS CODE> and tap Sign in. No Apple ID, Google account, email or password is needed. (Sign in with Apple and Google stay on the screen for real users; on review devices they cannot complete, so please use the code.)

3. SETUP (Canada only)
Postal code M5V 3L9 (the province fills in by itself). Tick the two agreement checkboxes and tap "Create account". Then "Continue" on the permissions screen; if "Scan one recent receipt" opens, tap "Skip for now".

4. IN-APP PURCHASES: WHERE THEY ARE
Purchases are sold on the Canadian App Store only. Please test with a Sandbox Apple Account whose Country or Region is Canada (Settings > Developer > Sandbox Apple Account). On any other storefront the store returns no products and the purchase screens say "Purchases are only available in Canada" instead of prices.
All purchases are on one screen: tab "Me" > "Subscribe or buy credits".
- Unlimited Annual and Unlimited Monthly: the first option. The "Pay yearly" switch changes between the two.
- Credit packs (Starter, Pro, Max, consumable): below it, listed by number of credits.
- "Restore purchases", "Terms" and "Privacy": at the bottom.
Unlimited Monthly (Free Week) is not offered in this version, so the app does not show it.
Prices are read from the store. Everything runs through StoreKit via RevenueCat; there is no other purchase path.

5. ADS (new in this version)
Free-plan users can see small Google AdMob banners, labelled "Advertisement" and rated PG, inside the scrolling lists (Home, Purchases, Prices, scan tools, credit history, help). Unlimited subscribers never see ads. We turn the banners on from our server once this version is released, and the review account is not served ads, so no banner shows during review. Our App Privacy answers declare the data used for tracking.

6. CORE FLOW
- Tap the centre "Scan" button, then "Scan a receipt": photograph a receipt or pick one from the photo library, review the items, tap "Start Tracking". Scans are free on the review account.
- Home shows what is ready to claim. Tab "Purchases" lists the receipts and every tracked item. Tab "Prices" shows savings and warehouse prices; the cart icon adds a product to the shopping list.
- Tab "Me" > "Delete account" erases the account and its data.
- Supported stores: Costco and Best Buy.

7. PERMISSIONS
Camera (scanning), photo library (importing a receipt photo), notifications (price-drop alerts), approximate location (nearest Costco warehouse only). No microphone, precise location, contacts or health data.

PriceBack is independent and not affiliated with, endorsed by, or sponsored by Costco Wholesale, Best Buy or any other retailer. The first scan can take 5-10 seconds. Alerts arrive after a daily price check, not instantly.
Contact: support@priceback.ca
```

### Why each part is there

| Part | Why |
|---|---|
| 1. Tracking prompt, first | The ads build of 2026-11-30 was refused because the reviewer **could not find Apple's tracking prompt**. It opens at the first launch only, so it has to be the first thing they read |
| "A screen recording on an iPhone is attached" | Apple asks to see the prompt on a real device (`Roadmap/Ads_Revenue_Concept.md` §4, step 0b). **If no file is attached, delete this sentence before submitting** |
| 2. Access code | On Apple's review devices neither Sign in with Apple nor Google can complete (see below) |
| 4. In-app purchases | The same refusal also said the purchases **could not be found**. Say the tab, the button and the order on the screen, and that the sandbox account must be Canadian |
| "Unlimited Monthly (Free Week) is not offered" | The product is approved in App Store Connect, but the only screen that sells it is off (`src/constants/trialChoice.js`). Without this sentence the reviewer looks for it |
| 5. Ads | The banners are switched on from the server only after the release, and the review account never gets ads. Without this, "declares ads, shows none" looks like a false answer |
| No words "Coming soon", "PDF", "Download my data", "free week" as features | Not in this version |

The iPhone review account is a **free shopper** (Priceback #821), so the purchase screens are open to it, and its scans
cost nothing. On Android the same account has Unlimited.

---

## Google Play sign-in details (4.3.0)

Play Console → App content → Sign in details (name `Reviewer access code`). Entered on 2026-12-31 (463 of 500
characters with the real code); the release was approved the same day.

```text
No Google account or password is needed: use the access code below.
1. Welcome screen: tap Continue, then Skip.
2. Sign-in screen: tap "Have an access code?" under the Google button, enter the code, tap Sign in.
3. Postal code M5V 3L9, tick the two boxes, tap "Create account".
This demo account has PriceBack Unlimited active: every feature is open, nothing to buy. Ads are for free accounts only, so it shows none.
Access code: <ACCESS CODE>
```

**Never "use your Google account".** 3.0.2 was refused on 2026-09-30 for "Login credentials are missing": the form said
"Google Sign-In only". Play's form is explicit: reviewers cannot create accounts, use their own, or contact us for one.

---

## The access code

**On the sign-in screen, "Have an access code?" (the small link below the sign-in buttons), the code, Sign in.** It
opens a normal account with everything ready. No Apple ID, no Google account, no browser, no email.

Why it comes first: our crash reports show that on every build since 2026-08-10, sign-in from Apple's network failed.

- **Sign in with Apple** returns `ASAuthorizationError 1000` in under 100 ms, with no sheet: no Apple ID on the device.
- **Google Sign-In**, seconds later, returns "Unable to open Safari."

Both work for real users and stay on the screen.

### For us, not for the reviewer

- `REVIEWER_ACCESS_CODE` is set on **both** Railway services. When it is missing, the route answers the same 401 as a
  wrong code, on purpose.
- **Before every submission:** `GET /health` → `checks.reviewerAccess.status` must be `"available"` (the code, the
  sessions and the database are all there). It never shows the code.
- Changing the variable cancels the old code at once. Then change it in **both** store forms the same day, never while
  a review is running.
- It opens one made-up account (`reviewer:appstore`) with no real data and no administrator access.
- Both platforms since 3.0.3. Only declare the code for a build that shows the link.
- What the account sees (`backend/lib/reviewerAccount.js`): **iPhone** = a free shopper, never charged for a scan,
  never served ads; **Android** = Unlimited, given by us. It is left out of every clean-up of old accounts.

### The setup step

The app is for Canada, so it asks for a postal code: `M5V 3L9` (the province fills in by itself). Then the two
agreement boxes (Terms, Privacy), then **Create account**. The referral code stays empty.

---

## What the app does

1. The shopper scans a receipt (or imports a photo, a PDF, or a Costco app screenshot).
2. We read the store, the date, the items and the prices.
3. We check the current price of each item every day until the store's price-adjustment window closes.
4. When a price drops, the shopper gets an alert with the amount and the last day, and the app shows how to claim it.

We take no part in any transaction with the store: the shopper claims the money from the store.

**Supported stores: Costco and Best Buy.** No other store is announced in this version.

### The main screens in three minutes

1. **Scan** (centre tab) → **Scan a receipt** → take a photo or pick one → check the items → **Start Tracking**. Any
   receipt photo goes through the whole path; an item that was not read can be corrected or added by hand.
2. **Home**: what is ready to claim.
3. **Purchases**: the receipts and every tracked item; a receipt opens its detail and the claim steps.
4. **Prices**: "On sale" (this week's savings) and "All prices" (the warehouse's prices). The cart icon adds a product
   to the shopping list.
5. **Me**: the plan, **Subscribe or buy credits**, the settings, **Delete account**.

---

## Permissions: what, when, why

After sign-in, one screen explains the two permissions used at once, with one button, **Continue**. There is no skip
and no back: Continue always leads to the system prompts (camera, then notifications). Refusing is fine.

| Permission | Asked when | Why |
|---|---|---|
| Tracking (iPhone only, since 4.3.0) | first launch, after one explaining screen with a single **Continue** | ads on the free plan |
| Camera | after sign-in | scanning receipts |
| Notifications | after sign-in | price-drop alerts |
| Photo library (iPhone) | the shopper picks a photo | importing a receipt. On Android the system photo picker needs no permission |
| Approximate location | the shopper opens the Costco warehouse picker | the nearest warehouse. Never the precise location |

After a refusal the app does not ask again; the screen concerned explains it and offers **Open Settings**.

*(2.8.18 was refused under 5.1.1(iv): the button said "Allow access" and a "Maybe later" skipped the prompt.
`App_Store_Rejections.md`.)*

Never requested: microphone, contacts, calendar, precise location, health data. On Android, `RECORD_AUDIO`,
`ACCESS_FINE_LOCATION` and the three `READ_MEDIA_*` permissions that libraries bring in are removed from the build
(`plugins/withAndroidPermissionCleanup.js`, `android.blockedPermissions`); version code 20 was flagged for the media ones.

---

## Ads and tracking (new in 4.3.0)

- **Who sees ads:** free-plan shoppers only. Never an Unlimited subscriber, never the review account.
- **Which ads:** Google AdMob banners, labelled "Advertisement", rated PG, inside the scrolling lists. No full-screen
  ad, no rewarded video.
- **iPhone:** Apple's prompt is asked once per install, before sign-in, for every account. No ad request is made and the
  advertising identifier is not read before the answer. Nothing in the app depends on the answer.
- **Android:** the build declares the advertising ID, and Data safety declares what is shared with Google
  (`Play_Data_Safety_Answers.md`).
- **Turning on:** the server switch `ADS_ENABLED`, only once the version is live on both stores.
- Declared in App Privacy as used for tracking: Device ID, Coarse Location, Product Interaction, Advertising Data.

---

## Answers ready for a question

### Independence from the stores

PriceBack has no link with any retailer. Store names only say whose price-adjustment policy applies, and the app opens
each store's own public policy page. No retailer logo or trade dress; the app's name, subtitle and icon name no store.
The names Costco and Best Buy are in the App Store keywords and in the descriptions, always with this statement.

### Internal screens (nothing hidden)

The binary holds screens for our own team (price tags to check, price lists, credit checks). They show only when the
**server** says the account is on a closed list, and every server route checks it again. The review account is not on it.

### Data rights

- Privacy policy: https://priceback.ca/privacy-policy (English), https://priceback.ca/privacy-fr (French)
- Terms: https://priceback.ca/terms-of-service · Support: https://priceback.ca/support
- **Delete account** in the app (tab Me), and https://priceback.ca/delete-account
- A copy of the data: on request to privacy@priceback.ca

### Services we use

| Service | For | Country |
|---|---|---|
| Google Cloud Vision | reading receipts | US |
| Google AI Studio (Gemini) | a second reading when the first does not add up | US |
| Google AdMob | ads on the free plan (since 4.3.0) | US |
| Sentry | crash reports, personal data removed first | US |
| RevenueCat | subscriptions | US |
| Railway | our server | US |
| Best Buy Canada, Costco | public prices, read only | CA |

The full list and the transfers outside Canada are in the privacy policy.

### What we don't do

- We do not sell personal data.
- We do not take payments ourselves: Apple, Google and RevenueCat do.
- We do not read contacts, calendar, microphone, precise location or health data.

---

## Subscriptions and credits

**Sold on the Canadian App Store only.** To test, use a Sandbox Apple Account whose Country or Region is **Canada**
(Settings → Developer → Sandbox Apple Account). Anywhere else the store returns no product and the purchase screens say
"Purchases are only available in Canada". Every "no products" report since 2.9.0 came from Apple's own test devices.

- **Starting credits:** given once. 1 credit = 1 scan; a price drop costs 15 credits per dollar.
- **Credit packs** (no expiry): Starter 250, Pro 500, Max 1,100.
- **Unlimited** (monthly or yearly, renews by itself): unlimited scans, no charge per price drop, Price Checker, price
  tag scanner, more frequent price checks, no ads. The yearly plan is a discount: no free period is offered (3.1.2(c)).
  Family Sharing is off on both.

Prices are read from the store. The list lives in `shared/pricing.config.js`.

### Price-Drop Guarantee (Unlimited Annual): not a free trial

**For the reviewer:** Unlimited Annual includes the *Price-Drop Guarantee*: if
PriceBack finds no price drop on the subscriber's receipts during a paid annual
year (and they scanned at least 15 receipts, kept the plan and received no
refund), **PriceBack's own server** adds one year of Unlimited to their account.

- It is **not** an introductory offer, a free trial, a promotional offer or an
  offer code. The annual subscription is purchased at its full price; no App
  Store product carries a free period. The reward is a loyalty benefit granted
  by our backend after a full paid year — nothing is sold outside In-App
  Purchase and nothing unlocks paid content bought elsewhere (Guideline 3.1.1).
- In-app copy never says "free" on the purchase surfaces. It reads *"we add
  another year of Unlimited to your account"* (Guideline 3.1.2(c) — see
  App_Store_Rejections.md, 2.8.20).
- Because the year is ours and not the store's, the app tells the subscriber,
  before their renewal date, to turn auto-renew off; the App Store subscription
  is never modified by us. Full terms: https://priceback.ca/guarantee.
- A reviewer's sandbox purchase never enrols in the guarantee (sandbox
  transactions are excluded server-side).

---

## Known testing notes

- The first scan after an install can take 5 to 10 seconds.
- A rare item can show "no current price". That is expected.
- Prices are checked once a day, so a new receipt shows its first comparison after the next check.

## Contact

support@priceback.ca · privacy@priceback.ca · security@priceback.ca. We answer within one business day.

---

## Short version (any small field)

> PriceBack helps Canadians get money back from the stores' price-adjustment policies. Scan a receipt, we follow the
> prices, tell you when one drops, and show you how to claim it.
>
> **Sign in:** tap **"Have an access code?"** below the sign-in buttons, enter the code from this form, tap Sign in. No
> Apple ID or Google account needed. Setup: postal code **M5V 3L9**, tick the two boxes, tap **Create account**.
>
> **iPhone:** Apple's tracking prompt opens at the first launch, after one screen with a **Continue** button.
>
> **Purchases** (tab Me → Subscribe or buy credits) are sold on the Canadian App Store only: use a Sandbox Apple Account
> set to Canada.
>
> Permissions: camera, photos, notifications, approximate location. Ads on the free plan only.
> Not affiliated with Costco Wholesale, Best Buy or any other retailer. support@priceback.ca

---

## For the next build

1. **"Download my data":** put the row back on the Me tab, as the privacy policy describes it.
2. **Email sync:** the purchase screen names only the mail services that are open in the build
   (`Google_OAuth_Verification_CASA.md`).

## History

- **2026-12-31, 4.3.0:** rewritten for the ads build; old button names, "Coming soon" stores, PDF export and "no ads / no
  tracking" removed.
- 2026-11-30, 4.0.3: the build without ads; the in-app purchases explained after the 4.0.1 refusal.
- `PriceBack_App_Review_Guide.pdf` is the reviewer's part of this file (`python tools/make_reviewer_guide.py`). It is
  **not** attached any more: the attachment is the recording. Run the command after every change here.
