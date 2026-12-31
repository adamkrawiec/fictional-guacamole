import "../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { prisma } from "../db/prisma";
import { teamQuery, visibleTeamFilters } from "./team.query";

const run = Date.now();
const prefix = `team-query-${run}`;
const managerId = `${prefix}-manager`;

describe("teamQuery", () => {
  beforeAll(async () => {
    await prisma.user.create({
      data: { id: managerId, name: "Manager", email: `${managerId}@example.com` },
    });
    await prisma.team.createMany({
      data: [
        { name: `${prefix}-third`, createdAt: new Date("1970-01-03") },
        { name: `${prefix}-first`, createdAt: new Date("1970-01-01"), managerId },
        { name: `${prefix}-second`, createdAt: new Date("1970-01-02") },
      ],
    });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({ where: { id: managerId } });
  });

  const names = (teams: { name: string }[]) => teams.map(({ name }) => name);

  it("returns the oldest teams first, one page at a time", async () => {
    const first = await teamQuery().page({ page: 1, pageSize: 2 });
    const second = await teamQuery().page({ page: 2, pageSize: 2 });

    expect(names(first.teams)).toEqual([`${prefix}-first`, `${prefix}-second`]);
    expect(names(second.teams)[0]).toBe(`${prefix}-third`);
  });

  it("counts every team, not only the ones on the page", async () => {
    const { teams, totalCount } = await teamQuery().page({ page: 1, pageSize: 1 });

    expect(teams).toHaveLength(1);
    expect(totalCount).toBeGreaterThanOrEqual(3);
  });

  it("returns and counts only the manager's teams", async () => {
    const { teams, totalCount } = await teamQuery({ managerId }).page({ page: 1, pageSize: 10 });

    expect(names(teams)).toEqual([`${prefix}-first`]);
    expect(totalCount).toBe(1);
  });

  it("tells whether any team matches", async () => {
    expect(await teamQuery({ managerId }).any()).toBe(true);
    expect(await teamQuery({ managerId: `${prefix}-nobody` }).any()).toBe(false);
  });

  it("includes only the manager's id and name, or null without a manager", async () => {
    const { teams } = await teamQuery().page({ page: 1, pageSize: 2 });

    expect(teams.map(({ manager }) => manager)).toEqual([
      { id: managerId, name: "Manager", role: "user" },
      null,
    ]);
  });
});

describe("visibleTeamFilters", () => {
  const viewer = (role: "user" | "admin") => ({ id: "viewer-1", role }) as AuthSession["user"];

  it("does not filter teams for an admin", async () => {
    expect(await visibleTeamFilters(viewer("admin"))).toEqual({});
  });

  it("limits a user to the teams they manage", async () => {
    expect(await visibleTeamFilters(viewer("user"))).toEqual({ managerId: "viewer-1" });
  });
});
