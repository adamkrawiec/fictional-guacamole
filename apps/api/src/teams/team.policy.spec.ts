import "../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { prisma } from "../db/prisma";
import { teamPolicy, teamScope } from "./team.policy";

const prefix = `team-policy-${Date.now()}`;
const actor = (id: string, role: "user" | "admin") => ({ id, role }) as AuthSession["user"];

const admin = actor(`${prefix}-admin`, "admin");
const manager = actor(`${prefix}-manager`, "user");
const member = actor(`${prefix}-member`, "user");
const team = { id: 1, managerId: manager.id };
const otherTeam = { id: 2, managerId: null };

describe("teamPolicy", () => {
  beforeAll(async () => {
    await prisma.user.create({
      data: { id: manager.id, name: "Manager", email: `${manager.id}@example.com` },
    });
    await prisma.team.create({ data: { name: prefix, managerId: manager.id } });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: prefix } });
    await prisma.user.deleteMany({ where: { id: manager.id } });
  });

  it("admins may list, see, create, update and delete any team", async () => {
    expect(await teamPolicy.index(admin)).toBe(true);
    expect(await teamPolicy.show(admin, team)).toBe(true);
    expect(await teamPolicy.create(admin)).toBe(true);
    expect(await teamPolicy.update(admin, team)).toBe(true);
    expect(await teamPolicy.destroy(admin, team)).toBe(true);
  });

  it("users who manage no team may not list, see, create, update or delete teams", async () => {
    expect(await teamPolicy.index(member)).toBe(false);
    expect(await teamPolicy.show(member, team)).toBe(false);
    expect(await teamPolicy.create(member)).toBe(false);
    expect(await teamPolicy.update(member, team)).toBe(false);
    expect(await teamPolicy.destroy(member, team)).toBe(false);
  });

  it("managers may list teams and see only the ones they manage", async () => {
    expect(await teamPolicy.index(manager)).toBe(true);
    expect(await teamPolicy.show(manager, team)).toBe(true);
    expect(await teamPolicy.show(manager, otherTeam)).toBe(false);
  });

  it("managers may not create teams, nor update or delete their own", async () => {
    expect(await teamPolicy.create(manager)).toBe(false);
    expect(await teamPolicy.update(manager, team)).toBe(false);
    expect(await teamPolicy.destroy(manager, team)).toBe(false);
  });
});

describe("teamScope", () => {
  it("covers every team for an admin", async () => {
    expect(await teamScope(admin)).toEqual({});
  });

  it("covers only the teams they manage for a user", async () => {
    expect(await teamScope(manager)).toEqual({ managerId: manager.id });
  });
});
