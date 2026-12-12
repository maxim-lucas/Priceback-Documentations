---
name: feature-opportunity
description: Turn a PriceBack product idea or signal into an evidence-backed opportunity brief and spec (problem, evidence, options, spec, acceptance, metrics, risks, decisions). Use when someone suggests a feature, asks "what should we build next", or a theme repeats in support, reviews or searches.
---

# Feature opportunity → spec (director-product-rnd)

1. **Problem**: who (QC/rest, new/returning, free/paid), what they try to do, where it fails.
2. **Evidence** (cite each): K3/K6/K9/K10 numbers, support themes, review themes, plan findings F1–F10. If there is no
   evidence, label it "hypothesis" and say how to test it cheaply.
3. **Check the backlog first**: is it already an item in `Roadmap/Growth_Stability_Agents_Plan_2026-12.md` (A/C/V/M/P/X)
   or `Roadmap/*`? If so, extend that item. Do not duplicate it.
4. **Options (2–3)**: smallest version first. Effort S/M/L, risk, whether it needs an app release (📱).
5. **Spec** for the chosen option: screens and states, EN + FR labels (QC French), data and API changes (additive),
   lab-lane flag if unfinished, analytics events needed (so the result can be measured).
6. **Acceptance criteria** and the **success metric** (KPI, target, measurement window, stop rule).
7. **Risks and rules**: Apple/Google review rules, the Costco parser untouched, business rules → owner.
8. Save to `Roadmap/<Feature_Name>.md` (docs PR). Business rules or releases → `hq-decision-request`. Hand off to
   Engineering (`safe-fix-pr`).
