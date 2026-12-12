# End-to-end tests

Playwright drives Chromium through the web app, against the built API and a real Postgres.

## Run locally

1. `docker compose up -d postgres` (from the repo root)
2. `pnpm --filter @guacamole/api build` - the e2e API runs `apps/api/dist`, so rebuild after API changes
3. `pnpm --filter @guacamole/e2e exec playwright install chromium` (once)
4. `pnpm --filter @guacamole/e2e e2e`

The tests use their own database, `guacamole_e2e` (set in `.env.e2e`; override it in `.env.e2e.local`). Its name must end in `_e2e`: the run refuses any other database before it starts. The global setup creates the database if it's missing, applies the migrations, empties every table and seeds a verified test user.

The API runs on port 8100 and the web app on 5180, so the tests never use your dev servers or dev database. Locally, a server already running on those ports is reused.

The script is called `e2e`, not `test`, so `pnpm -r test` and the commit hook don't run it.
