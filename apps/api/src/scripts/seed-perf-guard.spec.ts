import { describe, expect, it } from "vitest";
import { perfSeedDatabaseUrl } from "./seed-perf-guard";

const local = "postgres://guac:guac@localhost:5433/guacamole_perf";

describe("perfSeedDatabaseUrl", () => {
  it("returns a local SEED_PERF_DATABASE_URL", () => {
    expect(perfSeedDatabaseUrl({ SEED_PERF_DATABASE_URL: local })).toBe(local);
    for (const host of ["127.0.0.1", "[::1]"]) {
      const url = `postgres://guac:guac@${host}:5433/guacamole_perf`;
      expect(perfSeedDatabaseUrl({ SEED_PERF_DATABASE_URL: url })).toBe(url);
    }
  });

  it("refuses to run in production, even with a local URL", () => {
    expect(() =>
      perfSeedDatabaseUrl({ NODE_ENV: "production", SEED_PERF_DATABASE_URL: local }),
    ).toThrow("Refusing to seed performance data in production");
  });

  it("never falls back to DATABASE_URL", () => {
    expect(() => perfSeedDatabaseUrl({ DATABASE_URL: local })).toThrow(
      "Set SEED_PERF_DATABASE_URL",
    );
  });

  it("refuses a database that isn't local, without showing the password", () => {
    const remote = "postgres://guac:s3cret@db.abc123.eu-central-1.rds.amazonaws.com:5432/guacamole";
    expect(() => perfSeedDatabaseUrl({ SEED_PERF_DATABASE_URL: remote })).toThrow(
      `isn't local: "db.abc123.eu-central-1.rds.amazonaws.com"`,
    );
    expect(() => perfSeedDatabaseUrl({ SEED_PERF_DATABASE_URL: remote })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("s3cret") }),
    );
  });

  it("refuses a URL it can't read", () => {
    expect(() => perfSeedDatabaseUrl({ SEED_PERF_DATABASE_URL: "not a url" })).toThrow(
      "not a valid connection URL",
    );
  });
});
