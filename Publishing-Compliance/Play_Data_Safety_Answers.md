# Google Play: Data safety and the other App content answers

**Current for 4.3.0 (the ads version).** Section B was copied from the live form's Preview page on 2026-12-31, after
Google approved it. Package `com.priceback`.

**How to keep it true:** the form and this file have drifted apart before. After any change, open Play Console → App
content → Data safety → Preview → "Expand all", and compare every line with section B. Play Console stages edits:
reload the page before you say it is done.

Companions: `REVIEWER_NOTES.md` (sign-in details), `AdMob_Setup_And_Store_Declarations.md` (ads), `PUBLISH_CHECKLIST.md`
§10 (permissions, deletion page).

---

## A. Top-level answers

| Question | Answer |
|---|---|
| Does the app collect or share user data? | **Yes** |
| Is the data encrypted in transit? | **Yes** |
| Can users ask for deletion? | **Yes**: `https://priceback.ca/delete-account`, for the whole account and for part of the data |
| Does the app use an advertising ID? | **Yes: Advertising or marketing** |
| Does the app contain ads? | **Yes** |

**Collected** = it leaves the phone. **Shared** = it goes to another company that uses it for its **own** purposes.
Google Cloud Vision, Gemini, RevenueCat, Sentry, Supabase, Cloudflare and Railway work for us, so they are *not*
"shared". **Google AdMob is**: since the ads build, four types are shared.

---

## B. The form, line by line (read on 2026-12-31)

### Shared

| Data type | For |
|---|---|
| Approximate location | Analytics · Fraud prevention, security and compliance · Advertising or marketing |
| Diagnostics | the same three |
| App interactions | the same three |
| Device or other IDs | the same three |

Why these four: Google's own page on the Google Mobile Ads SDK says the SDK **collects and shares** the IP address
(from which a general location is estimated), product interactions, diagnostics, and device and account identifiers,
for advertising, analytics and fraud prevention.

### Collected

| Data type | For | Optional? | Why |
|---|---|---|---|
| Name | App functionality · Fraud prevention · Personalization · Account management | no | from the Google or Apple sign-in |
| Email address | App functionality · Account management | no | the sign-in identity |
| User IDs | App functionality · Account management | no | the sign-in identifier (added 2026-12-31: it was in this file, not in the form) |
| Purchase history | App functionality · Analytics · Personalization | yes | receipts, subscription and credits |
| Approximate location | App functionality · Analytics · Fraud prevention · Advertising · Personalization | no | postal code, nearest warehouse, and the ads SDK |
| Photos | App functionality · Analytics | yes | receipt photos, kept 90 days; price tag photos, 30 days |
| Files and docs | App functionality · Analytics | yes | a receipt as a PDF |
| Crash logs | App functionality · Analytics | no | Sentry, personal data removed first |
| Diagnostics | App functionality · Analytics · Fraud prevention · Advertising | no | Sentry, and the ads SDK |
| App interactions | Analytics · Fraud prevention · Advertising | no | the screens used, and the ads SDK |
| Device or other IDs | App functionality · Analytics · Fraud prevention · Advertising · Account management | no | push token, device fingerprint (hashed), advertising ID |

### Not declared, on purpose

| Data type | Why |
|---|---|
| Precise location | the app never asks for it: `ACCESS_FINE_LOCATION` is removed from the build. It was declared by mistake and was taken out on 2026-12-31 |
| Payment info | Google Play and RevenueCat handle cards; we never receive them |
| In-app search history | **Maxim's decision, 2026-12-22** |
| Other user-generated content (the shopping list) | **waits for Maxim's yes.** If yes: collected, not shared, optional, App functionality. And one line in the privacy policy, § 1: EN "**Shopping list**: the products you add to it, the warehouse they were added at and the back in stock alerts you turn on. Saved to your account, deleted with it or when you reset your data." FR « **Liste d'achats** : les produits que vous y ajoutez, l'entrepôt où ils ont été ajoutés et les alertes de retour en stock que vous activez. Enregistrée dans votre compte, supprimée avec lui ou quand vous réinitialisez vos données. » |
| Costco member number | not used by any feature and never shown. `receipts.member_id` should not be filled while it is not declared |

---

## C. Account deletion

- Page: `https://priceback.ca/delete-account` (EN and FR), reachable without the app.
- In the app: tab **Me** → **Delete account**.
- What is deleted and what is kept for a short time is written on that page; it matches the server.

---

## D. Content rating (IARC)

Category: **Utility, Productivity, Communication, or Other**.

| Question | Answer |
|---|---|
| Violence, sexual content, profanity, gambling | **No** |
| Drugs, alcohol, tobacco | **No**: a product name on a shopper's own receipt is not content of the app |
| Users can talk to each other or share content publicly | **No** |
| Shares the user's location with other users | **No** |
| Digital purchases | **Yes**: subscription and credit packs |
| Ads | **Yes** |

Expected result: Everyone / PEGI 3, with "in-app purchases". Apple is different: 13+ since 4.3.0, with Advertising = Yes.

---

## E. Other App content screens

| Screen | Answer |
|---|---|
| Ads | **Yes**: AdMob banners, free plan only |
| Advertising ID | **Yes**, Advertising or marketing. Play refuses an upload that carries `AD_ID` without this |
| Target audience | **18 and over** |
| Sign in details (App access) | the access code and the steps, **never** "use your Google account": `REVIEWER_NOTES.md` |
| News, COVID-19, Government, Health | No |
| Financial features | none of the listed ones (no loan, no crypto, no banking) |

Permissions of the 4.3.0 file that are new compared with 4.2.5: `AD_ID`, `ACCESS_ADSERVICES_AD_ID`,
`ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS` and `FOREGROUND_SERVICE`, all brought by Google's ads SDK.
No declaration form opened for them.

---

## History

- **2026-12-31 (4.3.0):** the ads answers completed (four shared types, three purposes), User IDs added, Precise
  location removed. Sent with the release, approved the same day.
- Before 2026-12-31: Photos changed from "processed then discarded" to collected and kept (they are kept 90 days).
- 2026-11-25: Ads = Yes, Advertising ID = Yes, first ads answers.
- 2026-07-24: first version, no ads.
