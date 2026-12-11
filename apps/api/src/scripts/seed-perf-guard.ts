const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function perfSeedDatabaseUrl(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV === "production") {
    throw new Error("Refusing to seed performance data in production");
  }

  const url = env.SEED_PERF_DATABASE_URL;
  if (!url) {
    throw new Error(
      "Set SEED_PERF_DATABASE_URL to a local scratch database, e.g. postgres://guac:guac@localhost:5433/guacamole_perf",
    );
  }

  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error("SEED_PERF_DATABASE_URL is not a valid connection URL");
  }

  if (!localHosts.has(host)) {
    throw new Error(`Refusing to seed a database that isn't local: "${host}"`);
  }
  return url;
}
