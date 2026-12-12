---
name: finance-reconciliation
description: Monthly PriceBack finance pack: gross→net revenue from App Store Connect, Google Play and RevenueCat, reconciled against subscription_events and credit_ledger; refunds; costs by vendor; margin and cost per active user. Use at month start or for "revenue", "profit", "costs", "are we making money".
---

# Finance reconciliation (director-finance-bi)

1. **Revenue truth**: App Store Connect sales/payout reports, Google Play earnings, the RevenueCat overview. Use only
   sources ✅ in `AI-HQ/04-Connectors.md`. If missing, ask Maxim for the export (CSV) and label the gap. Never use
   analytics as revenue.
2. **DB side**: for the month, `subscription_events` by type (INITIAL_PURCHASE, RENEWAL, CANCELLATION, EXPIRATION,
   NON_RENEWING_PURCHASE) and `credit_ledger` `topup_purchase`/`refund`, with `is_sandbox = false`.
3. **Reconcile**: counts store vs DB per product. Explain every difference (timing, sandbox, refunds, webhook gaps).
4. **Costs**: Railway, Supabase, Resend, EAS, Google Vision OCR, domains, Apple/Google developer fees, tools, ads
   (Meta account `1116794840684638`). Source = the invoices. Unknown = "missing invoice".
5. **Pack**:

```
| line | amount CAD | source |
gross sales → store fees → refunds → net revenue → costs (by vendor) → operating result
active users (MAU) → cost per active user; paying subs → ARPPU
```

6. The free-tools-first check (03 §4): active subs vs the 50 review trigger; tools worth upgrading, with ROI.
7. Save to `AI-HQ/records/Reports/YYYY-MM_finance.md`. Payments, refunds and commitments → owner.
