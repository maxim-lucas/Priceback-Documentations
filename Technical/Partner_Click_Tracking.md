# Partner click tracking: from a follower's click to a finished sign-up (design, 2026-12-07)

Status: **built 2026-12-07** (Priceback #888 backend + app, Priceback-Website #33 `/p/<CODE>` and the privacy
sentence, Priceback-Partners #9 portal, Priceback-Admin #28 desk). Phase 1 and phase 2 together; the app half ships in
the next build. As built: `POST /api/partner-clicks` (public, rate-limited, one click per visitor-hash per code per
day: the worker sends a daily SHA-256 of IP + user agent + date, never stored), `partner_clicks` (migration 0086),
`partner_attributions.click_id`, `GET /api/partner/offer` → `clicks`, `GET /api/me/partner`, app
`src/services/partnerLink.js` (Play referrer `pb_pc` / `pb_click`, "Paste my code"). The landing page shows the code
only, never the partner's name (open question 1, answered by privacy). Original design below. Asked by Maxim on 2026-12-07: *"a tracking system that can make
a click of their followers with their code live until the signup finish and they can granted the extra credits and the
partner are assured that we pay him what he should get honestly."*

## The problem today

- A partner earns only when a shopper **types the partner code during account creation** (onboarding, "Got a code from
  a friend or a creator?"; refused after setup with `account_setup_complete`).
- The portal's share link (`priceback.ca/?code=MEL&utm_…`, `Priceback-Partners/src/lib/share.ts`) lands on the home
  page, and **the site ignores `?code=`**. Nothing carries the code into the app. A follower who clicks, installs and
  signs up without typing the code earns the partner nothing, and gets no bonus credits.
- Nobody can see clicks, so a partner cannot tell "my followers didn't click" from "PriceBack didn't count them".

## What already exists (reused, not rebuilt)

| Piece | Where | Reused for |
|---|---|---|
| Web link → store, with the Play install referrer | `Priceback-Website/worker.js` (`/app`, `/open/<destination>`) | The partner link's redirect |
| The app reads the Play install referrer after install | `src/services/adLinkService.js` / `adLink.js` (`pb_link`, `pb_promo`), `expo-application` | Reading the partner code on Android |
| Clipboard | `expo-clipboard` (already in the app) | The iOS "Paste my code" button |
| Partner code with referee credits on sign-up | `partner_codes.referee_credits` + trigger `signup` | The 15 bonus credits |
| Store-verified sales, holds, refunds | `partnersRepo` conversions (RevenueCat events, sandbox excluded) | Earnings, unchanged |

No new native module, so it fits the next normal app build.

## The design

### 1. One short link per code: `priceback.ca/p/<CODE>`

Short enough for a bio and to say in a video. The worker:

1. Records a **click** (`POST api.priceback.ca/api/partner-clicks`): code, a random click id, platform from the user
   agent (ios / android / desktop), the referring site's host only (instagram.com, tiktok.com), the country from
   Cloudflare's header. **No IP address and no device identifier are stored.**
2. Shows a one-screen landing page (EN/FR from the browser language): the partner's display name, **"Your code: MEL,
   15 bonus credits (worth $1 in price drops)"**, a **"Copy my code and get the app"** button, and the store badges.
   Desktop: a QR code of the same link.
3. Android: Google Play with the install referrer `pb_pc=MEL&pb_click=<id>&utm_source=<host>`.
4. iPhone: the App Store, after the button has copied the code.

The portal's share kit switches to `/p/<CODE>`. The old `/?code=` links redirect to it, so posts already out keep
working.

### 2. The code reaches the sign-up screen

- **Android:** the app already reads the install referrer at first launch; it learns `pb_pc` / `pb_click` and keeps them
  in storage until onboarding. The code field is **filled in** and shows "Code MEL: 15 bonus credits (worth $1 in price
  drops)". The shopper can remove it.
- **iPhone:** Apple gives no install referrer. The onboarding code field gets a **"Paste my code"** button. iOS asks
  "Allow paste from Safari?" once, and the field fills. The app never reads the clipboard by itself.
- **Already installed:** `priceback.ca/p/MEL` opens the app (universal / app link) and the same pre-fill applies, as
  long as the account is not created yet.
- **Typing it** still works everywhere, on every build.

**No fingerprint matching** (IP + device model to guess who clicked): it is what Apple's App Tracking Transparency
rules forbid without consent, and it would credit the wrong partner on a shared Wi-Fi. On iPhone a click turns into an
attributed sign-up only through the code (pasted or typed). The portal says so.

### 3. Server

- **Migration (additive):** `partner_clicks` (id, code_id, click_id uuid unique, created_at, platform, referrer_host,
  country, attribution_id NULL). Kept 13 months.
- **`POST /api/partner-clicks`** (public, called by the worker with a shared secret header; rate-limited; known bots
  and Cloudflare bot traffic dropped; one click per click id).
- **`POST /api/me/referral/redeem`** accepts an optional `clickId` (additive: builds that don't send it behave exactly
  as today). It links the click to the attribution.
- The 15 credits come from the code's `referee_credits` on the `signup` trigger, as today.

### 4. What the partner sees (portal), live

A funnel per code and per platform: **clicks → sign-ups with the code → first scan → paid sales → earnings (on hold /
payable / paid)**. Each sale is listed with its date, plan and amount, and its status (on hold, payable, refunded),
without the shopper's identity. A monthly statement email lists the same lines. Installs are shown for Android only
(Apple doesn't report them), and the portal says so instead of showing a fake zero.

### 5. Why a partner can trust the numbers

- A sale counts only when the App Store or Google Play reports it (through RevenueCat), never from the app's own word;
  refunds and chargebacks come off with the line that shows it.
- Every earning line is computed from stored, read-only rows, and a payout writes only what was actually sent.
- The partner sees each click and each sale as it happens, not a monthly total they have to take on faith.

### 6. Fraud and abuse

One click per click id; bots dropped; a code's own partner account never earns on itself (terms §10); several
sign-ups on one device within a day are flagged for the desk, never auto-paid.

### 7. Privacy

No IP, no advertising id, no device fingerprint stored. A click row holds no personal information; it becomes linked
to an account only when that person uses the code. The privacy policy (Priceback-Website) gets one sentence about
partner links. PIPEDA and Quebec's Law 25 are covered by not collecting identifiers at click time.

## Rollout

| Phase | What | Needs an app build? |
|---|---|---|
| 1 | `/p/<CODE>` landing page + click logging + clicks in the portal + "Copy my code"; share kit uses `/p/` | No (worker, backend, portal) |
| 2 | Android pre-fill from the referrer, iOS "Paste my code", `clickId` on redeem, universal link `/p/` | Yes (next build) |

Phase 1 alone fixes the biggest gap (the link now shows the code and the bonus) and gives partners a live click count.

## Backward compatibility

Additive route and column; `clickId` optional; old builds keep the typed code. Old share links redirect. PR template
"Old app builds" section: the new route is called by the worker only; redeem behaves the same without `clickId`.

## Open questions for Maxim

1. Show the partner's name on the landing page ("MEL invites you"), or only the code?
2. Keep `/p/<CODE>` as the only link given to partners from now on?
3. Phase 1 now (no build), phase 2 in the next app build?
