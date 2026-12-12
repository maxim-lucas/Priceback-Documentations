---
name: pricing-change-proposal
description: Prepare a PriceBack proposal to change a price, plan, credit amount, referral reward, trial, promo or paywall offer, with evidence, projected impact, risks and store-policy checks, ending in an owner decision. Use whenever someone wants to change what users pay or get.
---

# Pricing / offer change proposal (director-revenue)

These are always owner decisions (`AI-HQ/03-Approval_And_Escalation.md` §2.3). The skill produces the decision.

1. **Current state** with sources: price, plan, credits, reward (`01-Company_Facts.md`, `subscription_plans`,
   `credit_packs`, `app_config`; remember `app_config` outranks code defaults).
2. **Problem and evidence**: which KPI is off and by how much (K5/K7/K8, cohorts).
3. **Options (2–3)**, each with: what changes, projected effect (a range, labelled estimate, with its reasoning), cost
   (credits = money), and who it affects (existing subscribers? grandfathering?).
4. **Checks**: Apple 3.1.2(c) (no free-period words; annual = a discount from the live price), store price tiers by
   storefront, the commission-charged-once mechanics, i18n EN/FR, a Bill 96 FR version for Quebec.
5. **Measurement**: success metric, holdout or before/after window, stop rule.
6. File it with `hq-decision-request` [🟡 rule], marked 💲 if it costs money. Default: no change.
