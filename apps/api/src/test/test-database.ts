export function testDatabaseName(databaseUrl: string | undefined) {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set; add it to apps/api/.env.test or .env.test.local");
  }

  let name: string;
  try {
    name = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  } catch {
    throw new Error("DATABASE_URL is not a valid connection URL");
  }

  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to run tests against a non-test database: "${name}"`);
  }
  return name;
}
