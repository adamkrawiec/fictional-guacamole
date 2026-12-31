import "../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db/prisma";
import { parseUserFilters, userQuery } from "./user.query";

const run = Date.now();
const marker = `zebra${run}`;
const names = [
  `${marker.toUpperCase()} at the start`,
  `In the ${marker} middle`,
  `At the end ${marker}`,
  `No match ${run}`,
  `Literal 100%_${run}`,
];

describe("parseUserFilters", () => {
  it("trims the name and leaves out an empty one", () => {
    expect(parseUserFilters({ name: "  Ada  " })).toEqual({ ok: true, value: { name: "Ada" } });
    expect(parseUserFilters({ name: "   " })).toEqual({ ok: true, value: { name: undefined } });
    expect(parseUserFilters({})).toEqual({ ok: true, value: { name: undefined } });
  });

  it("rejects a name that isn't a single string", () => {
    expect(parseUserFilters({ name: ["a", "b"] })).toEqual({
      ok: false,
      error: '"name" must be a string',
    });
  });

  it("parses the limit", () => {
    expect(parseUserFilters({ limit: "10" })).toEqual({ ok: true, value: { limit: 10 } });
  });

  it.each(["0", "101", "abc"])("rejects a limit of %s", (limit) => {
    expect(parseUserFilters({ limit })).toMatchObject({ ok: false });
  });

  it("ignores other query params", () => {
    expect(parseUserFilters({ page: "2", name: "a" })).toEqual({ ok: true, value: { name: "a" } });
  });
});

describe("userQuery", () => {
  beforeAll(async () => {
    await prisma.user.createMany({
      data: names.map((name, i) => ({
        id: `user-query-${run}-${i}`,
        name,
        email: `user-query-${run}-${i}@example.com`,
      })),
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { startsWith: `user-query-${run}-` } } });
  });

  const namesOf = (users: { name: string }[]) => users.map(({ name }) => name);

  it("matches the name case-insensitively, at the start, middle or end, oldest first", async () => {
    expect(namesOf(await userQuery({ name: marker }).all())).toEqual([
      `${marker.toUpperCase()} at the start`,
      `In the ${marker} middle`,
      `At the end ${marker}`,
    ]);
  });

  it("returns only the oldest users up to the limit", async () => {
    expect(namesOf(await userQuery({ name: marker, limit: 2 }).all())).toEqual([
      `${marker.toUpperCase()} at the start`,
      `In the ${marker} middle`,
    ]);
  });

  it("treats % and _ as plain characters, not wildcards", async () => {
    expect(namesOf(await userQuery({ name: `%_${run}` }).all())).toEqual([`Literal 100%_${run}`]);
    expect(await userQuery({ name: `${run}%` }).all()).toEqual([]);
  });

  it("returns every user without a name", async () => {
    const all = await userQuery({}).all();

    expect(all.length).toBeGreaterThanOrEqual(names.length);
    expect(namesOf(all)).toEqual(expect.arrayContaining(names));
  });
});
