---

name: verify-changes
description: Run the same checks CI runs, for the apps that changed, plus the final UI checks, before committing. Use before a commit or PR, or when asked to run the checks or tests.
---

Check the local environment notes in CLAUDE.md first (Node version, pnpm version, `tsc -b`).

## 1. CI checks

Run the checks from `.github/workflows/test.yml`, only for the apps you touched:

- Always: `pnpm lint` (use `pnpm lint:fix` for formatting issues, then re-run).
- `apps/api`: needs Postgres - `docker compose up -d postgres` first. Then:
  - `pnpm --filter @guacamole/api db:generate`
  - `pnpm --filter @guacamole/api typecheck`
  - `pnpm --filter @guacamole/api test` (runs against the `_test` database; the global setup migrates and resets it)
- `apps/web`:
  - `pnpm --filter @guacamole/web test`
  - `pnpm --filter @guacamole/web build` (runs the typecheck first)
- `apps/web` with a new page or user-facing feature: check a Playwright scenario for it was added (see `frontend-work`), then run the e2e suite as `apps/e2e/README.md` describes (`pnpm --filter @guacamole/e2e e2e`). A missing scenario is a failure, not a skip.

## 2. Failures

- Fix failures and re-run.
- A failure that comes and goes: re-run the suite a few times to tell a flaky test from a real one, and name it in the report and the PR notes.
- If something still fails after three attempts, or fails for a reason outside the ticket (environment, flaky test, pre-existing failure on `main`), stop and report instead of pushing.

## 3. Final checks

- All input labels start with a capital letter.
- No typos.
- Every `img` has an `alt` attribute.

## 4. Report

Say what ran and what passed, with numbers (e.g. "223 tests, 3 runs"). If a step was skipped or failed, say so.
