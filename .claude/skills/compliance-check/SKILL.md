---
name: compliance-check
description: Check any PriceBack external item (post, ad, email, push, store listing, reply, landing page) or a data practice against facts, CASL, Quebec's Charter of the French Language (Bill 96), Quebec Law 25 / PIPEDA, Apple/Google rules and brand rules. Returns pass / fix list. Use before anything is published or sent, and for the monthly audit.
---

# Compliance check (director-security-privacy)

A checklist, not legal advice. Never conclude "compliant". Conclude "passed these checks on DATE" or "fix: …".

## For an external item
| # | Check | Pass when |
|---|---|---|
| 1 | Facts | Every claim is in `AI-HQ/01-Company_Facts.md` or verified today; real screenshots only; no invented numbers, offers or testimonials |
| 2 | Money wording | No "cashback rates", no guaranteed amount back, no "free month(s)"/"FREE" in subscription context (Apple 3.1.2(c)) |
| 3 | French (Quebec audience) | A French version exists and is **at least as prominent**; Quebec French, `12,99 $` |
| 4 | CASL (email/SMS/DM marketing) | Consent on file, sender identified, working unsubscribe, suppression respected |
| 5 | Privacy | No personal data of any customer; UGC only with explicit consent; Gmail receipt data never leaves the device |
| 6 | Store rules | Permission explainers do not persuade (5.1.1(iv)); no misleading claims; Costco named factually, not as a partner |
| 7 | Brand | Name "PriceBack" (never "PriceBack Canada"); emerald/mint; `BrandMark` |
| 8 | Links | `priceback.ca/app?s=<source>` present and correct |

Output: `PASS` or `FIX:` + numbered fixes. Log it in the report of the department that asked.

## Monthly audit mode
Supabase security advisors (RLS on every exposed table), secrets scanning active and unmuted, open items in
`Security/Security_Roadmap.md`, privacy requests answered within 30 days, retention jobs running, and Law 25 basics
(a person responsible for privacy is named, an incident register is kept, privacy policy current). Save to
`AI-HQ/records/Reports/YYYY-MM-DD_compliance.md`.
