---
name: release-notes-bilingual
description: Write PriceBack release notes in English and Quebec French for the App Store / Google Play "What's new", plus the in-app announcement copy, from the actual merged changes since the last tag. Use when a version is being prepared or someone asks for release notes.
---

# Bilingual release notes (director-comms-crm)

1. Find the last release tag (`git -C Priceback describe --tags --abbrev=0`) and list the merged PRs since then
   (`git log <tag>..origin/main --merges --oneline`, or `gh pr list --state merged`).
2. Keep only what shoppers will notice. Skip internal refactors. Verify each item is actually in the build (not in
   the lab lane).
3. Write EN and FR-CA, ≤ 4 bullets each, plain words, benefit first. Store limits: App Store 4,000 chars; Play 500
   chars per language.
4. No free-period words, no guaranteed amounts, no unreleased features.
5. Output into the release folder or doc the release process uses (`Operations/Release_Tagging_And_Repo_Management.md`).
   The store submission itself is an owner action.
