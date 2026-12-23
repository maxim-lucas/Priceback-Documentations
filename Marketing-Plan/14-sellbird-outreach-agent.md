# Sellbird: the outreach agent (two campaigns)

**Status (2026-12-20):** configured, filled and checked, **not installed yet**: sender `marketing@priceback.ca`, postal
address set, warmup from 2026-12-20 (no cold email before 2027-01-03). Sellbird must run on Maxim's own PC
(it runs a loop every 30 minutes, a local dashboard, and uses the Claude sign-in and the mailbox sign-in, which open a
browser). A cloud Claude session can't host it. Files in this folder: [`sellbird/`](sellbird/).

Sellbird ([github.com/ethanplusai/sellbird](https://github.com/ethanplusai/sellbird), AGPL-3.0, Python 3.11+) finds
businesses, finds the person who decides, checks the email address, writes a short cold email sequence, sends it from
our mailbox and drafts the replies. It thinks through the Claude Code CLI on the Claude Pro/Max plan: no API key, no
per-token bill. It stays outside the PriceBack repo: it is a separate tool, not part of the app.

## 1. Two campaigns, two Sellbird homes

One Sellbird folder ("home") holds one sender, one product and one offer. PriceBack has two different pitches, so it
runs **two homes on one install**, each with its own database, mailbox, dashboard and agent link.

| Home | Who it emails | What they are to PriceBack | The offer | Goal |
|---|---|---|---|---|
| `partners` | Influencers and content creators, marketing partners, marketing / social / influencer agencies. **Only these three.** | **Not customers.** They market the app with their own code and take a commission ([partner programme](10-creator-and-agency-partner-program.md), partners.priceback.ca) | A partner code and portal access to try with one post | A reply |
| `business` | Businesses that restock at Costco and Costco Business Centre: restaurants, cafes, caterers, bakeries, daycares, convenience stores, food trucks | **Customers**: they would use and pay for PriceBack themselves | 75 free credits to scan this month's receipts | Start using it |

**Never emailed by Sellbird:** individual shoppers (our main paying customers: scans, drops, subscriptions). They are
reached in the app, on social and through partners. Cold email to consumers breaks CASL. Never retailers or Costco
either (`do_not_contact` holds costco.ca, costco.com, costcobusinesscentre.ca, priceback.ca).

## 2. You review everything before it goes out

Both homes ship with `require_approval: true`. **Every first email, every follow-up and every reply** Sellbird drafts
waits in the dashboard's **Outbox** until you click Approve; you can edit or reject it there. Nothing leaves without
your click until you turn autopilot on yourself (don't, at least for the first weeks). The agent in Claude can read,
draft and explain, but it can't approve or send: only your click in the dashboard does. `sellbird sending pause` stops
everything at once.

Before anything runs, the voice is set by two files per home, both here to read and edit:
- `sellbird.local.yaml`: the sender (Maxim, Founder, PriceBack), tone, product description, benefits, offer and the
  canned answers to objections;
- `skills/product_knowledge.md`: what every Sellbird agent knows about PriceBack, and the **PriceBack rules** below.

### Sample first emails (written by hand to show the bar, not Sellbird output)

Sellbird's own rules for email 1: no product name, no link, no list, one question, a lowercase subject of 2 to 5
words, no sign-off (it adds "Maxim"). At send time it adds the opt-out line and our postal address. The facts in these
samples are made up.

**partners, English** · subject: `your costco hauls`
> Hi Jess,
>
> Your Costco haul reels get a lot of price questions in the comments. Costco lowers prices after people buy, and most viewers never claim the difference.
>
> We built an app that tells shoppers when that happens, and we pay creators a commission on the shoppers they bring. Want the details and a code to try with one post?

**partners, French (Quebec)** · objet : `vos trouvailles costco`
> Bonjour Marie-Ève,
>
> Vos vidéos Costco reçoivent beaucoup de questions sur les prix. Costco baisse parfois un prix après l'achat, et peu de gens réclament la différence.
>
> Notre application avertit les clients quand ça arrive, et les créateurs touchent une commission sur chaque client amené. Voulez-vous les détails et un code à essayer ?

**business, English** · subject: `costco restock receipts`
> Hi Daniel,
>
> Your catering page says you restock at the Costco Business Centre in Mississauga. When Costco lowers a price within 30 days of a purchase, it refunds the difference, but only if someone notices.
>
> Our app watches every item on the receipt and says when to claim. Want 75 free credits to try it on this month's receipts?

**business, French (Quebec)** · objet : `reçus costco entreprise`
> Bonjour Sylvie,
>
> Votre site dit que vous achetez au Centre Entreprise Costco d'Anjou. Si Costco baisse un prix dans les 30 jours, il rembourse la différence, si quelqu'un le remarque.
>
> Notre application surveille chaque article du reçu et dit quand réclamer. Voulez-vous 75 crédits gratuits pour l'essayer sur vos reçus du mois ?

### PriceBack rules (in both `product_knowledge.md` files)
1. A recipient in Quebec (Quebec address, `.qc` domain or French website) gets French, Quebec style; everyone else
   English. Sellbird has no language setting, so this rule is how it's done. Check the first French drafts closely.
2. Never promise or estimate an amount: no "$X a month", no "guaranteed refund", no earnings figure for a partner.
3. PriceBack is independent and not affiliated with Costco.
4. Never "free months" / "free period": the welcome gift is credits.
5. Partners' posts are disclosed as paid (#ad, #sponsored / #pub, #commandité); never tie a reward to a rating or a follow.

## 3. Do NOT run `sellbird train`

Sellbird's usual first step reads a website and rewrites the product and targeting. It keeps the sender and
compliance settings, but it would rebuild both homes from priceback.ca, which speaks to individual shoppers, and turn
the affiliate pitch and the business pitch into a shopper pitch. Both homes are written by hand instead. If you change
the pitch, edit the two files.

## 4. Install on the PC (E:, since C: is full)

PowerShell, once:
```powershell
claude login
cd E:\StudioProjects
git clone https://github.com/ethanplusai/sellbird.git
cd sellbird
py -3.13 -m venv .venv
.venv\Scripts\activate
pip install -e .
```

Create the two homes and drop in our files (repeat with `business` in place of `partners`):
```powershell
$env:SELLBIRD_HOME = "E:\StudioProjects\sellbird-homes\partners"
mkdir $env:SELLBIRD_HOME
sellbird status          # first run creates the home (prompts, skills, data, .env.example)
copy E:\StudioProjects\Priceback-Documentations\Marketing-Plan\sellbird\partners\sellbird.local.yaml $env:SELLBIRD_HOME\
copy E:\StudioProjects\Priceback-Documentations\Marketing-Plan\sellbird\partners\skills\product_knowledge.md $env:SELLBIRD_HOME\skills\
copy $env:SELLBIRD_HOME\.env.example $env:SELLBIRD_HOME\.env
```
Every Sellbird command for a home runs with that home's `SELLBIRD_HOME` set. Its first run never overwrites a file
already there (checked).

Then, in each home:
1. **Already filled (2026-12-20)** in both `sellbird.local.yaml`: sender `marketing@priceback.ca`, postal address
   `PriceBack, 128 Crevasse Road, Orleans, ON K1W 0P9, Canada` (printed under every cold email, as CASL requires), warmup
   from 2026-12-20. Sellbird's own ramp, checked: 0 cold emails until 2027-01-02, 5 on 2027-01-03, 19 by 2027-01-10,
   then the cap of 20. Replies are never held.
2. **Mailbox: `marketing@priceback.ca`, Maxim's choice (2026-12-20), on the main domain.** Two consequences:
   - **Run one home at a time.** Both homes read the same inbox for replies, so two running homes would both pick up
     the same replies. Business runs first (Maxim, 2026-12-20); add a second mailbox (e.g. `partners@priceback.ca`) to run partners too.
   - **Spam complaints on cold email count against priceback.ca**, the domain the app's own email comes from (partner
     invites, account email). Keep volumes low, approve every email, and watch the bounce rate (sending pauses itself
     at 3%). SPF, DKIM and DMARC must be set on priceback.ca for this mailbox.
   - **It is a Zoho mailbox**, like `support@priceback.ca` (the app sends through Zoho, `backend/lib/supportMailer.js`),
     so both homes use Sellbird's `smtp` provider, not Gmail. In each home's `.env`:
     ```
     SMTP_HOST=smtp.zoho.com
     SMTP_PORT=465
     SMTP_USERNAME=marketing@priceback.ca
     SMTP_PASSWORD=<a Zoho app password for marketing@: Zoho Mail > Settings > Security > App Passwords>
     IMAP_HOST=imap.zoho.com
     IMAP_PORT=993
     ```
     Use the hosts Zoho shows in Zoho Mail > Settings > Mail Accounts (an organisation account may show `smtppro.zoho.com`
     and `imappro.zoho.com`, another data centre `smtp.zohocloud.ca`). Turn IMAP access on there too: Sellbird reads
     replies over IMAP. Port 465 is SSL, which Sellbird supports (`smtp_mail.py`).
   Warm it for 14 days first (TrulyInbox is the one Sellbird recommends).
3. **Address checker** (required: without one, every address is a guess and nothing is sent): `REOON_API_KEY` in
   `.env` (free, 600 a month).
4. **Search provider (required: the free source finds none of our targets).** Sellbird's free source, OpenStreetMap,
   only knows a fixed list of trades (roofers, plumbers, dentists, ...). Tested 2026-12-01: "Marketing Agency",
   "Influencer Marketing Agency", "Content Creator", "Restaurant", "Cafe", "Caterer", "Bakery", "Daycare",
   "Convenience Store", "Food Truck" all come back *not searchable*. Add one of:
   - `TINYFISH_API_KEY`: web search, free (500 searches an hour). Best for creators and agencies.
   - `SERPER_API_KEY`: Google search, 2,500 free searches.
   - `DATAFORSEO_LOGIN` / `DATAFORSEO_PASSWORD`: Google Maps listings, about $0.37 per 1,000 businesses, $1 free credit.
     Best for the business home (restaurants and the rest around each Business Centre).
   Then `sellbird discover --providers` to pick, and `sellbird discover`. Every paid search shows its price first.
5. **Compliance check**: Precleared is on in both homes (`sender_country: CA`): each new recipient is checked against
   CASL before the first email, 10 a day free, 25 with a free key (`sellbird precleared-key`).

## 5. Link it to Claude

**business first (Maxim, 2026-12-20).** The business home runs first, on `marketing@priceback.ca`. The partners home
is installed and configured but not started (no `sellbird run`, no dashboard) until it has its own mailbox, because
both homes would read the same inbox.

**business** (the standard link, named `sellbird`):
```powershell
$env:SELLBIRD_HOME = "E:\StudioProjects\sellbird-homes\business"
sellbird connect
```
It shows the line it adds to Claude Code, Claude desktop and Codex and asks once.

**partners, later**: `sellbird connect` always uses the name `sellbird`, so it would replace the business link. Add it
by hand under its own name instead. Git Bash:
```bash
claude mcp add-json --scope user sellbird-partners '{"command":"E:/StudioProjects/sellbird/.venv/Scripts/python.exe","args":["-P","-m","sellbird","mcp"],"env":{"SELLBIRD_HOME":"E:/StudioProjects/sellbird-homes/partners"}}'
```
Claude desktop: add the same entry under `"mcpServers"` in its `claude_desktop_config.json` as `"sellbird-partners"`,
then quit Claude desktop completely and reopen it. This is exactly the entry `sellbird connect` writes
(`server_entry()` in `sellbird/mcp_install.py`), with the partners home.

## 6. Run it

Business, now:
```powershell
$env:SELLBIRD_HOME = "E:\StudioProjects\sellbird-homes\business"
sellbird dashboard          # window 1: prints the private link to http://127.0.0.1:5555
sellbird run                # window 2, same SELLBIRD_HOME: the loop
```
In Claude: "What needs me?" Partners, once it has its own mailbox: the same two commands with the partners home, and
`sellbird dashboard --port 5556` so both dashboards can run together. Each home writes its dashboard address to its own
`data/dashboard.json`, so each link opens its own dashboard.

Limits set in both homes: 20 cold emails a day per home after warmup (5 a day at first, +2 a day), weekdays 9:00 to
17:00 in the recipient's time zone, quiet hours 21:00 to 08:00 Toronto, at most 40% of the Claude plan, LinkedIn off
(automating it breaks LinkedIn's terms).

## 7. What was checked (2026-12-01, Sellbird at its `main`, in a throwaway environment)

- Both `sellbird.local.yaml` files load with Sellbird's own `load_config`: sender, industries, cities, provider SMTP (Zoho),
  approval on, cold cap, send window, Precleared CA, do-not-contact list. No notice since the postal address was filled
  (2026-12-20); the warmup ramp gives 0 cold emails until 2027-01-02 and 5 on 2027-01-03.
- With the Zoho values in `.env` (a dummy password), `sellbird status` runs and Sellbird's SMTP client reads host, port
  465 and IMAP host as written (re-checked 2026-12-20).
- `sellbird status` runs in each home. Two homes on one install keep separate databases, and each home's agent link
  points at its own folder.
- The writer in each home loads that home's `product_knowledge.md`, PriceBack rules included. Sellbird's first run
  doesn't overwrite it.
- The four sample emails pass Sellbird's own draft checker (`email_style.style_problems`, email 1: 60 words at most). The
  first French drafts ran over and were shortened.
- The free OpenStreetMap source can't search any of our industries (above).
- Not checked here: sending, the Zoho sign-in, discovery results, real drafts. All need the PC, the Claude sign-in and
  the mailbox.

## 8. Costs

Claude: the existing plan (capped at 40%). Finding businesses: TinyFish free, or DataForSEO at about $0.37 per 1,000.
Reading their sites: $0. Checking addresses: Reoon free tier. Mailboxes: about $7 a month each on Google Workspace,
plus a sending domain. Warmup service: optional, paid.
