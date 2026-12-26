# Social media on the admin desk (design, 2026-12-22)

Status: **approved by Maxim 2026-12-22**, phase 1 in progress. Task log: `Operations/Task_Log.md` (2026-12-22).

Asked by Maxim: *"fully integrate the social media of priceback into the admin web portal, to have an overview for the
followers on all platforms, the groups related, the users downloading the app through the social media, ...etc"*, then
*"add tiktok, partners, ...etc"* and *"anything relevant for you to help the growth"*.

## Why

Maxim's three goals, in his order:

1. **See which platform brings payers.** Per platform and per Facebook group: clicks → downloads → sign-ups → first
   scan → paid.
2. **Watch growth at a glance.** Followers, posts and reach per platform, day by day, without opening each app.
3. **Run the Facebook groups from the desk.** The group list is kept and edited on the desk, no longer in a markdown
   file in the HQ repo.

Today almost no account has a known source (only partner codes and friend invites carry one), and two of every three
new accounts are on iPhone.

## Decisions

Maxim, 2026-12-22:

- **Where a shopper came from = tracked links only.** No "How did you hear about PriceBack?" question at sign-up.
  Accepted consequence: the per-shopper funnel (sign-up → first scan → paid) exists on **Android only**, through the
  Google Play install referrer. **iPhone shows clicks and App Store downloads per link** (Apple's aggregate report,
  a day or more late, under-counting small numbers), never who paid.
- In scope: Instagram, the Facebook Page, TikTok, YouTube, Facebook groups, tracked links, partners, **Meta ads
  results, the publishing calendar, comments to answer**, and growth helpers (below).
- **TikTok through a TikTok developer app** (read daily). Until TikTok approves the app, its numbers are typed in.
- **Each shopper counts once**: partner code, then tracked link, then friend invite; everyone else is "No link". The
  channel rows add up to the total.
- **Group 7-day rule** (his 2026-12-12 rule: a PriceBack post pending more than 7 days means the group is blocked for
  PriceBack posts): the desk **suggests** it with a one-click "Mark blocked"; it never switches by itself.
- **Comments**: unanswered after **1 hour, between 08:00 and 22:00 Toronto**, a comment shows under Problems. Checked
  hourly in the day, never at night.

Taken from existing decisions:

- "Paid" and "First scan" use the Activity dashboard's own definitions (`backend/repos/insightsRepo.js`), sandbox
  purchases excluded.
- Link clicks are kept 13 months (as decided for partner clicks). Stored comment ids 90 days. No comment text is
  stored.

Design calls (Claude):

- **The PriceBack backend collects and stores; the desk only displays.** The desk is a static site with no server.
  The backend already has the admin sign-in, the cron and `job_runs` machinery, Railway secrets, and the accounts and
  payments the funnel joins with.
  - Not GitHub Actions in social-media-manager: they cannot see accounts or payments, and that repository is public,
    so no metric or token may be written there.
  - Not Metricool: its API is a paid plan (free tools first).
  - Not a Cloudflare Worker with its own database: new infrastructure, and no accounts to join with.
- **Daily snapshots** (platforms only give today's number; history makes the growth charts), plus Run now. Comments
  hourly in the day.
- Growth helpers: Problems on top, this week against last week, "what works" (posts ranked by views and reach, by type,
  by weekday and hour, French against English guessed from the caption when read), cost per sign-up for Meta ads, and a
  partner row. Later candidate: App Store page views against downloads.

## How a tracked link works

1. Each bio, post, ad and group gets its own short link, `priceback.ca/go/<slug>`, made on the desk.
2. The website worker counts the click (`POST /api/link-clicks`): the link, the platform from the user agent, the
   referring site's host, the country from Cloudflare. **No IP address, no device identifier.** A visitor counts once
   per link per day (a daily hash, never stored), as for partner links.
3. It redirects at once:
   - **Android** → Google Play, install referrer
     `utm_source=<channel>&utm_medium=social&utm_campaign=<slug>&pb_sl=<slug>&pb_click=<click id>` (plus `pb_link`
     when the link opens an app screen, so ad links are tracked links too).
   - **iPhone and iPad** → the App Store with Apple's campaign parameters `pt=<provider token>&ct=<slug>&mt=8`. Apple's
     App Downloads detailed report has a `Campaign` column (since 2024-11-19) that the backend reads daily.
   - **Anything else** → priceback.ca with the same utm tags.
   - If the API does not answer, the redirect still happens.
4. **Android, next app build:** on first launch the app reads the referrer once (only one carrying `pb_sl`), reports
   the install (`POST /api/link-installs`, click id only), keeps the link until the account exists, then
   `POST /api/me/acquisition`. The first write wins, and the click must belong to the link.
5. `priceback.ca/app?s=<slug>` behaves the same when the slug is a tracked link (drafts already print
   `priceback.ca/app?s=ig_qc_…`); unknown values keep today's behaviour, so old posters keep working.

Privacy: the privacy policy gets one sentence about our links (EN and FR, wording approved by Maxim). The Android link
is stored with the account and deleted with it.

## Data (Priceback, schema `priceback`)

Rules: `database_design.md` (one surrogate id, real foreign keys with an explicit `onDelete`, small fixed sets as
seeded lookup tables, a writer and a reader on day one, nothing derivable stored, a discriminator is named `type`).
Production migrations are applied by hand before the deploy, with the ledger row.

**Phase 1** (`0099_social_links.sql`):

| Table | What | Notes |
|---|---|---|
| `social_platforms` | instagram, facebook, tiktok, youtube | lookup |
| `link_channels` | instagram, facebook_page, facebook_group, tiktok, youtube, meta_ads, poster, website, other | lookup |
| `social_group_statuses` | ok, watch, blocked, join_pending, left | lookup |
| `social_group_post_statuses` | published, pending, declined, removed | lookup |
| `social_groups` | platform, name, url, province, members (+ date), status (+ since), links allowed (unknown = null), notes | edited on the desk |
| `social_group_posts` | group, date, status, mentions PriceBack, tracked link | no member names, no post text; per-group counts are derived |
| `tracked_links` | slug (`[a-z0-9_-]{3,40}`, also Apple's `ct`), channel, label, group, app screen, created by, archived | |
| `link_clicks` | click id, link, time, platform (ios / android / desktop / other), referrer host, country, installed at | no IP, no device id |
| `link_signups` | account (deleted with it), link, click id | partner codes and invites stay in their own tables |

**Phase 2** (`0100_social_metrics.sql`): `social_accounts` (our accounts per platform), `social_metrics` (lookup) +
`social_account_metrics` (account, metric, day, value: each platform writes only what it has), `social_post_types`
(lookup) + `social_posts` + `social_post_metrics` (latest value), `social_ad_days` (spend `numeric(10,2)` in the ad
account's currency, impressions, clicks, Meta-reported installs per campaign and day), `app_store_downloads` (day,
campaign, first downloads), `social_comments` (ids and times only), `social_account_tokens` (TikTok's rotating tokens,
encrypted with AES-256-GCM).

## Backend (Priceback)

- `repos/socialRepo.js`: groups, links, clicks, sign-ups, accounts, metrics, posts, the funnel and the overview.
- `lib/social/`: one thin client per source, each taking an injected `fetch` so tests run offline.
  - `meta.js`: Instagram and Facebook Page followers, insights, posts, comments; Marketing API insights for the active
    ad account (id in Railway env, never the disabled one).
  - `youtube.js`: channel statistics, recent videos, comment threads (Data API v3 key).
  - `tiktok.js`: OAuth connect and refresh, `/v2/user/info/` (`user.info.stats`), `/v2/video/list/`.
  - `appStore.js`: Analytics Reports API, App Downloads detailed daily instances, `Campaign` column.
  - `calendar.js`: social-media-manager's `schedule.json` and `published.json` and its Actions runs, read from the
    public repository, cached 10 minutes, nothing stored.
- `jobs/socialDaily.js`: each source on its own (one failing never stops the others), its outcome in `job_runs` and
  kv `social:lastRun`; a source without its settings says "not configured". `jobs/socialComments.js`: hourly
  08:00–22:00 Toronto.
- `server.js`: the cron entries through `trackJob`, switch `SOCIAL_READ_ENABLED`; Run now through
  `POST /api/admin/jobs/:name/run`; public `POST /api/link-clicks` and `POST /api/link-installs` (rate-limited, like
  `POST /api/partner-clicks`); `POST /api/me/acquisition`; admin routes under `/api/admin/social/*`; TikTok connect
  with a signed one-time `state` (the desk session is a bearer token, not a cookie); one Service health line per
  source saying whether it works.

## Admin desk (Priceback-Admin)

A new menu section **Social media** (web only), built to the desk's layout rules (`Admin_Web_Desk.md` § Layout rules):

| Page | Shape | Content |
|---|---|---|
| Social dashboard `/social` | Dashboard: tiles of one size, measures only, details on click | Growth first (followers, link clicks, Android installs and sign-ups, iPhone downloads), then money (paying shoppers from links and codes, Meta ad spend, cost per sign-up), partners, then Problems. A measure not set up yet is a grey tile saying what it needs |
| Channels and links `/social/channels` | Tabs: Channels, Tracked links | Channels: one line per channel (Instagram, Facebook Page, TikTok, YouTube, Facebook groups, Meta ads, Partners, Friend invites, Posters and other links, No link) with clicks, iPhone downloads, Android installs, Android sign-ups, first scan, paid; "—" where a number cannot exist, with why. Tracked links: one line each with Copy, QR and Archive on the line |
| Followers and posts `/social/accounts` | One line per account, Run now on the tab | Followers now, +7 days, +30 days, the last read's status; details: the daily chart, recent posts, what works. "Type today's numbers" on the line of an account without a working API (TikTok until approved) |
| Facebook groups `/social/groups` | One line per group, status rail | Status (ok green, watch amber, blocked red, join pending blue, left grey), members, links allowed, last post, published / pending / declined; Log a post, Edit and, when suggested, Mark blocked on the line |
| Publishing calendar `/social/calendar` | One line per planned slot | Planned (blue), published (green, with its views), missed (amber), failed (red, with the GitHub run). Failed exists only once automated publishing is on |
| Comments `/social/comments` | One line per comment, count in the menu | Waiting first, text fetched live, Open in app on the line. TikTok comments and private messages are not readable (TikTok has no API for them; Meta's need App Review): the page says so |
| Meta ads `/social/ads` | One line per campaign | Spend, impressions, clicks, Meta-reported installs, our Android sign-ups, cost per sign-up |

Each rule module in `src/lib/` ships with its test; each route a page reads has a demo fixture (`?demo`).

## Content (social-media-manager, public)

Captions and bios use tracked links instead of raw store links or "link in bio": the weekly caption builder, a
`check-copy.js` rule refusing raw store links, and a line in `RULES-README.md`. The HQ group list becomes a pointer
to the desk.

## Phases

1. **Groups, links, partners** (nothing needed from Maxim): migration 0099, the link and admin routes, `/go/`, the
   dashboard with the measures that exist, Channels and links, Facebook groups. The HQ group list is imported (name,
   status, date; its counts go into the notes; the post log starts empty). The seven `ig_…` links the drafts already
   print are created. The backend half of the Android tracking ships so the app part is ready.
2. **Followers, posts, Meta ads, comments, calendar, iPhone downloads**: migration 0100, the clients and jobs, the
   health lines, the pages. Each source switches on when its setup step is done.
3. **Android sign-up tracking**: `src/services/socialLink.js` (a twin of `partnerLink.js`), merged; it ships with the
   next store build Maxim starts.
4. **Content**: captions and bios switched to tracked links.

## Setup steps (Maxim)

1. **Meta:** a System User token in the business portfolio, with the Page and Instagram assigned and the permissions
   `pages_show_list`, `pages_read_engagement`, `read_insights`, `instagram_basic`, `instagram_manage_insights`,
   `instagram_manage_comments`, `ads_read`. Railway env `META_GRAPH_TOKEN`, `META_PAGE_ID`, `META_IG_USER_ID`,
   `META_AD_ACCOUNT_ID`.
2. **YouTube:** a Data API v3 key (Google Cloud, free), `YOUTUBE_API_KEY`.
3. **TikTok:** a developer app (Login Kit and Display API: `user.info.basic`, `user.info.stats`, `video.list`; redirect
   `https://api.priceback.ca/api/admin/social/tiktok/callback`), sent to TikTok's review; `TIKTOK_CLIENT_KEY`,
   `TIKTOK_CLIENT_SECRET`; then Connect TikTok on the desk.
4. **App Store Connect:** a key with the Sales and Reports role (`ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_PRIVATE_KEY`); the
   one-time report request needs an Admin key; the campaign provider token goes to the website worker as
   `APP_STORE_PROVIDER_TOKEN`.
5. The tracked links in the Instagram, TikTok and YouTube bios and on the Facebook Page button.
6. The privacy policy sentence.

## Regression risk

Additive everywhere: new tables, routes, jobs, a worker route and desk pages. `/app?s=` is unchanged for unknown
values. The jobs only read outside services, and a failing source is reported on its own. The app change is a
first-launch read with no screen, and installed builds are untouched.
