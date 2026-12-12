export function e2eDatabaseName(databaseUrl: string | undefined) {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set; add it to apps/e2e/.env.e2e or .env.e2e.local");
  }

  let name: string;
  try {
    name = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  } catch {
    throw new Error("DATABASE_URL is not a valid connection URL");
  }

  if (!/^[a-z0-9_]+_e2e$/.test(name)) {
    throw new Error(`Refusing to run e2e tests against a non-e2e database: "${name}"`);
  }
  return name;
}
