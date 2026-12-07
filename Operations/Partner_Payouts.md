# Partner payouts (monthly run)

Since 2026-12-06 (Maxim). Partners are paid by **Interac e-Transfer from RBC** (PayEdge, or the business account's
bulk e-Transfer). Only an email or a mobile number is needed: **no bank account number is asked for or stored**.

Built in: Priceback #878 (migration 0084, server), Priceback-Partners #8 (payment details), Priceback-Admin #23
(payout run). Terms: `Marketing-Plan/20-partner-terms.md` §5 (monthly, from $25, smaller amounts carry over).

## What the partner does

partners.priceback.ca → **Payouts & account** → **Payment details**: paid as an individual or a business, legal
(and business) name, mailing address, e-Transfer email or mobile, GST/HST number if registered, and the box
"I confirm these details are mine and correct". Any later change clears the confirmation until they tick it again.
The overview reminds them while details are missing and money is earned.

## What Maxim does, once a month (around the 15th)

1. admin.priceback.ca → **Partner payouts**. The top panel shows who would be paid now (owed at least $25 with
   complete details) and who waits, with why (under the minimum, or which detail is missing).
2. Check the month (the month just ended), click **Make the run**. Amounts are frozen as they are then. One live
   run per month; a run with no payment can be cancelled and made again.
3. **Download CSV for PayEdge** and load it in RBC PayEdge (Payments → bulk / file upload). Columns: Payee name,
   Email, Mobile, Amount (CAD), Reference (`PB-<run>-<line>`), Memo. Map them to PayEdge's template the first time.
4. Approve and send the e-Transfers in PayEdge.
5. Back on the run, paste each confirmation number in **Bank reference** and click **Mark paid**. That records the
   payout (what the partner is owed falls to 0), shows it in their statement, and emails them (English + French).
   A refused or wrong e-Transfer: **Leave out** with the reason; nothing is recorded and the amount comes back
   next month.

An agency is paid for itself and its creators in one line (Partner Terms §13); marking it paid records a payout on
each creator's statement, noted "paid to <agency>".

## Tax (to confirm with the accountant)

The CRA asks for a T4A slip (box 048, fees for services) for more than $500 paid to one person in a calendar
year, due by the end of February. That needs a SIN or business number, which the portal does not collect yet:
add it (encrypted, asked only once someone passes $500) before the first partner reaches that amount.

## Where it lives

Tables `partner_payout_profiles`, `partner_payout_runs`, `partner_payout_run_items`, `partner_payouts.run_item_id`.
Rules: `backend/lib/partnerPayoutProfile.js` (fields, completeness, $25), `backend/lib/partnerPayoutRun.js` (who is
paid, agencies, CSV), `backend/lib/partnerPayoutEmail.js`. Repo: `backend/repos/partnerPayoutsRepo.js`.
