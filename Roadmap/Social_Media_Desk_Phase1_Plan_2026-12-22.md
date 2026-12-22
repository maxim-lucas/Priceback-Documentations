# Social media desk, phase 1 (groups, tracked links, partners): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The admin desk shows, for each channel and each tracked link, the chain clicks → Android installs → sign-ups → first scan → paid. Partners and friend invites are included, and each shopper is counted once. The desk keeps the Facebook groups list, each group's post log and the 7-day suggestion. `priceback.ca/go/<slug>` counts every click and sends the visitor to the right store.

**Architecture:**
- **Backend (Priceback).** It stores groups, links, clicks and link sign-ups (migration 0099) and answers both the desk and the website worker. The counting lives in one pure module, `backend/lib/socialRules.js`, so it is unit-tested without a database. The repos only run SQL.
- **Website worker.** It counts each click through the API, then redirects at once. Android gets an install referrer carrying `pb_sl` and `pb_click`. The App Store gets Apple's `ct` once the provider token is set.
- **Desk (Priceback-Admin).** A new Social media section, built to the desk's layout rules.

**Tech stack:**
- Backend: Node/Express, Drizzle, Postgres (Supabase); tests in `node:test` with supertest.
- Website: Cloudflare Worker in plain JS; tests in `node:test`.
- Desk: Vite, React, TypeScript, react-query; tests in vitest.

**Spec:** `Roadmap/Social_Media_Desk.md` (approved 2026-12-22, docs #475), phase 1.

## Global constraints

**Branches and commits**
- Each repo gets a branch off `main`, in its own worktree under `D:/Workspace/Repository/Priceback/`:

  | Repo | Branch | Worktree |
  |---|---|---|
  | Priceback | `feat/social-links` | `pb-social` |
  | Priceback-Website | `feat/go-links` | `web-go` |
  | Priceback-Admin | `feat/social-desk` | `admin-social` |
  | Priceback-Documentations | `docs/social-phase1` | `docs-wt-social` |
- Stage files by name, never `git add -A`.
- Junction `node_modules` (and `backend/node_modules`) to the main checkout. Hard-link `backend/.env` into the worktree. Before removing a worktree, unlink both with `cmd //c rmdir` and delete the `.env` link.

**Tests**
- Tests ship in the same commit as the code they test. Every new module is fully covered.
- Backend coverage stays at least 1 % above the c8 floors.
- Rule modules are mutation-checked: break one line, see a test go red, restore it. Count the occurrence before and after, so a mutation that did not apply cannot read green.
- Backend single file, from `backend/`: `node --env-file=.env --env-file=test.env --test tests/<file>`. This hits the dev DB `gnedluuylimjwdmtvswl`, with `qa-` markers from `tests/helpers/uniq.js` `runId()`.
- Full backend suite: `npx --yes c8@12.0.0 node scripts/run-suite.js`. Run it alone, never next to another suite.

**Database** (`Technical/database_design.md`)
- One surrogate id per table.
- Every relationship is a real foreign key with an explicit `onDelete`.
- Small fixed sets are lookup tables, seeded both in `db/seed.js` and by the migration's own inserts.
- A column exists only if it has a writer and a reader in this phase.
- Nothing derivable is stored: post counts, the 7-day suggestion and every funnel number are computed on read.

**Migration `0099_social_links.sql`**
- It ships as the file plus its `meta/_journal.json` entry (`idx` 100, `tag` `0099_social_links`, `when` 1799300000000), nothing else. Never touch `backend/db/deploy/schema.sql`.
- It is applied by hand: on dev in Task 1, on prod before the merge in Task 5.
- Each application gets its `drizzle.__drizzle_migrations` row: sha256 of the file with LF endings, `created_at` 1799300000000.
- The prod row is pinned in `tests/migrationJournalLedger.test.js`.

**Privacy**
- A click stores the link, the time, the platform (`ios` | `android` | `desktop` | `other`), the referring host and the Cloudflare country.
- It never stores an IP address or a device id. The worker's daily visitor hash is used to de-duplicate and is never stored.
- A group record holds name, status, dates, counts and short notes. It never holds member names or post text.
- Nothing in phase 1 writes to social-media-manager, which is a public repo.

**Counting** (Maxim, 2026-12-22)
- Each shopper counts once: a partner code first, then a tracked link, then a friend invite; anyone else is "No link".
- "First scan" means at least one receipt that is not deleted. "Paid" means a non-sandbox subscription or a credit pack (`repos/insightsRepo.js`).
- An account is counted when it is active, has not asked for deletion, and was created in the window. Accounts the dashboard leaves out (`_dashboardLeftOutSubs()`: admins, partners, family and friends) are not counted.

**Window**
- The same as the Activity dashboard: `lib/adminWindow.windowHours(req.query)` on the server, `PERIODS` and `periodQuery` on the desk.
- Clicks are counted by click time, installs by install time, sign-ups by account creation time.

**Group 7-day rule**
- The desk only suggests it, with a "Mark blocked" action on the line. The server never applies it.

**Desk layout** (`Roadmap/Admin_Web_Desk.md` § Layout rules)
- Lists use `RunTable`: one line each, the action on the line. Mixed pages use `usePageTab` tabs. Dashboards use `Tile`, growth first, then money.
- Basic colours. Group status: ok green, watch amber, blocked red, join pending blue, left grey.
- Confirmations follow the layout rules. Read only the fields the server sends. No invented thresholds. Tables keep a CSV download. Every route a page reads has a demo fixture.

**Desk route gate**, in this exact order:
1. `requireAuth, requireDb`;
2. `if (!configService.getAdminSubs().includes(req.user.sub)) return res.status(403).json({ error: "admin_only", code: "ADMIN_ONLY", message: "admin only" });`
3. `if (creditRateLimited(req, res, "admin-social", req.user.sub, ADMIN_DESK_RL)) return;`

**Shipping**
- Backend: merge after two `safe` readings of `npm run deploy:check -- --now`, run from `pb-m1` detached at a fresh `origin/main`.
- Website: a merge deploys itself (Cloudflare).
- Desk: `npm run deploy`, once the backend is live (`/health` `commit` = the merge).
- Squash-merge and delete the branch. Commit trailers and PR footers follow the session's attribution lines.

## Decisions taken while planning

State these in the PR bodies; Maxim can strike any of them.
- **`social_platforms` moves to phase 2**, with its first reader (`social_accounts`). Phase 1 only has Facebook groups, so a platform column would be a ghost column.
- **Nine Instagram links, not seven.** The drafts also print `ig_qc_reel` and `ig_qc_story`.
- **A link sign-up follows the partner code's rules.** It is refused once the account's setup is complete (postal code set, `account_setup_complete`). A click id is kept only when it is a click on that same link, as `partnersRepo._clickForCode` does.
- **Unknown or archived slugs still reach the store, untracked.** An archived link keeps its history, and a sign-up can still name it.
- **Desk paths are flat:** `/social`, `/social-channels`, `/social-groups`. With these, `nav.itemForPath`'s prefix match needs no change.
- **No QR code on the link line yet.** The desk has no QR library; a QR can be made anywhere from the copied link.
- **Group names are unique in any letter case. Slugs and channels never change once created**, because they are printed in posts.
- **Link clicks are pruned after 395 days** (13 months, the partner-click rule) by the daily retention run.

## Review focus

The five cases most likely to bite, each pinned by a test:
1. **A link with capitals, a trailing slash or extra query** (`/go/IG_QC_DROPS/?utm_source=ig`) resolves to `ig_qc_drops`.
   Tests: Task 6 `go_normalizes_the_slug`, Task 4 `link_clicks_normalize_the_slug`.
2. **Facebook and Instagram preview crawlers** open every shared link. They record no click and still get a redirect.
   Test: Task 6 `go_bots_redirect_without_a_click`.
3. **The API is slow, down, or still on the old deploy** (a 404 without `LINK_NOT_FOUND`). The visitor still reaches a store within about 2.5 s, untracked.
   Test: Task 6 `go_unknown_or_unanswered_link_is_untracked`.
4. **The 7-day boundary falls on the Toronto calendar, not UTC.** "More than 7 Toronto days" exactly.
   Tests: Task 3 `to_decide_counts_toronto_days` (rules + DB).
5. **A shopper attributed twice** (partner code and link, or link and invite) appears in one row only, and the per-link numbers add up to the channel row.
   Tests: Task 2 `funnel_counts_each_shopper_once`, `link_numbers_add_up_to_the_channel_row`.

---

### Task 1: Tables, lookups and the test-data purge (Priceback)

**Files:**
- Create: `backend/db/migrations/0099_social_links.sql`
- Modify: `backend/db/migrations/meta/_journal.json` (append `{ "idx": 100, "version": "7", "when": 1799300000000, "tag": "0099_social_links", "breakpoints": true }`)
- Modify: `backend/db/schema.js` (eight tables after `partnerClicks`, exported)
- Modify: `backend/db/seed.js` (three lists; seeded in `seedLookups` inside a try/catch warning "(migration 0099 applied?)"; added to `_LOOKUP_CODES`)
- Modify: `backend/lib/testDataMarkers.js` (purge steps)
- Test: `backend/tests/socialSchemaDb.test.js`

**Interfaces:**
- Produces (Drizzle): `linkChannels`, `socialGroupStatuses`, `socialGroupPostStatuses`, `socialGroups`, `socialGroupPosts`, `trackedLinks`, `linkClicks`, `linkSignups`.
- Produces (`db/seed.js`): `LINK_CHANNELS`, `SOCIAL_GROUP_STATUSES`, `SOCIAL_GROUP_POST_STATUSES`, and `_LOOKUP_CODES.linkChannels`, `.socialGroupStatuses`, `.socialGroupPostStatuses`.

**Lookup tables.** Each has `id serial` PK, `code text` unique not null, `label text` not null. Seed rows, in this order:

| Table | Seed rows (code: label) |
|---|---|
| `link_channels` | `instagram`: Instagram; `facebook_page`: Facebook Page; `facebook_group`: Facebook group; `tiktok`: TikTok; `youtube`: YouTube; `meta_ads`: Meta ads; `poster`: Poster or flyer; `website`: Website; `other`: Other |
| `social_group_statuses` | `ok`: OK; `watch`: Watch; `blocked`: Blocked for PriceBack posts; `join_pending`: Join request pending; `left`: Left |
| `social_group_post_statuses` | `published`: Published; `pending`: Pending approval; `declined`: Declined; `removed`: Removed |

**Data tables.** Below, "today" is the default `((now() AT TIME ZONE 'America/Toronto')::date)`.

`social_groups`

| Column | Definition |
|---|---|
| `id` | `serial` PK |
| `name` | `text` not null; unique index on `lower(name)` |
| `url` | `text` |
| `province_id` | `int` → `provinces(id)`, on delete set null |
| `members` | `int`, check ≥ 0 |
| `members_on` | `date` |
| `status_id` | `int` not null → `social_group_statuses`, on delete restrict |
| `status_since` | `date` not null, default today |
| `links_allowed` | `boolean`; null means unknown |
| `notes` | `text` |
| `created_at`, `updated_at` | `timestamptz` not null, default `now()` |

`tracked_links`

| Column | Definition |
|---|---|
| `id` | `serial` PK |
| `slug` | `text` not null unique, check `slug ~ '^[a-z0-9_-]{3,40}$'` |
| `channel_id` | `int` not null → `link_channels`, on delete restrict |
| `label` | `text` not null |
| `group_id` | `int` → `social_groups`, on delete set null |
| `app_destination` | `text`, check in (`home`, `scan`, `receipts`, `deals`, `guarantee`, `invite`, `plans`) |
| `created_by_sub` | `text` → `users(sub)`, on delete set null |
| `created_at` | `timestamptz` not null, default `now()` |
| `archived_at` | `timestamptz` |

`social_group_posts`

| Column | Definition |
|---|---|
| `id` | `bigserial` PK |
| `group_id` | `int` not null → `social_groups`, on delete cascade |
| `posted_on` | `date` not null |
| `status_id` | `int` not null → `social_group_post_statuses`, on delete restrict |
| `status_on` | `date` not null, default today |
| `mentions_priceback` | `boolean` not null, default true |
| `link_id` | `int` → `tracked_links`, on delete set null |
| `created_at`, `updated_at` | `timestamptz` |
| Index | (`group_id`, `posted_on`) |

`link_clicks`

| Column | Definition |
|---|---|
| `id` | `bigserial` PK |
| `click_id` | `uuid` not null unique |
| `link_id` | `int` not null → `tracked_links`, on delete restrict |
| `created_at` | `timestamptz` not null, default `now()` |
| `platform` | `text` not null, check in (`ios`, `android`, `desktop`, `other`) |
| `referrer_host` | `text` |
| `country` | `text` |
| `installed_at` | `timestamptz` |
| Index | (`link_id`, `created_at`) |

`link_signups`

| Column | Definition |
|---|---|
| `id` | `bigserial` PK |
| `user_sub` | `text` not null unique → `users(sub)`, on delete cascade |
| `link_id` | `int` not null → `tracked_links`, on delete restrict |
| `click_id` | `uuid` → `link_clicks(click_id)`, on delete set null |
| `created_at` | `timestamptz` not null, default `now()` |
| Index | (`link_id`) |

**Migration style.** Copy `0086_partner_programs.sql`:
- a header comment (what each table is; the line "PRODUCTION IS APPLIED BY HAND");
- `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`;
- `--> statement-breakpoint` between statements;
- lookup rows inserted with `ON CONFLICT ("code") DO NOTHING`;
- creation order: lookups, `social_groups`, `tracked_links`, `social_group_posts`, `link_clicks`, `link_signups`.

**Purge steps** (`steps()`, using `prefixMatch`):
- **before `users`:**
  - `link_signups` where `(prefixMatch(user_sub)) OR link_id IN (SELECT id FROM tracked_links WHERE prefixMatch(slug))`;
  - `link_clicks` where `link_id IN (SELECT id FROM tracked_links WHERE prefixMatch(slug))`.
- **after `users`:**
  - `tracked_links` where `prefixMatch(slug)`;
  - `social_groups` where `prefixMatch(name)` (its posts cascade).

- [ ] **Step 1: Create the worktree.**
  - `git -C Priceback fetch -q origin && git -C Priceback worktree add ../pb-social -b feat/social-links origin/main`
  - Junction `node_modules` and `backend/node_modules`, hard-link `backend/.env`.
  - Check: `node --version` prints v26.
- [ ] **Step 2: Write the failing test `tests/socialSchemaDb.test.js`.**
  - DB-gated like `dropUnlocksRoutesDb.test.js`.
  - Ids: `RUN = runId()`, links `qa-lnk-${RUN}-<n>`, groups `qa-grp-${RUN}-<n>`, users `qa-soc-${RUN}-<n>`.
  - Read a Postgres error code as `e.code ?? e.cause?.code`.

  ```js
  test("lookups_are_seeded_in_order", async () => {
    assert.deepEqual(await codes("link_channels"), ["instagram","facebook_page","facebook_group","tiktok","youtube","meta_ads","poster","website","other"]);
    assert.deepEqual(await codes("social_group_statuses"), ["ok","watch","blocked","join_pending","left"]);
    assert.deepEqual(await codes("social_group_post_statuses"), ["published","pending","declined","removed"]);
  });
  test("the_table_refuses_a_bad_slug", ...)            // 'Bad Slug', 'ab', 'a'.repeat(41) → 23514; `qa-${RUN}_ok` accepted
  test("the_table_refuses_an_unknown_platform_and_destination", ...) // platform 'tv' → 23514; app_destination 'shop' → 23514
  test("group_names_are_unique_in_any_case", ...)      // `qa-grp-${RUN}-1` then upper-cased → 23505
  test("a_signup_dies_with_its_account", ...)          // delete the user → its link_signups row is gone; the link and its click remain
  test("a_pruned_click_leaves_the_signup_on_its_link", ...) // delete the click → signup.click_id NULL, link_id unchanged
  test("the_purge_takes_qa_rows_and_leaves_others", ...)    // qa link+click+signup+group+post gone after purgeTestData(getDb());
                                                            // a `zz-keep-${RUN}` link survives (the test deletes it after)
  ```
- [ ] **Step 3: Run it to see it fail.**
  - Run: `node --env-file=.env --env-file=test.env --test tests/socialSchemaDb.test.js`
  - Expected: FAIL, `relation "priceback.link_channels" does not exist`.
- [ ] **Step 4: Write the migration and its journal entry. Apply it on dev.**
  - Run the file's text with Supabase `execute_sql` (project `gnedluuylimjwdmtvswl`).
  - Insert the dev ledger row `(hash, created_at)` = (LF sha256, 1799300000000).
  - Check: `SELECT count(*) FROM priceback.link_channels` = 9.
- [ ] **Step 5: Add the schema tables, seed lists, `_LOOKUP_CODES` entries and purge steps.**
- [ ] **Step 6: Run the tests.**
  - Run: `node --env-file=.env --env-file=test.env --test tests/socialSchemaDb.test.js tests/lookupCodeNamespaces.test.js tests/purgeTestData.test.js tests/migrationJournalLedger.test.js`
  - Expected: all pass except one assertion in `migrationJournalLedger`, the `owed` list naming `0099_social_links`. Task 5 fixes it.
- [ ] **Step 7: Commit:** `feat(db): social groups, tracked links, link clicks and sign-ups (migration 0099)`

### Task 2: Links, clicks, installs, link sign-ups and the funnel (Priceback)

**Files:**
- Create: `backend/lib/socialRules.js` (pure, no DB)
- Create: `backend/repos/socialLinksRepo.js`
- Create: `backend/jobs/pruneLinkClicks.js`
- Modify: `backend/config/defaults.js`: add `RETENTION_LINK_CLICKS_DAYS: { value: 395, category: "retention", description: "link_clicks (clicks on priceback.ca/go/ links) retention in days: 13 months, the partner-click rule. A sign-up keeps its link; only its click link goes NULL." }`
- Modify: `backend/server.js` `runDbRetentionJobs`: one try/catch line for `./jobs/pruneLinkClicks`, like `pruneCatalogRuns`
- Test: `backend/tests/socialRules.test.js` (no DB), `backend/tests/socialLinksRepoDb.test.js`, `backend/tests/pruneLinkClicks.test.js` (no DB)

**Interfaces.** Produces `lib/socialRules.js`:
- `LINK_SLUG_RE = /^[a-z0-9_-]{3,40}$/`.
- `APP_DESTINATIONS = ["home","scan","receipts","deals","guarantee","invite","plans"]`. This is the website's `AD_DESTINATIONS`.
- `CLICK_PLATFORMS = ["ios","android","desktop","other"]`.
- `normalizeSlug(raw: unknown): string | null`. It trims, lowercases and drops one trailing `/`. The result must match `LINK_SLUG_RE`, else null.
- `sourceOf({ partner, linkChannel, invite }): string` returns `"partner"`, the link channel code, `"invite"` or `"none"`, in that order.
- `aggregateFunnel({ channels, accounts, clicks }): { rows: FunnelRow[], total: FunnelTotals }`.
- `linkNumbers({ accounts, clicks }): Map<linkId, { clicks, installs, signups, firstScan, paid }>`.

The types:
- `AccountFact = { sub, partner: boolean, linkId: number|null, linkChannel: string|null, invite: boolean, scanned: boolean, paid: boolean }`
- `ClickFacts = { links: { linkId, channel, clicks, installs }[], partnerClicks: number }`
- `FunnelRow = { key, label, kind: "link"|"partner"|"invite"|"none", clicks: number|null, installs: number|null, signups, firstScan, paid }`
- `FunnelTotals = { clicks, installs, signups, firstScan, paid }`

Row order:
1. one row per channel, in `channels` order, including channels with no data (zeros);
2. then three fixed rows:
   - `partner`, "Partners": clicks = `partnerClicks`, installs null;
   - `invite`, "Friend invites": clicks null, installs null;
   - `none`, "No link": clicks null, installs null.

Totals:
- `total.clicks` = link clicks + partner clicks;
- `total.installs` = link installs;
- `total.signups` = every account.

Produces `repos/socialLinksRepo.js`:
- `recordClick({ slug, platform, referrerHost, country }) → { clickId, slug, channel, appDestination } | null`
  - null when the link is unknown or archived;
  - the platform falls back to `"other"`;
  - the host is lower-cased, cleaned to `[a-z0-9.-]` and cut to 100 characters, as in `partnersRepo.recordClick`;
  - the country must be two letters, upper-cased, else null.
- `linkInfo(slug) → { slug, channel, appDestination } | null`.
- `markInstalled({ slug, clickId }) → boolean`. It sets `installed_at` once, only on a click of that link. A malformed uuid returns false without a query.
- `recordSignup(sub, { slug, clickId }) → { ok: true, recorded } | { ok: false, code: "not_found" | "account_setup_complete" | "deleted_user" }`.
  - The first write wins (`ON CONFLICT (user_sub) DO NOTHING`).
  - An archived link counts.
  - A click id is kept only when it is a click on this link.
  - `users.status = false` gives `deleted_user`; `users.postal_code IS NOT NULL` gives `account_setup_complete`.
- `channels() → { code, label }[]`, in id order.
- `accountFacts({ sinceHours, excludeSubs }) → AccountFact[]`.
  - The `WHERE` copies the predicate of `insightsRepo`'s private `_accountsWhere` (`u.status = true AND u.deletion_requested_at IS NULL AND NOT (u.sub = ANY(excludeSubs))`), plus `u.created_at >= since`. `since` copies `adminConsoleRepo`'s private `_since`: null is `-infinity`. Both helpers are private, so copy them rather than import them.
  - `partner` = EXISTS in `partner_attributions`. `invite` = EXISTS in `user_referrals` as `referee_sub`.
  - `scanned` = EXISTS a receipt with `deleted_at IS NULL`.
  - `paid` = `LEAST(non-sandbox subscription_started_at, min(topup_refs.created_at)) IS NOT NULL`.
- `clickFacts({ sinceHours }) → ClickFacts`.
  - Per link: `count(*) FILTER (WHERE created_at >= since)` and `count(*) FILTER (WHERE installed_at >= since)`.
  - `partnerClicks` = `count(*)` of `partner_clicks` in the window.
- `listLinks() → LinkRow[]`, where `LinkRow = { id, slug, url: "https://priceback.ca/go/"+slug, channel, channelLabel, label, groupId, groupName, appDestination, createdAt, archivedAt }`.
- `createLink({ slug, channel, label, groupId, appDestination, createdBy }) → { ok: true, link } | { ok: false, code }`. The codes:
  - `invalid_slug`
  - `invalid_channel`
  - `invalid_label` (1–80 characters after trim)
  - `invalid_destination`
  - `group_not_found`
  - `slug_taken`
- `updateLink(id, { label?, groupId?, appDestination?, archived? })` has the same codes plus `not_found`. A slug or channel in the body is ignored.
- `pruneClicks(days) → number`.
- Every read that meets a missing table (`42P01`) answers empty, as `partnersRepo.clickStats` does.

- [ ] **Step 1: Write the failing rules test `tests/socialRules.test.js`.**

  ```js
  const CH = [{ code: "instagram", label: "Instagram" }, { code: "facebook_group", label: "Facebook group" }];
  const acc = (o) => ({ sub: "s", partner: false, linkId: null, linkChannel: null, invite: false, scanned: false, paid: false, ...o });
  const ACCOUNTS = [
    acc({ sub: "a", partner: true, linkId: 1, linkChannel: "instagram", scanned: true, paid: true }),   // partner wins
    acc({ sub: "b", linkId: 1, linkChannel: "instagram", invite: true, scanned: true, paid: true }),   // link beats invite
    acc({ sub: "c", linkId: 2, linkChannel: "facebook_group", scanned: true }),
    acc({ sub: "d", invite: true, paid: true }),
    acc({ sub: "e" }),
  ];
  const CLICKS = { links: [{ linkId: 1, channel: "instagram", clicks: 3, installs: 1 }, { linkId: 2, channel: "facebook_group", clicks: 2, installs: 0 }], partnerClicks: 4 };
  const pick = (r) => [r.clicks, r.installs, r.signups, r.firstScan, r.paid];

  test("funnel_counts_each_shopper_once", () => {
    const { rows, total } = aggregateFunnel({ channels: CH, accounts: ACCOUNTS, clicks: CLICKS });
    assert.deepEqual(rows.map((r) => r.key), ["instagram", "facebook_group", "partner", "invite", "none"]);
    assert.deepEqual(rows.map(pick), [[3, 1, 1, 1, 1], [2, 0, 1, 1, 0], [4, null, 1, 1, 1], [null, null, 1, 0, 1], [null, null, 1, 0, 0]]);
    assert.deepEqual(total, { clicks: 9, installs: 1, signups: 5, firstScan: 3, paid: 3 });
  });
  test("a_channel_without_data_is_a_zero_row", ...)     // CH + { code: "tiktok", label: "TikTok" } → tiktok row [0, 0, 0, 0, 0], kind "link"
  test("link_numbers_add_up_to_the_channel_row", () => {
    const m = linkNumbers({ accounts: ACCOUNTS, clicks: CLICKS });
    assert.deepEqual(m.get(1), { clicks: 3, installs: 1, signups: 1, firstScan: 1, paid: 1 }); // "a" is the partner's
    assert.deepEqual(m.get(2), { clicks: 2, installs: 0, signups: 1, firstScan: 1, paid: 0 });
  });
  test("source_of_precedence", ...)   // partner > link > invite > "none", the four cases
  test("normalize_slug", ...)         // " IG_QC_Drops/ " → "ig_qc_drops"; "ab", "a b c", "a".repeat(41), null → null
  ```
- [ ] **Step 2: Run it to see it fail.** Run: `node --test tests/socialRules.test.js`. Expected: FAIL, `Cannot find module '../lib/socialRules'`.
- [ ] **Step 3: Implement `lib/socialRules.js`** (the Task 2 part of the interface), then run step 2 again. Expected: PASS. Mutation-check `sourceOf` (swap the link and invite checks) and the totals.
- [ ] **Step 4: Write the failing DB test `tests/socialLinksRepoDb.test.js`.**
  - Set up users with `usersRepo.upsertFromOAuth(..., { reactivate: true })`.
  - "Paid" comes from `UPDATE users SET subscription_started_at = now(), subscription_is_sandbox = false`. A sandbox account (`true`) must read unpaid.
  - "Scanned" comes from `receiptsRepo.create({ ..., items: [] })`. A second account's receipt gets `deleted_at = now()` and must read unscanned.
  - The invite is an inserted `user_referrals` row.

  The test cases:
  - `record_click_on_a_live_link`: returns a uuid `clickId`, `channel: "instagram"`, `appDestination: null`.
  - `record_click_refuses_archived_and_unknown`: both give null.
  - `click_fields_are_cleaned`:
    - platform `"tv"` is stored as `"other"`;
    - host `"L.Instagram.COM"` is stored as `"l.instagram.com"`;
    - country `"ca"` as `"CA"`, `"CAN"` as null.
  - `mark_installed_once_per_click`:
    - true, then false;
    - the click of another slug gives false;
    - `"nope"` gives false.
  - `signup_first_write_wins`:
    - `recorded: true`;
    - a second call naming another link gives `recorded: false`, and the first link stays.
  - `signup_keeps_only_a_click_of_its_link`: a click of another link is stored as `click_id` NULL.
  - `signup_refused_after_setup`: `postal_code` set gives `account_setup_complete`; an unknown slug gives `not_found`.
  - `signup_on_an_archived_link_counts`: `recorded: true`.
  - `facts_carry_the_shoppers_flags`: filtered to this run's subs.
    - `{ linkChannel: "instagram", invite: true, scanned: true, paid: true }`
    - the sandbox account: `paid: false`
    - the deleted-receipt account: `scanned: false`
    - `partner: false` for all
    - `clickFacts` gives this run's link `{ clicks: 2, installs: 1 }`, and `partnerClicks` is a non-negative integer.
  - `create_and_update_link_validation`, with the exact codes listed above:
    - `"Bad"` gives `invalid_slug`;
    - a duplicate gives `slug_taken`;
    - `"shop"` gives `invalid_destination`;
    - `"myspace"` gives `invalid_channel`;
    - `""` and 81 characters give `invalid_label`;
    - archiving sets `archivedAt`, unarchiving clears it;
    - a `slug` in the update body changes nothing.
  - `prune_clicks_keeps_recent_ones`:
    - a click backdated 400 days goes, one backdated 10 days stays;
    - the sign-up that named the old click keeps its `link_id`, with `click_id` NULL.
- [ ] **Step 5: Implement `repos/socialLinksRepo.js`. Run the DB test.**
  - Run: `node --env-file=.env --env-file=test.env --test tests/socialLinksRepoDb.test.js`
  - Expected: PASS.
- [ ] **Step 6: Write `tests/pruneLinkClicks.test.js`. Implement `jobs/pruneLinkClicks.js` and wire it.**
  - The test mocks `socialLinksRepo.pruneClicks` to return 7. `run()` must call it with 395 and return 7.
  - The job copies `pruneCatalogRuns.js`.
  - Run: `node --test tests/pruneLinkClicks.test.js`. Expected: PASS.
- [ ] **Step 7: Commit:** `feat(social): tracked links, clicks, installs, link sign-ups and the channel funnel`

### Task 3: Facebook groups and their post log (Priceback)

**Files:**
- Create: `backend/repos/socialGroupsRepo.js`
- Modify: `backend/lib/socialRules.js` (adds `daysBetween`, `toDecide`, `summarizeGroups`)
- Test: `backend/tests/socialRules.test.js` (more cases), `backend/tests/socialGroupsRepoDb.test.js`

**Interfaces.** Produces (`lib/socialRules.js`):
- `daysBetween(fromDay, toDay): number`, on `YYYY-MM-DD` strings.
- `toDecide({ status, oldestPendingMention }, today): { pendingSince } | null`.
  - Non-null only when the status is not `blocked` or `left`, and `daysBetween(oldestPendingMention, today) > 7`.
- `summarizeGroups(groups): { byStatus: { ok, watch, blocked, join_pending, left }, toDecide: { id, name, pendingSince }[] }`.
  - All five status keys are always present.
  - `toDecide` is sorted oldest `pendingSince` first, then by name.

Produces (`repos/socialGroupsRepo.js`). "Today" defaults to `adminDay(new Date().toISOString())` from `../shared/displayTime`, the Toronto day.
- `listGroups({ today } = {}) → GroupRow[]`, by name. The row:

  ```
  GroupRow = { id, name, url, province, members, membersOn, status, statusLabel, statusSince,
               linksAllowed, notes, posts: { published, pending, declined, removed }, lastPostOn,
               oldestPendingMention, toDecide, links: { id, slug, archived }[] }
  ```

  `oldestPendingMention` = `min(posted_on) FILTER (WHERE status = 'pending' AND mentions_priceback)`.
- `createGroup(fields)` and `updateGroup(id, fields)` → `{ ok: true, group } | { ok: false, code }`.
  - The fields: `{ name, url, province, members, status, linksAllowed, notes }`.
  - The codes:

    | Code | Refused when |
    |---|---|
    | `invalid_name` | not 1–120 characters after trim |
    | `invalid_url` | not null and not `https://…` within 300 characters |
    | `invalid_province` | not null and not a `provinces.code` |
    | `invalid_members` | not null and not an integer from 0 to 10,000,000 |
    | `invalid_status` | not one of the five statuses |
    | `invalid_links_allowed` | not true, false or null |
    | `invalid_notes` | longer than 500 characters |
    | `group_exists` | another group has the name, in any letter case |
    | `not_found` | update of an unknown id |

  - A status change sets `status_since` to today. A members change sets `members_on` to today. Otherwise both are left as they are.
- `listGroupPosts(groupId) → PostRow[]`, newest first. `PostRow = { id, groupId, postedOn, status, statusLabel, statusOn, mentionsPriceback, linkId, linkSlug }`.
- `addGroupPost(groupId, { postedOn, status, mentionsPriceback = true, linkId = null }, { today })`. The codes:
  - `not_found`: the group;
  - `invalid_date`: not `YYYY-MM-DD`, or after today;
  - `invalid_status`;
  - `link_not_found`.
- `updateGroupPost(postId, { status }, { today })`. It sets `status_on` to today. Codes: `invalid_status`, `not_found`.
- `summary({ today })` = `summarizeGroups(await listGroups({ today }))`.

- [ ] **Step 1: Add the failing rules cases to `tests/socialRules.test.js`.**

  ```js
  test("to_decide_counts_toronto_days", () => {
    assert.equal(daysBetween("2026-12-14", "2026-12-22"), 8);
    assert.deepEqual(toDecide({ status: "watch", oldestPendingMention: "2026-12-14" }, "2026-12-22"), { pendingSince: "2026-12-14" });
    assert.equal(toDecide({ status: "watch", oldestPendingMention: "2026-12-15" }, "2026-12-22"), null); // 7 days is not more than 7
    assert.equal(toDecide({ status: "blocked", oldestPendingMention: "2026-12-01" }, "2026-12-22"), null);
    assert.equal(toDecide({ status: "left", oldestPendingMention: "2026-12-01" }, "2026-12-22"), null);
    assert.equal(toDecide({ status: "ok", oldestPendingMention: null }, "2026-12-22"), null);
  });
  test("summarize_groups", ...) // byStatus has all five keys, zeros included; toDecide sorted by pendingSince, then name
  ```
- [ ] **Step 2: Run it to see it fail, implement, run it again.** Run: `node --test tests/socialRules.test.js`. Expected: FAIL, then PASS. Mutation-check `> 7` against `>= 7`.
- [ ] **Step 3: Write the failing DB test `tests/socialGroupsRepoDb.test.js`.**
  - `create_validation`:
    - the name is trimmed;
    - the upper-cased name gives `group_exists`;
    - `"gone"` gives `invalid_status`;
    - `"QC"` is accepted, `"XX"` gives `invalid_province`;
    - -1 gives `invalid_members`;
    - `"ftp://x"` gives `invalid_url`;
    - 501 characters gives `invalid_notes`.
  - `update_stamps_toronto_days`:
    - a status change gives `statusSince` = today;
    - the same status sent again keeps the old date;
    - a members change gives `membersOn` = today.
  - `posts_are_counted_on_read`:
    - three posts (published, pending, declined) give `posts` `{ published: 1, pending: 1, declined: 1, removed: 0 }`;
    - `lastPostOn` is the newest date;
    - a future `postedOn` gives `invalid_date`;
    - `"lost"` gives `invalid_status`;
    - after `updateGroupPost` to published, `statusOn` = today.
  - `to_decide_counts_toronto_days`. Let T = `adminDay(new Date().toISOString())`.
    - a pending post mentioning PriceBack, posted T−8: the group's `toDecide.pendingSince` = T−8, with `listGroups()` called without `today`;
    - the same at T−7 in a second group: null;
    - a third group at T−8 with `mentionsPriceback: false`: null.
- [ ] **Step 4: Implement `repos/socialGroupsRepo.js`. Run the DB test.**
  - Run: `node --env-file=.env --env-file=test.env --test tests/socialGroupsRepoDb.test.js`
  - Expected: PASS.
- [ ] **Step 5: Commit:** `feat(social): Facebook groups, their post log and the 7-day suggestion`

### Task 4: Routes for the website, the app and the desk (Priceback)

**Files:**
- Modify: `backend/server.js`. Next to `const _partnersRepo = …`, add `const _socialLinksRepo = USE_DB ? require("./repos/socialLinksRepo") : null;` and the same for `_socialGroupsRepo`. Put the route block directly after the `app.post("/api/partner-clicks", …)` handler.
- Test: `backend/tests/socialRoutesDb.test.js`. `tests/adminRoutesAreGuarded.test.js` must stay green with no edit; it finds the new admin routes by itself.

**Interfaces.** Consumes Tasks 2 and 3. Produces these HTTP routes:

| Route | Gate | Body | Answer |
|---|---|---|---|
| `POST /api/link-clicks` | `requireDb`; `creditRateLimited(req, res, "link-click", null, { max: 600, windowMs: 60000 })` | `{ slug, platform, referrerHost?, country?, visitor? }` | 200 `{ ok, clickId \| null, slug, channel, appDestination }`; 404 `{ error: "not_found", code: "LINK_NOT_FOUND" }` |
| `POST /api/link-installs` | `requireDb`; limit `"link-install"` `{ max: 120, windowMs: 60000 }` | `{ slug, clickId }` | 200 `{ ok: true, recorded }`; 400 `INVALID_INSTALL` when the slug or uuid is malformed |
| `POST /api/me/acquisition` | `requireAuth, requireDb`; `creditRateLimited(req, res, "acquisition")` | `{ slug, clickId? }` | 200 `{ ok: true, recorded }`; 404 `LINK_NOT_FOUND`; 409 `ACCOUNT_SETUP_COMPLETE`; 403 `DELETED_USER` |
| `GET /api/admin/social/overview` | desk gate | `?sinceHours&sinceDays` | `{ ok, channels: FunnelRow[], total, groups: { byStatus, toDecide }, links: { active, archived } }` |
| `GET /api/admin/social/links` | desk gate | same window | `{ ok, links: (LinkRow & { clicks, installs, signups, firstScan, paid })[] }`. Live links first, then channel order, then slug |
| `POST /api/admin/social/links` | desk gate | `{ slug, channel, label, groupId?, appDestination? }` | 201 `{ ok, link }` |
| `PATCH /api/admin/social/links/:id` | desk gate | `{ label?, groupId?, appDestination?, archived? }` | `{ ok, link }` |
| `GET /api/admin/social/groups` | desk gate | none | `{ ok, groups: GroupRow[] }` |
| `POST /api/admin/social/groups`, `PATCH /api/admin/social/groups/:id` | desk gate | group fields | 201 / 200 `{ ok, group }` |
| `GET /api/admin/social/groups/:id/posts`, `POST …/posts` | desk gate | post fields | `{ ok, posts }` / 201 `{ ok, post }` |
| `PATCH /api/admin/social/group-posts/:id` | desk gate | `{ status }` | `{ ok, post }` |

How the routes behave:
- **`/api/link-clicks`.** The slug goes through `normalizeSlug`; a bad one answers like an unknown slug, with 404. A visitor repeat is detected with `checkCreditRateLimit(\`link-click-seen:${slug}:${visitor}\`, { max: 1, windowMs: 24 * 3600 * 1000 })` and answers `linkInfo` with `clickId: null`. This is the partner-click code with "link" for "partner".
- **`/api/me/acquisition`.** It first calls `_usersRepo.upsertFromOAuth(req.user, { deferTrialCredits: _defersTrialCredits(req) })`, as `/api/me/referral/redeem` does.
- **Overview.** It reads the window with `adminWindow.windowHours(req.query)` and `excludeSubs` with `await _dashboardLeftOutSubs().catch(() => [])`. Then:
  - `aggregateFunnel({ channels: await channels(), accounts: await accountFacts(...), clicks: await clickFacts(...) })`;
  - the groups part from `_socialGroupsRepo.summary()`;
  - the links part from `listLinks()`.
- **Errors.** Repo codes map to HTTP like this:
  - `not_found` → 404;
  - `slug_taken`, `group_exists`, `account_setup_complete` → 409;
  - `deleted_user` → 403;
  - any other code → 400.

  The body is `{ error: code, code: CODE, message }`, with these messages:

  | Code | Message |
  |---|---|
  | `invalid_slug` | A link name is 3 to 40 characters: small letters, digits, - and _. |
  | `invalid_channel` | Pick a channel. |
  | `invalid_label` | A description of 1 to 80 characters is required. |
  | `invalid_destination` | Pick a screen of the app, or none. |
  | `group_not_found` | That group does not exist. |
  | `slug_taken` | A link already has that name. |
  | `invalid_name` | A group name of 1 to 120 characters is required. |
  | `invalid_url` | The group's address must start with https://. |
  | `invalid_province` | Pick a province. |
  | `invalid_members` | Members is a whole number. |
  | `invalid_status` | Pick a status. |
  | `invalid_links_allowed` | Links allowed is yes, no or unknown. |
  | `invalid_notes` | Notes are 500 characters at most. |
  | `group_exists` | A group already has that name. |
  | `invalid_date` | The post date is a day, not after today. |
  | `link_not_found` | That link does not exist. |
  | `not_found` | Not found. |
  | `account_setup_complete` | A link can only be recorded during sign-up. |
  | `deleted_user` | This account is closed. |

- **Missing tables.** A `42P01` on any social route answers 503 `{ error: "migration_pending", code: "MIGRATION_PENDING" }`.

- [ ] **Step 1: Write the failing route test `tests/socialRoutesDb.test.js`.** Copy the setup of `partnerRoutesDb.test.js`: the `verifyAuth` stub, `configService.getAdminSubs = () => [ADMIN]` and `qa-` subs.
  - `link_clicks_normalize_the_slug`: POST `slug: "QA-LNK-<RUN>-1/"` → 200, `slug` = the lower-case slug.
  - `link_clicks_count_a_visitor_once_a_day`: the same `visitor` twice gives `clickId` set, then null.
  - `link_clicks_unknown_is_link_not_found`: 404, `code: "LINK_NOT_FOUND"`.
  - `link_installs_mark_once`: `recorded` true, then false; `{}` gives 400 `INVALID_INSTALL`.
  - `acquisition_needs_a_session_and_writes_once`:
    - no `Authorization` → 401;
    - then 200 `recorded: true`, then `recorded: false`;
    - with a postal code set → 409 `ACCOUNT_SETUP_COMPLETE`;
    - an unknown slug → 404.
  - `social_desk_refuses_a_shopper`: each `GET /api/admin/social/*` route as a non-admin → 403 `ADMIN_ONLY`.
  - `social_desk_links_and_groups_round_trip`:
    - create a link → 201;
    - the duplicate → 409, `message: "A link already has that name."`;
    - the list shows it with five numbers;
    - PATCH `archived: true` sets `archivedAt`;
    - create a group → 201;
    - PATCH `status: "blocked"` sets `statusSince` = today;
    - add a post → 201;
    - the post list holds it.
  - `social_overview_shape`:
    - `channels.map(r => r.key)` deep-equals `["instagram","facebook_page","facebook_group","tiktok","youtube","meta_ads","poster","website","other","partner","invite","none"]`;
    - every `total` value is a number;
    - `groups.byStatus` has the five keys;
    - `groups.toDecide` holds this run's group whose pending mention is 8 days old.
- [ ] **Step 2: Run it to see it fail.**
  - Run: `node --env-file=.env --env-file=test.env --test tests/socialRoutesDb.test.js tests/adminRoutesAreGuarded.test.js`
  - Expected: FAIL with 404s; the guard test passes.
- [ ] **Step 3: Implement the routes. Run step 2 again.** Expected: PASS, both files.
- [ ] **Step 4: Commit:** `feat(api): link clicks, installs, acquisition and the social desk routes`

### Task 5: Ship the backend and fill production (Priceback)

**Files:**
- Modify: `backend/tests/migrationJournalLedger.test.js` (pin 0099)
- Production data, no file: 15 groups and 9 links.

- [ ] **Step 1: Run the full suite, alone.**
  - Run, from `backend/`: `npx --yes c8@12.0.0 node scripts/run-suite.js`
  - Expected: 0 failures except the `owed` assertion naming `0099_social_links`. Coverage at least 1 % above every floor.
- [ ] **Step 2: Hash the migration.**
  - Run: `node -e "const c=require('crypto'),f=require('fs');console.log(c.createHash('sha256').update(f.readFileSync('db/migrations/0099_social_links.sql','utf8').replace(/\r\n/g,'\n')).digest('hex'))"`
- [ ] **Step 3: Apply 0099 on production.**
  - Run the file's text with Supabase `execute_sql` on `xjfrlzwonyaorwktnkpj`.
  - Check: the five tables exist, `link_channels` = 9, `social_group_statuses` = 5, `social_group_post_statuses` = 4.
  - Read the newest `drizzle.__drizzle_migrations` rows, then insert `(hash, created_at)` = (step 2, 1799300000000). Read it back.
- [ ] **Step 4: Pin the row.** Add `"0099_social_links": [1799300000000, "<first 12 hex>"]` with a dated comment. Run `node --test tests/migrationJournalLedger.test.js`. Expected: PASS.
- [ ] **Step 5: Commit, push and open the PR.**
  - Title: "Social media desk, phase 1: groups, tracked links, link sign-ups (migration 0099)".
  - The body states: what ships, the planning decisions, the regression risk (additive: new tables, routes and one retention line), the tests run, and that 0099 is applied on prod.
- [ ] **Step 6: Deploy check and merge.**
  - Run: `git -C ../pb-m1 fetch -q origin && git -C ../pb-m1 checkout -q --detach origin/main && (cd ../pb-m1 && npm run deploy:check -- --now)`
  - On two `safe` readings: `gh pr merge <n> --squash --delete-branch`.
- [ ] **Step 7: Check the deploy is live.**
  - `curl -s https://api.priceback.ca/health` until `commit` = the merge sha.
  - `curl -s -X POST https://api.priceback.ca/api/link-clicks -H 'content-type: application/json' -d '{"slug":"no-such-link","platform":"other"}'` → 404 `LINK_NOT_FOUND`. This proves the route without writing anything.
- [ ] **Step 8: Import the 15 groups on production.**
  - Build one `INSERT … SELECT … FROM (VALUES …)` from `priceback-hq` `origin/main:AI-HQ/records/FB_Group_Status.md`:

    | Column | Taken from |
    |---|---|
    | `name` | the Group column |
    | `status` | the Status column: "Blocked for PriceBack posts" → `blocked`, "Watch" → `watch`, "OK" → `ok`, "Join request pending" → `join_pending` |
    | `status_since` | the Since column, a leading `~` dropped |
    | `notes` | the Notes column as written |
    | `url`, `province`, `members`, `links_allowed` | left empty: nothing invented |

  - Guard each row with `WHERE NOT EXISTS (… lower(name) = lower(v.name))`.
  - Check: 15 rows; blocked 8, watch 4, ok 2, join_pending 1.
  - The group names never go into a public file.
- [ ] **Step 9: Create the nine links on production**, all channel `instagram`, with `ON CONFLICT (slug) DO NOTHING`:

  | Slug | Label |
  |---|---|
  | `ig_qc_drops` | QC · drops roundup, Quebec warehouses (2026-12-14) |
  | `ig_qc_tuto` | QC · tutorial carousel: price adjustment (2026-12-14) |
  | `ig_qc_value` | QC · value post about the receipt (2026-12-14) |
  | `ig_qc_reel` | QC · Reel variant (2026-12-14) |
  | `ig_qc_story` | QC · Stories: link sticker and poll (2026-12-14, 2026-12-21) |
  | `ig_qc_one` | QC · one-product post (2026-12-21) |
  | `ig_qc_q` | QC · question post (2026-12-21) |
  | `ig_qc_walk` | QC · walkthrough Reel (2026-12-21) |
  | `ig_on_q` | ON · question post, English (2026-12-21) |

  Check: 9 rows.

### Task 6: `priceback.ca/go/<slug>` and tracked `/app?s=` (Priceback-Website)

**Files:**
- Modify: `worker.js`
- Modify: `wrangler.jsonc` (add `"/go"` and `"/go/*"` to `run_worker_first`)
- Modify: `.assetsignore` (add `tests/`, so the tests are never served)
- Modify: `privacy-policy.html` and `privacy-fr.html`: one bullet right after "Partner links" / "Liens de partenaires" (wording below, once Maxim approves it); the "Last updated" / "Mise à jour le" line set to the merge day
- Create: `tests/worker.test.mjs`

**Interfaces:**
- Consumes: `POST https://api.priceback.ca/api/link-clicks` (Task 4).
- Produces: `GET /go/<slug>`, `GET /app?s=<slug>`.
- Reads the optional variable `env.APP_STORE_PROVIDER_TOKEN` (digits only). It is set later, in setup step 4.
- No new named exports: Cloudflare treats a module's named exports as entrypoints. Tests call `worker.fetch(request, env)`.

How the worker behaves:
- **Slug.** `/go/<raw>`: `decodeURIComponent`, trim, lowercase, one trailing `/` dropped, must match `^[a-z0-9_-]{3,40}$`.
- **Bots** (the existing `BOTS`): no API call, untracked answer.
- **API call.** It sends `{ slug, platform, referrerHost, country, visitor }`, the same fields as partner links:
  - `platform` from `partnerPlatform(ua)`;
  - `referrerHost` = the `utm_source` query value when present, else the `Referer` hostname;
  - `country` = `request.cf?.country`;
  - `visitor` from `visitorHash`.

  The timeout is 2.5 s. Only a 200 tracks. Any other answer or a failure is untracked.
- **Tracked answer.** A 302 with `Cache-Control: no-store` and `Vary: User-Agent, Accept-Language`:

  | Visitor | Location |
  |---|---|
  | Android | `PLAY_STORE + "&referrer=" + encodeURIComponent("utm_source=<channel>&utm_medium=social&utm_campaign=<slug>&pb_sl=<slug>" + (clickId ? "&pb_click=<id>" : "") + (appDestination ? "&pb_link=<dest>" : ""))` |
  | iPhone, iPad, iPod | `APP_STORE + "?pt=<token>&ct=<slug>&mt=8"` when the token is set, else `APP_STORE` |
  | Macintosh | the existing touch chooser page |
  | anything else | the home page (`/` or `/index-fr`, by Accept-Language) with `utm_source=<channel>&utm_medium=social&utm_campaign=<slug>` |

- **Untracked `/go/…`.** Exactly today's `/app` answer, with no source.
- **`/app?s=<v>`.** When `v` is a valid slug and the visitor is not a bot, ask the API. If found, give the tracked answer; otherwise today's `/app` answer, byte for byte (`cleanSource` unchanged). Refactor the platform switch of `appDownload` into one helper that both routes share.
- **Log line:** `{ event: "go_link", slug, platform, tracked, click }`.

**Privacy bullets.** The wording is drafted below; Maxim approves it at plan review.
- EN: `<li><strong>Our links</strong> — when you open one of our own links (priceback.ca/go/… or priceback.ca/app?s=…), we count the click the same way: your device type (iPhone, Android or computer), the site you came from and your country. We do not store your IP address or any device identifier. On Android, the app can tell us once which of our links it was installed from, and your new account is linked to that link, so we know which posts bring new users.</li>`
- FR: `<li><strong>Nos liens</strong> — quand vous ouvrez l’un de nos propres liens (priceback.ca/go/… ou priceback.ca/app?s=…), nous comptons le clic de la même façon : votre type d’appareil (iPhone, Android ou ordinateur), le site d’où vous venez et votre pays. Nous ne conservons ni votre adresse IP ni aucun identifiant d’appareil. Sur Android, l’application peut nous indiquer une fois depuis lequel de nos liens elle a été installée, et votre nouveau compte est lié à ce lien, pour que nous sachions quelles publications amènent de nouveaux utilisateurs.</li>`

- [ ] **Step 1: Create the worktree.** `git -C Priceback-Website fetch -q origin && git -C Priceback-Website worktree add ../web-go -b feat/go-links origin/main`
- [ ] **Step 2: Write the characterization tests for today's `/app` and run them on the unchanged worker.**
  - By default, stub `globalThis.fetch` to answer 404 `{ code: "LINK_NOT_FOUND" }`. Restore it after each test.
  - `env = { ASSETS: { fetch: async () => new Response("asset") } }`. Requests carry `cf: { country: "CA" }` through `Object.defineProperty`.
  - The tests:
    - `app_android_poster_unchanged`: `/app?s=poster-1` with an Android UA → `PLAY_STORE + "&referrer=" + encodeURIComponent("utm_source=poster-1&utm_medium=qr")`.
    - `app_iphone_unchanged`: `APP_STORE`.
    - `app_desktop_home_with_utm_unchanged`: `https://priceback.ca/?utm_source=poster-1&utm_medium=qr`; with `Accept-Language: fr-CA`, `/index-fr?…`.
    - `app_mac_chooser_unchanged`: a 200 page whose HTML holds `navigator.maxTouchPoints > 1`.
    - `assets_untouched`: `/index.html` goes to `env.ASSETS.fetch`.
  - Run: `node --test tests/`. Expected: PASS.
- [ ] **Step 3: Write the failing `/go` tests.**
  - The stub answers 200 `{ ok: true, clickId: "11111111-2222-4333-8444-555555555555", slug: "ig_qc_drops", channel: "instagram", appDestination: null }` unless a test says otherwise.

  ```js
  test("go_android_carries_slug_and_click", ...)
  // Location referrer, decoded:
  //   "utm_source=instagram&utm_medium=social&utm_campaign=ig_qc_drops&pb_sl=ig_qc_drops&pb_click=11111111-2222-4333-8444-555555555555"
  // The stub got { slug: "ig_qc_drops", platform: "android", referrerHost: "l.instagram.com", country: "CA" }
  // and a 32-hex `visitor` (Referer: https://l.instagram.com/).

  test("go_android_opens_the_app_screen", ...)   // appDestination "scan" → the referrer ends "&pb_link=scan"
  test("go_repeat_visitor_has_no_click", ...)    // clickId null → no "pb_click"
  test("go_iphone_campaign_token", ...)          // env token "123456" → APP_STORE + "?pt=123456&ct=ig_qc_drops&mt=8"; no token → APP_STORE
  test("go_desktop_home_with_utm", ...)          // "https://priceback.ca/?utm_source=instagram&utm_medium=social&utm_campaign=ig_qc_drops"
  test("go_normalizes_the_slug", ...)            // /go/IG_QC_DROPS/?utm_source=ig → body slug "ig_qc_drops", referrerHost "ig"
  test("go_bots_redirect_without_a_click", ...)  // UA facebookexternalhit/1.1 → fetch never called; 302 to the home page
  test("go_unknown_or_unanswered_link_is_untracked", ...)
  // 404 LINK_NOT_FOUND, 404 { code: "NOT_FOUND" }, 500 and a rejected fetch:
  // each gives Android Location = PLAY_STORE exactly.
  test("app_tracked_slug", ...)                  // /app?s=ig_qc_drops, found → the tracked Android referrer (pb_sl present)
  test("security_headers_on_go", ...)            // Strict-Transport-Security, X-Content-Type-Options, X-Frame-Options, Referrer-Policy set
  ```
- [ ] **Step 4: Run them to see them fail.** Run: `node --test tests/`. Expected: the `/go` tests FAIL, every `app_*_unchanged` test PASSES.
- [ ] **Step 5: Implement the worker, `wrangler.jsonc` and `.assetsignore`.** Run `node --test tests/`. Expected: all PASS.
- [ ] **Step 6: Add the two privacy bullets and the date** (wording approved), commit, push and open the PR.
- [ ] **Step 7: Merge** after Task 5 is live and the wording is approved. Then check the live site:
  - Every `curl` below uses `-s -o /dev/null -w "%{http_code} %{redirect_url}\n"`.
  - **Bot, no write:** `-A "facebookexternalhit/1.1" https://priceback.ca/go/ig_qc_drops` → 302 to the home page.
  - **Tracked path:** create a prod link `test-go-check` (channel `other`, label "Live check of /go/ (date)") by SQL, then open it with an Android, an iPhone and a desktop UA. Check the referrer carries `pb_sl=test-go-check` and `pb_click`. Read its three `link_clicks` rows.
  - **Clean-up:** archive the test link (`UPDATE … SET archived_at = now()`). Report the three test clicks.

### Task 7: Desk rules and sample data (Priceback-Admin)

**Files:**
- Create: `src/lib/social.ts`
- Create: `src/lib/social.test.ts`
- Modify: `src/lib/demo.ts`

**Interfaces:**
- Consumes the backend answers of Task 4.
- Produces `src/lib/social.ts`. The types `FunnelRow`, `FunnelTotals`, `LinkRow` (with its five numbers), `GroupStatus`, `GroupRow`, `PostRow` and `SocialOverview` copy the server's fields exactly.

The constants:
- `LINK_CHANNELS`: the nine `{ key, label }` from Task 1, in that order.
- `APP_SCREENS`:

  ```
  [{ key: "", label: "None: the store" }, { key: "home", label: "Home" }, { key: "scan", label: "Scan" },
   { key: "receipts", label: "Receipts" }, { key: "deals", label: "Deals" },
   { key: "guarantee", label: "Price-drop guarantee" }, { key: "invite", label: "Invite friends" },
   { key: "plans", label: "Plans" }]
  ```
- `GROUP_STATUSES`: `ok` "OK" green, `watch` "Watch" amber, `blocked` "Blocked for PriceBack posts" red, `join_pending` "Join request pending" blue, `left` "Left" grey.
- `POST_STATUSES`: the four labels of Task 1.

The functions:
- `channelTone(r): Tone`: `"grey"` when `!r.clicks && !r.signups`, else `"green"`.
- `cell(n: number | null): string`: `"—"` for null, else `int(n)` from `lib/format`.
- `pct(part, whole): string`: `""` when `whole` is 0, else `${Math.round(part * 100 / whole)} %`.
- `notMeasured(kind, column): string | null`:
  - `partner` + `installs`: "Partner links do not report installs.";
  - `invite` + `clicks` or `installs`: "A friend invite has no link.";
  - `none` + `clicks` or `installs`: "No link was used.";
  - anything else: null.
- `signupNote(kind)`: `"Android only: an iPhone gives no link."` for `link`, else null.
- `linkUrl(slug)` = `https://priceback.ca/go/${slug}`.
- `linkBody(form)`, `groupForm(row?)`, `groupBody(form)` and `postBody(form, today)` return `{ body } | { error }`. The rules and messages are the server's (Task 4), and `slugError` uses the same text.
- `groupSections(groups)`: "To decide" first (groups with `toDecide`, oldest first), then each status in `GROUP_STATUSES` order without those groups, names A to Z. Empty sections are dropped.
- `socialTiles(o) → { fromLinks, fromLinksPaid, clicks, installs, partnerSignups, partnerPaid, share }`:
  - `fromLinks` and `fromLinksPaid` are the sums over rows whose `kind` is not `"none"`;
  - `share` = `pct(fromLinks, total.signups)`.
- `LINK_CSV_COLUMNS` with `linkCsvRows`, and `GROUP_CSV_COLUMNS` with `groupCsvRows`, for `toCsv`.

- [ ] **Step 1: Create the worktree.** `git -C Priceback-Admin fetch -q origin && git -C Priceback-Admin worktree add ../admin-social -b feat/social-desk origin/main`. Junction `node_modules`.
- [ ] **Step 2: Write the failing `src/lib/social.test.ts`.**

  ```ts
  it("tones a channel by what it brought", () => {
    expect(channelTone({ ...row, clicks: 0, signups: 0 })).toBe("grey");
    expect(channelTone({ ...row, clicks: null, signups: 0 })).toBe("grey");
    expect(channelTone({ ...row, clicks: 0, signups: 1 })).toBe("green");
  });
  it("says why a cell is empty", () => {
    expect(notMeasured("partner", "installs")).toBe("Partner links do not report installs.");
    expect(notMeasured("none", "clicks")).toBe("No link was used.");
    expect(notMeasured("link", "clicks")).toBeNull();
  });
  it("percent of nothing is blank", () => { expect(pct(1, 0)).toBe(""); expect(pct(1, 3)).toBe("33 %"); });
  it("checks a link before sending it", () => {
    expect(linkBody({ slug: " IG_QC_X ", channel: "instagram", label: "QC", groupId: "", appDestination: "" }).body)
      .toEqual({ slug: "ig_qc_x", channel: "instagram", label: "QC", groupId: null, appDestination: null });
    expect(linkBody({ ...EMPTY_LINK, slug: "a b" }).error).toBe("A link name is 3 to 40 characters: small letters, digits, - and _.");
  });
  it("puts the groups to decide on top", () => {
    // groups: A watch with toDecide 2026-12-10; B ok; C watch with toDecide 2026-12-01; D blocked
    // → section keys ["toDecide", "ok", "blocked"]; toDecide lines [C, A]
  });
  it("adds up the dashboard", () => {
    // overview fixture of the backend rules test
    // → { fromLinks: 4, fromLinksPaid: 3, clicks: 9, installs: 1, partnerSignups: 1, partnerPaid: 1, share: "80 %" }
  });
  // plus: groupBody (members "1,5" → error "Members is a whole number."; linksAllowed "" → null),
  //       postBody (date after today → "The post date is a day, not after today."), CSV rows.
  ```
- [ ] **Step 3: Run it to see it fail, implement, run it again.** Run: `npx vitest run src/lib/social.test.ts`. Expected: FAIL, then PASS. Mutation-check `channelTone` and `groupSections`.
- [ ] **Step 4: Add the demo fixtures.** In `demoAnswer`, put `/api/admin/social/groups/<id>/posts` before `/api/admin/social/groups`, then `/api/admin/social/overview` and `/api/admin/social/links`. All names and numbers are invented ("Demo group: Laval deals"); no real group name appears.
- [ ] **Step 5: Commit:** `feat(social): desk rules and sample data`

### Task 8: Desk pages and menu (Priceback-Admin)

**Files:**
- Create: `src/pages/Social.tsx`, exporting `SocialDashboardPage`, `SocialChannelsPage` and `SocialGroupsPage`
- Modify: `src/lib/nav.ts`: a section after `general`:

  ```ts
  { key: "social", label: "Social media", items: [
    { key: "social", icon: "megaphone", label: "Social dashboard", sub: "What brings shoppers · links, partners, groups", path: "/social", ready: true },
    { key: "socialChannels", icon: "chart", label: "Channels and links", sub: "Sign-ups and payers per channel · tracked links", path: "/social-channels", ready: true },
    { key: "socialGroups", icon: "users", label: "Facebook groups", sub: "Status, posts, the 7-day rule", path: "/social-groups", ready: true },
  ] }
  ```
- Modify: `src/App.tsx`: three lazy pages through `page(() => import("./pages/Social"), "<Name>")`, and their `PAGES` entries.

**Interfaces:**
- Consumes Task 7, plus `useApi`, `useRefresh`, `post`/`api`, `useUi`, `usePageTab`, `RunTable` (`CellText`, `StatusCell`, `DetailList`), `Tile`, `Drawer`, `PERIODS` and `periodQuery`, `toCsv` and `downloadCsv`.
- Every write refreshes with `refresh("/api/admin/social")`.

**Social dashboard (`/social`).**
- Period chips from `PERIODS` (30 days first), then a `.dash-grid` of `Tile cols={3}`, in this order:
  1. **Growth:** "Sign-ups from links and codes" (`fromLinks`, sub: `share` of all sign-ups); "Clicks on our links"; "Android installs from links".
  2. **Not set up yet, grey:** "iPhone downloads": "Needs the App Store Connect key (setup step 4)."; "Followers": "Needs the Meta token, the YouTube key and the TikTok app (phase 2)."
  3. **Money:** "Paying shoppers from links and codes"; "Meta ad spend", grey: "Needs the Meta token (phase 2)."
  4. **Partners:** "Partner sign-ups" (sub: paid).
  5. **Watch:** "To decide" (the count; its details list the groups and link to `/social-groups`).
  6. "Facebook groups" (counts per status as pills).
- A tile's measure links to `/social-channels` or `/social-groups`.

**Channels and links (`/social-channels`).**
- Tabs `channels` "Channels" and `links` "Tracked links", storage key `pb_admin_social_tab`. The period chips sit above the tabs.
- **Channels tab.**
  - A `RunTable` with columns Clicks, Android installs, Sign-ups, First scan, Paid. Each is `14%` wide and right-aligned.
  - A line per row:
    - name = `label`, sub = `signupNote(kind)`, rail = `channelTone`;
    - "—" carries `notMeasured` as its `title`;
    - First scan and Paid show the count, with the rate of its sign-ups as `CellText` sub.
  - The last group is "All sign-ups", with `total`.
  - The muted note: "Each shopper counts once: partner code, then link, then friend invite. First scan: a receipt kept in the app. Paid: a subscription or a credit pack. Left-out accounts are not counted, as on the Activity dashboard."
- **Tracked links tab.**
  - The toolbar holds "New link" (opens a `Drawer` with `LinkForm`) and "CSV".
  - Groups follow `LINK_CHANNELS` order, then "Archived".
  - A line per link:
    - name = slug, sub = label (· its group's name);
    - the five numbers;
    - action "Copy": `navigator.clipboard.writeText(linkUrl(slug))`, then the toast "Copied priceback.ca/go/<slug>."
  - Its detail: a `DetailList` (Link, Channel, Opens in the app, Facebook group, Created, Archived), plus "Edit" and "Archive" / "Unarchive".
  - "Archive" asks first: title "Archive <slug>?", body "Clicks on it stop being counted. The link still opens the store.", label "Archive".

**Facebook groups (`/social-groups`).**
- The toolbar holds "Add a group" (a `Drawer` with `GroupForm`) and "CSV". The muted note: "The 7-day rule is a suggestion here, never applied by itself: a post mentioning PriceBack pending for more than 7 days."
- A `RunTable` built from `groupSections`, with columns Province `8%`, Members `12%`, Links `10%`, Last post `12%`, Posts `22%` ("1 published · 2 pending · 0 declined").
- A line per group:
  - rail = its status tone, with the status pill;
  - the action: in "To decide", "Mark blocked", which PATCHes `status: "blocked"`, asks nothing and toasts "<name> is marked blocked."; elsewhere, "Log a post" (a `Drawer` with `PostForm`, today by default, "Mentions PriceBack" ticked).
- Its detail: a `DetailList` (Address, Status since, Members on, Links allowed, Notes) and "Edit". The post list is read on open from `/api/admin/social/groups/<id>/posts`, with a status choice per post; a change PATCHes `/api/admin/social/group-posts/<id>`. Then the group's links.

- [ ] **Step 1: Write the pages, the menu section and the routes.**
- [ ] **Step 2: Typecheck, test and build.** Run: `npm run typecheck && npm test && npm run build`. Expected: no type error, all tests pass, build OK.
- [ ] **Step 3: Check the layout in demo mode.**
  - Run `npm run dev`. Open `http://localhost:5173/social?demo`, `/social-channels?demo` and `/social-groups?demo`.
  - Check: the tiles have one size; the lines carry their action; "To decide" is on top; "—" cells carry their tip; the forms show the server's messages.
- [ ] **Step 4: Commit, push and open the PR:** `feat(social): Social media section: dashboard, channels and links, Facebook groups`

### Task 9: Ship the desk (Priceback-Admin)

- [ ] **Step 1: Merge.** After Task 5 is live: `gh pr merge <n> --squash --delete-branch`.
- [ ] **Step 2: Deploy from fresh main.** `git fetch -q origin && git checkout -q --detach origin/main && npm run deploy`. Expected: wrangler prints the deployed version.
- [ ] **Step 3: Check the live pages, reading only.**
  - In Maxim's signed-in browser, open admin.priceback.ca at `/social`, `/social-channels` and `/social-groups`.
  - Check: 15 groups (blocked 8, watch 4, ok 2, join pending 1); 9 Instagram links plus the archived check link; channel rows summing to the period's sign-ups.
  - A blank first load is the known Cloudflare propagation: reload once.

### Task 10: Docs, the HQ pointer, memory

**Files:**
- Create: `Technical/Social_Tracked_Links.md`. It covers:
  - the flow;
  - the three public routes with their bodies and answers;
  - the referrer keys `pb_sl`, `pb_click` and `pb_link`;
  - Apple's `pt` and `ct`;
  - the counting rule, the privacy terms and the retention;
  - how to make a link.
- Modify: `Technical/database_design.md` (the three lookups, and a "Social media (migration 0099)" section with the five tables)
- Modify: `Roadmap/Social_Media_Desk.md` (status: phase 1 live on its date, plus the planning decisions)
- Modify: `Roadmap/Admin_Web_Desk.md` (the new section, where pages are listed)
- Modify: `Operations/Task_Log.md` (the entry's status and PR numbers)
- Modify: `priceback-hq` `AI-HQ/records/FB_Group_Status.md` on branch `docs/fb-groups-on-desk`. The rules stay. The table is replaced by: "Kept on the admin desk since 2026-12-22: admin.priceback.ca/social-groups (imported from this table; the post log starts there)."
- Memory:
  - correct `ig-publishing-needs-public-asset-url.md`: social-media-manager is PUBLIC;
  - add `social-media-desk.md`: Maxim's decisions (links only, each shopper once, 7-day suggestion, comments after 1 h from 08:00 to 22:00), the phase status and where each part lives;
  - add one line for it in `MEMORY.md`.

- [ ] **Step 1: Write the docs, commit and push. Open the PRs and merge them**, docs and HQ, squash, branches deleted.
- [ ] **Step 2: Update the memory files.**
- [ ] **Step 3: Remove the worktrees.** For each, unlink `node_modules` first, delete the `.env` link, then `git worktree remove`.
