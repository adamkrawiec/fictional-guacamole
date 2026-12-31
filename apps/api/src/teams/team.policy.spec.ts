import { describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { teamPolicy } from "./team.policy";

const actor = (id: string, role: "user" | "admin") => ({ id, role }) as AuthSession["user"];

const admin = actor("admin-1", "admin");
const member = actor("member-1", "user");
const team = { id: 1, managerId: "manager-1" };
const manager = actor("manager-1", "user");

describe("teamPolicy", () => {
  it("admins may list, see, create, update and delete any team", async () => {
    expect(await teamPolicy.indexAll(admin)).toBe(true);
    expect(await teamPolicy.show(admin, team)).toBe(true);
    expect(await teamPolicy.create(admin)).toBe(true);
    expect(await teamPolicy.update(admin, team)).toBe(true);
    expect(await teamPolicy.destroy(admin, team)).toBe(true);
  });

  it("users may not list, see, create, update or delete teams", async () => {
    expect(await teamPolicy.indexAll(member)).toBe(false);
    expect(await teamPolicy.show(member, team)).toBe(false);
    expect(await teamPolicy.create(member)).toBe(false);
    expect(await teamPolicy.update(member, team)).toBe(false);
    expect(await teamPolicy.destroy(member, team)).toBe(false);
  });

  it("lets any user open the list, which is scoped to what they may see", async () => {
    expect(await teamPolicy.index(member)).toBe(true);
  });

  it("lets a manager see the team they manage", async () => {
    expect(await teamPolicy.show(manager, team)).toBe(true);
  });

  it("does not let a manager list, create, update or delete teams", async () => {
    expect(await teamPolicy.indexAll(manager)).toBe(false);
    expect(await teamPolicy.create(manager)).toBe(false);
    expect(await teamPolicy.update(manager, team)).toBe(false);
    expect(await teamPolicy.destroy(manager, team)).toBe(false);
  });

  it("does not let a user see a team without a manager", async () => {
    expect(await teamPolicy.show(manager, { id: 2, managerId: null })).toBe(false);
  });
});
