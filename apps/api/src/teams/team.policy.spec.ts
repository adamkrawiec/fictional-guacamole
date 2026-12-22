import { describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { teamPolicy } from "./team.policy";

const actor = (id: string, role: "user" | "admin") => ({ id, role }) as AuthSession["user"];

const admin = actor("admin-1", "admin");
const member = actor("member-1", "user");
const team = { id: 1 };

describe("teamPolicy", () => {
  it("admins may list, see, create, update and delete any team", async () => {
    expect(await teamPolicy.index(admin)).toBe(true);
    expect(await teamPolicy.show(admin, team)).toBe(true);
    expect(await teamPolicy.create(admin)).toBe(true);
    expect(await teamPolicy.update(admin, team)).toBe(true);
    expect(await teamPolicy.destroy(admin, team)).toBe(true);
  });

  it("users may not list, see, create, update or delete teams", async () => {
    expect(await teamPolicy.index(member)).toBe(false);
    expect(await teamPolicy.show(member, team)).toBe(false);
    expect(await teamPolicy.create(member)).toBe(false);
    expect(await teamPolicy.update(member, team)).toBe(false);
    expect(await teamPolicy.destroy(member, team)).toBe(false);
  });
});
