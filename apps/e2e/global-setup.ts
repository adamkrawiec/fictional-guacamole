import { execFileSync } from "node:child_process";
import pg from "pg";
import { e2eDatabaseName } from "./support/e2e-database.ts";
import { apiDir, apiUrl, databaseUrl, webUrl } from "./support/e2e-env.ts";
import { testUser } from "./support/test-user.ts";

async function createDatabaseIfMissing() {
  const name = e2eDatabaseName(databaseUrl);
  const maintenanceUrl = new URL(databaseUrl);
  maintenanceUrl.pathname = "/postgres";
  const client = new pg.Client({ connectionString: maintenanceUrl.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (!rowCount) await client.query(`CREATE DATABASE "${name}"`);
  } finally {
    await client.end();
  }
}

function migrate() {
  execFileSync(`${apiDir}node_modules/.bin/prisma`, ["migrate", "deploy"], {
    cwd: apiDir,
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}

async function withDatabase<T>(run: (client: pg.Client) => Promise<T>) {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

async function emptyTables(client: pg.Client) {
  const { rows } = await client.query<{ table: string }>(
    `SELECT format('%I.%I', schemaname, tablename) AS table FROM pg_tables
     WHERE schemaname = current_schema() AND tablename <> '_prisma_migrations'`,
  );
  if (rows.length > 0) {
    await client.query(
      `TRUNCATE ${rows.map((row) => row.table).join(", ")} RESTART IDENTITY CASCADE`,
    );
  }
}

async function signUpTestUser() {
  const res = await fetch(`${apiUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: webUrl },
    body: JSON.stringify(testUser),
  });
  if (!res.ok) {
    throw new Error(`Signing up the e2e user failed: ${res.status} ${await res.text()}`);
  }
}

export default async function globalSetup() {
  await createDatabaseIfMissing();
  migrate();
  await withDatabase(emptyTables);
  await signUpTestUser();
  await withDatabase((client) =>
    client.query("UPDATE users SET email_verified = true WHERE email = $1", [testUser.email]),
  );
}
