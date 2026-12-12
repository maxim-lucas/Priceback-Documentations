---
name: safe-fix-pr
description: PriceBack's safe change workflow for any code fix by an agent: Task_Log entry, branch off main, TDD, full local tests, coverage gate, regression-risk statement, Bugs_Common_Fixes entry, PR, squash-merge and deploy per the standing rules. Use before changing code in any PriceBack repo.
---

# Safe fix → PR (director-engineering-sre)

The repo's `CLAUDE.md` and Maxim's memory rules override this list wherever they differ.

1. Read `Priceback-Documentations/Operations/Task_Log.md`, then add an entry (ask / found / done / open).
2. `git fetch` and create a branch off `origin/main` (use a worktree if the checkout is dirty). Never commit on
   `main`, never touch `development`.
3. Write a failing test that reproduces the issue. Then fix it. Use `superpowers:test-driven-development` and
   `superpowers:systematic-debugging`.
4. Run the tests locally: backend (`npm test`, never two suites at once, `node --test` skips DB suites silently, so
   read `skipped`) and mobile Jest. Coverage ≥ floor + 1%. `npm run i18n:check` if labels changed.
5. Stop and ask before touching: the Costco parser or shared parsing, a business rule, a destructive migration, a
   release, or money.
6. A migration: additive, applied to dev, then prod (standing authorisation), then a schema fingerprint check, then
   regenerate `backend/db/deploy/schema.sql`. A data fix: back up first.
7. A production-class bug: add an entry in `Operations/Bugs_Common_Fixes.md` in the same docs PR.
8. Commit with the attribution lines. Open the PR with: summary, tests run (with output), **regression risk**.
   Squash-merge and delete the branch (standing rule). Web repos deploy to Cloudflare on merge.
9. Report the PR link and the risk in the department report.
