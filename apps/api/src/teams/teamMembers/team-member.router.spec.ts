import "../../env";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../../app";
import { auth } from "../../auth/auth";
import { prisma } from "../../db/prisma";

const run = Date.now();
const prefix = `team-member-router-${run}`;
const adminEmail = `${prefix}-admin@example.com`;
const memberEmail = `${prefix}-member@example.com`;
const managerEmail = `${prefix}-manager@example.com`;
const password = "correct-horse-battery";
const userIds = { zoe: `${prefix}-zoe`, ada: `${prefix}-ada`, bea: `${prefix}-bea` };

async function signedInAgent(email: string, role: "user" | "admin") {
  await auth.api.createUser({
    body: { email, password, name: role, role, data: { emailVerified: true } },
  });
  const agent = request.agent(app);
  await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200);
  return agent;
}

let teamCount = 0;
const createTeam = (memberIds: string[] = [], managerId: string | null = null) =>
  prisma.team.create({
    data: {
      name: `${prefix}-${++teamCount}`,
      managerId,
      members: { create: memberIds.map((userId) => ({ userId })) },
    },
  });
const memberIdsOf = async (teamId: number) =>
  (await prisma.teamMember.findMany({ where: { teamId }, orderBy: { userId: "asc" } })).map(
    ({ userId }) => userId,
  );

describe("team members router", () => {
  let admin: ReturnType<typeof request.agent>;
  let member: ReturnType<typeof request.agent>;
  let manager: ReturnType<typeof request.agent>;
  let managerId: string;

  beforeAll(async () => {
    admin = await signedInAgent(adminEmail, "admin");
    member = await signedInAgent(memberEmail, "user");
    manager = await signedInAgent(managerEmail, "user");
    managerId = (await prisma.user.findUniqueOrThrow({ where: { email: managerEmail } })).id;
    await prisma.user.createMany({
      data: [
        { id: userIds.zoe, name: "Zoe", email: `${userIds.zoe}@example.com` },
        { id: userIds.ada, name: "Ada", email: `${userIds.ada}@example.com` },
        { id: userIds.bea, name: "Bea", email: `${userIds.bea}@example.com` },
      ],
    });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { in: [adminEmail, memberEmail, managerEmail] } },
          { id: { startsWith: prefix } },
        ],
      },
    });
  });

  describe("GET /api/teams/:id/members", () => {
    it("rejects requests without a session with 401", async () => {
      const team = await createTeam();

      await request(app).get(`/api/teams/${team.id}/members`).expect(401);
    });

    it("answers 403 to a non-admin", async () => {
      const team = await createTeam([userIds.ada]);

      await member.get(`/api/teams/${team.id}/members`).expect(403);
    });

    it.each(["999999999", "abc"])("answers 404 for team id %s", async (id) => {
      const res = await admin.get(`/api/teams/${id}/members`).expect(404);

      expect(res.body).toEqual({ error: "Team not found" });
    });

    it("returns only the team's members, sorted by name, to an admin", async () => {
      const team = await createTeam([userIds.zoe, userIds.ada]);
      await createTeam([userIds.bea]);

      const res = await admin.get(`/api/teams/${team.id}/members`).expect(200);

      expect(res.body).toEqual({
        members: [
          { id: userIds.ada, name: "Ada" },
          { id: userIds.zoe, name: "Zoe" },
        ],
      });
    });

    it("returns the members of their own team to its manager", async () => {
      const team = await createTeam([userIds.ada], managerId);

      const res = await manager.get(`/api/teams/${team.id}/members`).expect(200);

      expect(res.body).toEqual({ members: [{ id: userIds.ada, name: "Ada" }] });
    });

    it("answers 403 to a manager of another team", async () => {
      await createTeam([], managerId);
      const team = await createTeam([userIds.ada]);

      await manager.get(`/api/teams/${team.id}/members`).expect(403);
    });

    it("returns an empty list for a team without members", async () => {
      const team = await createTeam();

      const res = await admin.get(`/api/teams/${team.id}/members`).expect(200);

      expect(res.body).toEqual({ members: [] });
    });
  });

  describe("POST /api/teams/:id/members", () => {
    it("rejects requests without a session with 401 and adds nothing", async () => {
      const team = await createTeam();

      await request(app)
        .post(`/api/teams/${team.id}/members`)
        .send({ userId: userIds.ada })
        .expect(401);

      expect(await memberIdsOf(team.id)).toEqual([]);
    });

    it("answers 403 to a non-admin and adds nothing", async () => {
      const team = await createTeam();

      await member.post(`/api/teams/${team.id}/members`).send({ userId: userIds.ada }).expect(403);

      expect(await memberIdsOf(team.id)).toEqual([]);
    });

    it("answers 403 to the team's own manager and adds nothing", async () => {
      const team = await createTeam([], managerId);

      await manager.post(`/api/teams/${team.id}/members`).send({ userId: userIds.ada }).expect(403);

      expect(await memberIdsOf(team.id)).toEqual([]);
    });

    it("answers 403 to a non-admin who sends an invalid body", async () => {
      const team = await createTeam();

      await member.post(`/api/teams/${team.id}/members`).send({}).expect(403);
    });

    it.each(["999999999", "abc"])("answers 404 for team id %s", async (id) => {
      const res = await admin
        .post(`/api/teams/${id}/members`)
        .send({ userId: userIds.ada })
        .expect(404);

      expect(res.body).toEqual({ error: "Team not found" });
    });

    it("adds the user to the team and returns them", async () => {
      const team = await createTeam();

      const res = await admin
        .post(`/api/teams/${team.id}/members`)
        .send({ userId: userIds.ada })
        .expect(201);

      expect(res.body).toEqual({ member: { id: userIds.ada, name: "Ada" } });
      expect(await memberIdsOf(team.id)).toEqual([userIds.ada]);
    });

    it("answers 400 with details for an invalid body", async () => {
      const team = await createTeam();

      const res = await admin
        .post(`/api/teams/${team.id}/members`)
        .send({ userId: " " })
        .expect(400);

      expect(res.body).toEqual({
        error: '"userId" is not allowed to be empty',
        details: [{ path: "userId", message: '"userId" is not allowed to be empty' }],
      });
    });

    it("answers 400 for a user who doesn't exist", async () => {
      const team = await createTeam();

      const res = await admin
        .post(`/api/teams/${team.id}/members`)
        .send({ userId: `${prefix}-nobody` })
        .expect(400);

      expect(res.body).toEqual({ error: "User not found" });
      expect(await memberIdsOf(team.id)).toEqual([]);
    });

    it("answers 409 for a user who is already a member", async () => {
      const team = await createTeam([userIds.ada]);

      const res = await admin
        .post(`/api/teams/${team.id}/members`)
        .send({ userId: userIds.ada })
        .expect(409);

      expect(res.body).toEqual({ error: "User is already a member of this team" });
    });
  });

  describe("DELETE /api/teams/:id/members/:userId", () => {
    it("rejects requests without a session with 401 and keeps the member", async () => {
      const team = await createTeam([userIds.ada]);

      await request(app).delete(`/api/teams/${team.id}/members/${userIds.ada}`).expect(401);

      expect(await memberIdsOf(team.id)).toEqual([userIds.ada]);
    });

    it("answers 403 to a non-admin and keeps the member", async () => {
      const team = await createTeam([userIds.ada]);

      await member.delete(`/api/teams/${team.id}/members/${userIds.ada}`).expect(403);

      expect(await memberIdsOf(team.id)).toEqual([userIds.ada]);
    });

    it.each(["999999999", "abc"])("answers 404 for team id %s", async (id) => {
      const res = await admin.delete(`/api/teams/${id}/members/${userIds.ada}`).expect(404);

      expect(res.body).toEqual({ error: "Team not found" });
    });

    it("answers 403 to the team's own manager and keeps the member", async () => {
      const team = await createTeam([userIds.ada], managerId);

      await manager.delete(`/api/teams/${team.id}/members/${userIds.ada}`).expect(403);

      expect(await memberIdsOf(team.id)).toEqual([userIds.ada]);
    });

    it("removes only that membership, and keeps the user", async () => {
      const team = await createTeam([userIds.ada, userIds.bea]);
      const other = await createTeam([userIds.ada]);

      const res = await admin.delete(`/api/teams/${team.id}/members/${userIds.ada}`).expect(204);

      expect(res.text).toBe("");
      expect(await memberIdsOf(team.id)).toEqual([userIds.bea]);
      expect(await memberIdsOf(other.id)).toEqual([userIds.ada]);
      expect(await prisma.user.findUnique({ where: { id: userIds.ada } })).not.toBeNull();
    });

    it("answers 404 for a user who is not a member", async () => {
      const team = await createTeam([userIds.bea]);

      const res = await admin.delete(`/api/teams/${team.id}/members/${userIds.ada}`).expect(404);

      expect(res.body).toEqual({ error: "User is not a member of this team" });
      expect(await memberIdsOf(team.id)).toEqual([userIds.bea]);
    });
  });
});
