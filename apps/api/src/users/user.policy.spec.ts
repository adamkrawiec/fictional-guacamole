import { describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import type { User } from "../generated/prisma/client";
import { userPolicy } from "./user.policy";

// Only id and role matter to the policy
const actor = (id: string, role: "user" | "admin") => ({ id, role }) as AuthSession["user"];
const target = (id: string, role: "user" | "admin" = "user") => ({ id, role }) as User;

const admin = actor("admin-1", "admin");
const member = actor("member-1", "user");

describe("userPolicy", () => {
  it("admins may list, create, and show, update and delete any non-admin user", async () => {
    expect(await userPolicy.index(admin)).toBe(true);
    expect(await userPolicy.create(admin)).toBe(true);
    expect(await userPolicy.show(admin, target("someone"))).toBe(true);
    expect(await userPolicy.update(admin, target("someone"))).toBe(true);
    expect(await userPolicy.destroy(admin, target("someone"))).toBe(true);
  });

  it("admins may show another admin, but not update or delete them", async () => {
    const otherAdmin = target("admin-2", "admin");

    expect(await userPolicy.show(admin, otherAdmin)).toBe(true);
    expect(await userPolicy.update(admin, otherAdmin)).toBe(false);
    expect(await userPolicy.destroy(admin, otherAdmin)).toBe(false);
  });

  it("admins may still show and update their own account", async () => {
    const self = target("admin-1", "admin");

    expect(await userPolicy.show(admin, self)).toBe(true);
    expect(await userPolicy.update(admin, self)).toBe(true);
  });

  it("users may show and update only their own account", async () => {
    expect(await userPolicy.show(member, target("member-1"))).toBe(true);
    expect(await userPolicy.update(member, target("member-1"))).toBe(true);

    expect(await userPolicy.show(member, target("someone"))).toBe(false);
    expect(await userPolicy.update(member, target("someone"))).toBe(false);
  });

  it("users may not list, create or delete users, not even themselves", async () => {
    expect(await userPolicy.index(member)).toBe(false);
    expect(await userPolicy.create(member)).toBe(false);
    expect(await userPolicy.destroy(member, target("member-1"))).toBe(false);
    expect(await userPolicy.destroy(member, target("someone"))).toBe(false);
  });
});
