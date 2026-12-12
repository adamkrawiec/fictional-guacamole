#!/bin/sh
# A separate database for the Playwright e2e tests (apps/e2e), so they never touch development or unit-test data.
# Runs only when the postgres-data volume is created for the first time; the e2e global setup also creates it if missing.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -c "CREATE DATABASE guacamole_e2e OWNER \"$POSTGRES_USER\";"
