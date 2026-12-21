import "../env";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../app";
import { auth } from "../auth/auth";
import { prisma } from "../db/prisma";

const run = Date.now();
const prefix = `team-router-${run}`;
const adminEmail = `${prefix}-admin@example.com`;
const memberEmail = `${prefix}-member@example.com`;
const password = "correct-horse-battery";

async function signedInAgent(email: string, role: "user" | "admin") {
  await auth.api.createUser({
    body: { email, password, name: role, role, data: { emailVerified: true } },
  });
  const agent = request.agent(app);
  await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200);
  return agent;
}

describe("teams router", () => {
  let admin: ReturnType<typeof request.agent>;
  let member: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    admin = await signedInAgent(adminEmail, "admin");
    member = await signedInAgent(memberEmail, "user");
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({ where: { email: { in: [adminEmail, memberEmail] } } });
  });

  describe("GET /api/teams", () => {
    it("rejects requests without a session with 401", async () => {
      await request(app).get("/api/teams").expect(401);
    });

    it("answers 403 to a non-admin", async () => {
      await member.get("/api/teams").expect(403);
    });

    it("returns a page of teams with their manager and url to an admin", async () => {
      const manager = await prisma.user.findUniqueOrThrow({ where: { email: memberEmail } });
      const managed = await prisma.team.create({
        data: {
          name: `${prefix}-managed`,
          managerId: manager.id,
          createdAt: new Date("1960-01-01"),
        },
      });
      const unmanaged = await prisma.team.create({
        data: { name: `${prefix}-unmanaged`, createdAt: new Date("1960-01-02") },
      });

      const res = await admin.get("/api/teams?page=1&pageSize=2").expect(200);

      expect(res.body.teams).toEqual([
        {
          id: managed.id,
          name: managed.name,
          manager: { id: manager.id, name: manager.name },
          url: `/teams/${managed.id}`,
        },
        { id: unmanaged.id, name: unmanaged.name, manager: null, url: `/teams/${unmanaged.id}` },
      ]);
      expect(res.body.pagination).toEqual({
        page: 1,
        pageSize: 2,
        totalCount: expect.any(Number),
        pageCount: Math.ceil(res.body.pagination.totalCount / 2),
      });
      expect(res.body.pagination.totalCount).toBeGreaterThanOrEqual(2);
    });

    it("answers 400 for invalid page params", async () => {
      const res = await admin.get("/api/teams?page=0").expect(400);

      expect(res.body.error).toBe('"page" must be greater than or equal to 1');
    });
  });

  describe("DELETE /api/teams/:id", () => {
    const createTeam = (name: string) =>
      prisma.team.create({ data: { name: `${prefix}-${name}` } });
    const findTeam = (id: number) => prisma.team.findUnique({ where: { id } });

    it("rejects requests without a session with 401 and keeps the team", async () => {
      const team = await createTeam("destroy-signed-out");

      await request(app).delete(`/api/teams/${team.id}`).expect(401);

      expect(await findTeam(team.id)).not.toBeNull();
    });

    it("answers 403 to a non-admin and keeps the team", async () => {
      const team = await createTeam("destroy-member");

      await member.delete(`/api/teams/${team.id}`).expect(403);

      expect(await findTeam(team.id)).not.toBeNull();
    });

    it("lets an admin delete only that team, and keeps its manager", async () => {
      const manager = await prisma.user.findUniqueOrThrow({ where: { email: memberEmail } });
      const team = await prisma.team.create({
        data: { name: `${prefix}-destroy-managed`, managerId: manager.id },
      });
      const other = await createTeam("destroy-other");

      const res = await admin.delete(`/api/teams/${team.id}`).expect(204);

      expect(res.text).toBe("");
      expect(await findTeam(team.id)).toBeNull();
      expect(await findTeam(other.id)).not.toBeNull();
      expect(await prisma.user.findUnique({ where: { id: manager.id } })).not.toBeNull();
    });

    it.each(["999999999", "abc"])("answers 404 for id %s", async (id) => {
      const res = await admin.delete(`/api/teams/${id}`).expect(404);

      expect(res.body.error).toBe("Team not found");
    });
  });
});
