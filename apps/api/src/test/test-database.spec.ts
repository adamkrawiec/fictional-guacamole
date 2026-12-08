import { describe, expect, it } from "vitest";
import { testDatabaseName } from "./test-database";

describe("testDatabaseName", () => {
  it("returns the name of a database ending in _test", () => {
    expect(testDatabaseName("postgres://guac:guac@localhost:5433/guacamole_test")).toBe(
      "guacamole_test",
    );
  });

  it("ignores _test in the user, password, host or query", () => {
    for (const url of [
      "postgres://app_test:pw@prod-host/guacamole",
      "postgres://guac:pw_test@prod-host/guacamole",
      "postgres://guac:pw@db_test.example.com/guacamole",
      "postgres://guac:pw@prod-host/guacamole?application_name=x_test",
    ]) {
      expect(() => testDatabaseName(url)).toThrow('non-test database: "guacamole"');
    }
  });

  it("never puts the password in the error", () => {
    expect(() => testDatabaseName("postgres://guac:s3cret@prod-host/guacamole")).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("s3cret") }),
    );
  });

  it("explains a missing or unreadable DATABASE_URL", () => {
    expect(() => testDatabaseName(undefined)).toThrow("DATABASE_URL is not set");
    expect(() => testDatabaseName("not a url")).toThrow("not a valid connection URL");
  });
});
