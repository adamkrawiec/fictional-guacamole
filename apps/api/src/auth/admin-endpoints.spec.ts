import "../env";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../app";
import { prisma } from "../db/prisma";
import { auth, disabledAdminPaths } from "./auth";

const run = Date.now();
const adminEmail = `admin-endpoints-admin-${run}@example.com`;
const memberEmail = `admin-endpoints-member-${run}@example.com`;
const password = "correct-horse-battery";

describe("Better Auth admin endpoints", () => {
  let admin: ReturnType<typeof request.agent>;
  let memberId: string;

  beforeAll(async () => {
    await auth.api.createUser({
      body: {
        email: adminEmail,
        password,
        name: "Admin",
        role: "admin",
        data: { emailVerified: true },
      },
    });
    const { user } = await auth.api.createUser({
      body: { email: memberEmail, password, name: "Member", role: "user" },
    });
    memberId = user.id;
    admin = request.agent(app);
    await admin.post("/api/auth/sign-in/email").send({ email: adminEmail, password }).expect(200);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [adminEmail, memberEmail] } } });
  });

  it("covers every admin plugin route, including the dangerous ones", () => {
    expect(disabledAdminPaths).toEqual(
      expect.arrayContaining([
        "/admin/set-role",
        "/admin/create-user",
        "/admin/update-user",
        "/admin/remove-user",
        "/admin/ban-user",
        "/admin/set-user-password",
        "/admin/impersonate-user",
      ]),
    );
  });

  it.each(disabledAdminPaths)("returns 404 for %s, even to an admin", async (path) => {
    const res = await admin.post(`/api/auth${path}`).send({ userId: memberId });

    expect(res.status).toBe(404);
  });

  it("doesn't let an admin promote a user through set-role", async () => {
    await admin
      .post("/api/auth/admin/set-role")
      .send({ userId: memberId, role: "admin" })
      .expect(404);

    expect((await prisma.user.findUniqueOrThrow({ where: { id: memberId } })).role).toBe("user");
  });

  it("still lets the server create users and check permissions through auth.api", async () => {
    expect(await prisma.user.findUnique({ where: { id: memberId } })).not.toBeNull();

    const { success } = await auth.api.userHasPermission({
      body: { role: "admin", permissions: { user: ["list"] } },
    });
    expect(success).toBe(true);
  });
});
