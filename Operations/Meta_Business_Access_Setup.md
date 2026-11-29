# Meta business access for PriceBack: recover or rebuild

Written 2026-11-29. Maxim's personal account lost all access to the PriceBack assets on Meta.

| Old asset | ID |
|---|---|
| Meta app | `934470459690263` |
| Business portfolio | `1406740401360408` |

The old app is **not** wired into the code: we have no client token and cannot manage it.

**Who does what:** signing in, creating accounts, passwords, verification codes, ID uploads and accepting Meta's terms
are yours. Nothing was done on Meta in this session (the browser extension was not connected).

Meta's screens change often. The menu names below are the expected ones and were **not verified** on 2026-11-29.

## 0. The rule that shapes everything

A business portfolio is administered by a **real person's** Facebook account (Meta also has organisation-provisioned
"managed Meta accounts", which are not something to self-create). A `@priceback.ca` address can be the business and
contact email, but not a stand-in person. **Do not open a second or role-named personal profile**: Meta allows one per
person and restricts duplicates, which would put the new assets at risk too.

So the login is one of:

1. Your own personal account, if it can still sign in to Facebook (only the assets were lost).
2. Your account after recovery (`facebook.com/hacked` if it was taken over or locked).
3. A second real person you trust (partner, associate) who creates the portfolio and keeps an admin seat.

## 1. Try recovery once (in parallel with step 2)

Open a case in Meta Business Help (business.facebook.com/business/help, "Contact support") with:

- both IDs above;
- proof you control `priceback.ca` (registrar invoice, ability to add a DNS record);
- business registration, if any;
- ad invoices or payment receipts, if any ads ran;
- developer proof: Play Console and App Store Connect showing you publish `com.priceback`.

Third-party reports give anything from a few days to several weeks. Do not wait for it to launch.

## 2. Build new access

1. **Mailbox:** create `ads@priceback.ca` (a forwarding address on the domain is enough). Use it as the business
   email, never a personal one on public fields.
2. **Secure the login:** two-factor with an authenticator app; save the recovery codes.
3. **Business portfolio:** business.facebook.com → create a portfolio "PriceBack" with the business email.
4. **Domain:** Business settings → Brand safety → Domains → add `priceback.ca` → DNS TXT record (Cloudflare).
   Send me the TXT value if you want the record explained; adding it is yours.
5. **Page and Instagram:** add or create them inside the portfolio. If the old Page is still held by the old portfolio,
   that goes in the recovery case.
6. **Second admin:** add one more real, trusted person as portfolio admin. This is what was missing this time.
7. **Ad account:** create it in the portfolio (currency CAD, time zone Toronto), add the payment method yourself.
8. **Developer app:** developers.facebook.com → My Apps → Create app → the app-ads use case → link it to the new
   portfolio.
   - Android: package `com.priceback`, class `com.priceback.MainActivity`.
   - iOS: bundle `com.priceback`, App Store ID `6795860374`.
   - Privacy policy `https://priceback.ca/privacy-policy`; data deletion `https://priceback.ca/delete-account`.
   - If Meta says the package or bundle already belongs to another app (`934470459690263`), add that to the recovery
     case and ask for it to be released.
9. **Two values:** App settings → Basic → **App ID**; App settings → Advanced → Security → **Client token**.
   (The App *secret* is never needed by the app: do not send it.)
10. **Switch the app to Live**, connect it to the ad account, and turn **off** automatic logging of in-app purchases
    in the app's settings unless you decide to send purchases to Meta.
11. Complete **business verification** if Meta asks.

## 3. Hand over

Set the two values in EAS (commands in `Technical/Meta_Deferred_Deep_Links.md`), finish
`Publishing-Compliance/Meta_SDK_Store_Declarations.md`, then run the verification list before spending.

## Record (fill in)

| Asset | New ID | Admins |
|---|---|---|
| Business portfolio | | |
| Meta app | | |
| Ad account | | |
| Page / Instagram | | |
