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
const managerEmail = `${prefix}-manager@example.com`;
const outsiderEmail = `${prefix}-outsider@example.com`;
const password = "correct-horse-battery";

async function signedInAgent(email: string, role: "user" | "admin") {
  await auth.api.createUser({
    body: { email, password, name: role, role, data: { emailVerified: true } },
  });
  const agent = request.agent(app);
  await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200);
  return agent;
}

const adminActions = (id: number) => ({
  editPath: `/teams/${id}/edit`,
  destroyPath: `/api/teams/${id}`,
});

describe("teams router", () => {
  let admin: ReturnType<typeof request.agent>;
  let member: ReturnType<typeof request.agent>;

  let manager: ReturnType<typeof request.agent>;
  let outsider: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    admin = await signedInAgent(adminEmail, "admin");
    member = await signedInAgent(memberEmail, "user");
    manager = await signedInAgent(managerEmail, "user");
    outsider = await signedInAgent(outsiderEmail, "user");
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, memberEmail, managerEmail, outsiderEmail] } },
    });
  });

  describe("GET /api/teams", () => {
    it("rejects requests without a session with 401", async () => {
      await request(app).get("/api/teams").expect(401);
    });

    it("returns a user an empty list when they manage no team", async () => {
      const res = await outsider.get("/api/teams").expect(200);

      expect(res.body).toMatchObject({ teams: [], pagination: { totalCount: 0 } });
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
          manager: {
            id: manager.id,
            name: manager.name,
            showPath: `/users/${manager.id}`,
            displayRole: "manager",
          },
          url: `/teams/${managed.id}`,
          availableActions: adminActions(managed.id),
        },
        {
          id: unmanaged.id,
          name: unmanaged.name,
          manager: null,
          url: `/teams/${unmanaged.id}`,
          availableActions: adminActions(unmanaged.id),
        },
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

  describe("a manager", () => {
    const findUser = (email: string) => prisma.user.findUniqueOrThrow({ where: { email } });
    let own: { id: number; name: string };
    let others: { id: number; name: string };

    beforeAll(async () => {
      const [{ id: ownerId }, { id: otherId }] = await Promise.all([
        findUser(managerEmail),
        findUser(memberEmail),
      ]);
      own = await prisma.team.create({ data: { name: `${prefix}-own`, managerId: ownerId } });
      others = await prisma.team.create({ data: { name: `${prefix}-others`, managerId: otherId } });
    });

    it("lists only the teams they manage, without actions", async () => {
      const res = await manager.get("/api/teams").expect(200);

      expect(res.body.teams).toMatchObject([{ id: own.id, availableActions: {} }]);
      expect(res.body.pagination.totalCount).toBe(1);
    });

    it("sees their team", async () => {
      const res = await manager.get(`/api/teams/${own.id}`).expect(200);

      expect(res.body.team).toMatchObject({ id: own.id, name: own.name, availableActions: {} });
    });

    it("may not see another manager's team", async () => {
      await manager.get(`/api/teams/${others.id}`).expect(403);
    });

    it("may not change their team", async () => {
      await manager
        .patch(`/api/teams/${own.id}`)
        .send({ name: `${prefix}-own-changed` })
        .expect(403);

      expect(await prisma.team.findUnique({ where: { id: own.id } })).toEqual(own);
    });

    it("may not delete their team", async () => {
      await manager.delete(`/api/teams/${own.id}`).expect(403);

      expect(await prisma.team.findUnique({ where: { id: own.id } })).not.toBeNull();
    });
  });

  describe("GET /api/teams/:id", () => {
    const createTeam = (name: string, managerId: string | null = null) =>
      prisma.team.create({ data: { name: `${prefix}-${name}`, managerId } });

    it("rejects requests without a session with 401", async () => {
      const team = await createTeam("show-signed-out");

      await request(app).get(`/api/teams/${team.id}`).expect(401);
    });

    it("answers 403 to a user who doesn't manage the team", async () => {
      const team = await createTeam("show-member");

      await member.get(`/api/teams/${team.id}`).expect(403);
    });

    it("returns the team with its manager and url to an admin", async () => {
      const manager = await prisma.user.findUniqueOrThrow({ where: { email: memberEmail } });
      const team = await createTeam("show-managed", manager.id);

      const res = await admin.get(`/api/teams/${team.id}`).expect(200);

      expect(res.body).toEqual({
        team: {
          id: team.id,
          name: team.name,
          manager: {
            id: manager.id,
            name: manager.name,
            showPath: `/users/${manager.id}`,
            displayRole: "manager",
          },
          url: `/teams/${team.id}`,
          availableActions: adminActions(team.id),
        },
      });
    });

    it("returns a team without a manager", async () => {
      const team = await createTeam("show-unmanaged");

      const res = await admin.get(`/api/teams/${team.id}`).expect(200);

      expect(res.body).toEqual({
        team: {
          id: team.id,
          name: team.name,
          manager: null,
          url: `/teams/${team.id}`,
          availableActions: adminActions(team.id),
        },
      });
    });

    it.each(["999999999", "abc"])("answers 404 for id %s", async (id) => {
      const res = await admin.get(`/api/teams/${id}`).expect(404);

      expect(res.body.error).toBe("Team not found");
    });
  });

  describe("POST /api/teams", () => {
    it("rejects requests without a session with 401", async () => {
      await request(app)
        .post("/api/teams")
        .send({ name: `${prefix}-anonymous` })
        .expect(401);
    });

    it("answers 403 to a non-admin and creates nothing", async () => {
      const name = `${prefix}-forbidden`;

      await member.post("/api/teams").send({ name }).expect(403);

      expect(await prisma.team.count({ where: { name } })).toBe(0);
    });

    it("creates a team with a manager and returns it", async () => {
      const manager = await prisma.user.findUniqueOrThrow({ where: { email: memberEmail } });
      const name = `${prefix}-created`;

      const res = await admin
        .post("/api/teams")
        .send({ name: `  ${name}  `, managerId: manager.id })
        .expect(201);

      const team = await prisma.team.findUniqueOrThrow({ where: { name } });
      expect(team.managerId).toBe(manager.id);
      expect(res.body).toEqual({
        team: {
          id: team.id,
          name,
          manager: {
            id: manager.id,
            name: manager.name,
            showPath: `/users/${manager.id}`,
            displayRole: "manager",
          },
          url: `/teams/${team.id}`,
          availableActions: adminActions(team.id),
        },
      });
    });

    it("answers 400 with details for an invalid body", async () => {
      const res = await admin.post("/api/teams").send({ name: " " }).expect(400);

      expect(res.body).toEqual({
        error: '"name" is not allowed to be empty',
        details: [{ path: "name", message: '"name" is not allowed to be empty' }],
      });
    });

    it("answers 400 for a manager who doesn't exist", async () => {
      const res = await admin
        .post("/api/teams")
        .send({ name: `${prefix}-unknown-manager`, managerId: `${prefix}-nobody` })
        .expect(400);

      expect(res.body).toEqual({ error: "Manager not found" });
    });

    it("answers 409 for a name that is taken", async () => {
      const name = `${prefix}-taken`;
      await prisma.team.create({ data: { name } });

      const res = await admin.post("/api/teams").send({ name }).expect(409);

      expect(res.body).toEqual({ error: "A team with this name already exists" });
    });
  });

  describe("PATCH /api/teams/:id", () => {
    const findManager = () => prisma.user.findUniqueOrThrow({ where: { email: memberEmail } });
    const createTeam = (name: string, managerId: string | null = null) =>
      prisma.team.create({ data: { name: `${prefix}-${name}`, managerId } });
    const findTeam = (id: number) => prisma.team.findUniqueOrThrow({ where: { id } });

    it("rejects requests without a session with 401 and changes nothing", async () => {
      const team = await createTeam("update-signed-out");

      await request(app)
        .patch(`/api/teams/${team.id}`)
        .send({ name: `${prefix}-changed` })
        .expect(401);

      expect(await findTeam(team.id)).toEqual(team);
    });

    it("answers 403 to a non-admin and changes nothing", async () => {
      const team = await createTeam("update-member");

      await member
        .patch(`/api/teams/${team.id}`)
        .send({ name: `${prefix}-changed` })
        .expect(403);

      expect(await findTeam(team.id)).toEqual(team);
    });

    it("answers 403 to a non-admin who sends an invalid body", async () => {
      const team = await createTeam("update-member-invalid");

      await member.patch(`/api/teams/${team.id}`).send({}).expect(403);
    });

    it("changes the name and manager of only that team and returns it", async () => {
      const manager = await findManager();
      const team = await createTeam("update-both");
      const other = await createTeam("update-other");
      const name = `${prefix}-update-both-new`;

      const res = await admin
        .patch(`/api/teams/${team.id}`)
        .send({ name: `  ${name}  `, managerId: manager.id })
        .expect(200);

      expect(res.body).toEqual({
        team: {
          id: team.id,
          name,
          manager: {
            id: manager.id,
            name: manager.name,
            showPath: `/users/${manager.id}`,
            displayRole: "manager",
          },
          url: `/teams/${team.id}`,
          availableActions: adminActions(team.id),
        },
      });
      expect(await findTeam(team.id)).toMatchObject({ name, managerId: manager.id });
      expect(await findTeam(other.id)).toEqual(other);
    });

    it("keeps the manager when only the name is sent", async () => {
      const manager = await findManager();
      const team = await createTeam("update-name-only", manager.id);
      const name = `${prefix}-update-name-only-new`;

      const res = await admin.patch(`/api/teams/${team.id}`).send({ name }).expect(200);

      expect(res.body.team).toMatchObject({ name, manager: { id: manager.id } });
      expect(await findTeam(team.id)).toMatchObject({ name, managerId: manager.id });
    });

    it("clears the manager with null and keeps the name", async () => {
      const manager = await findManager();
      const team = await createTeam("update-clear-manager", manager.id);

      const res = await admin.patch(`/api/teams/${team.id}`).send({ managerId: null }).expect(200);

      expect(res.body.team).toMatchObject({ name: team.name, manager: null });
      expect(await findTeam(team.id)).toMatchObject({ name: team.name, managerId: null });
    });

    it("accepts the team's current name with a new manager", async () => {
      const manager = await findManager();
      const team = await createTeam("update-same-name");

      const res = await admin
        .patch(`/api/teams/${team.id}`)
        .send({ name: team.name, managerId: manager.id })
        .expect(200);

      expect(res.body.team).toMatchObject({ name: team.name, manager: { id: manager.id } });
    });

    it.each([
      [{}, "Send at least one of name, managerId"],
      [{ name: " " }, '"name" is not allowed to be empty'],
    ])("answers 400 for the body %j and changes nothing", async (body, error) => {
      const team = await createTeam(`update-invalid-${Object.keys(body).length}`);

      const res = await admin.patch(`/api/teams/${team.id}`).send(body).expect(400);

      expect(res.body.error).toBe(error);
      expect(await findTeam(team.id)).toEqual(team);
    });

    it("answers 400 for a manager who doesn't exist", async () => {
      const team = await createTeam("update-unknown-manager");

      const res = await admin
        .patch(`/api/teams/${team.id}`)
        .send({ managerId: `${prefix}-nobody` })
        .expect(400);

      expect(res.body).toEqual({ error: "Manager not found" });
      expect(await findTeam(team.id)).toEqual(team);
    });

    it("answers 409 for a name another team has", async () => {
      const other = await createTeam("update-taken");
      const team = await createTeam("update-wants-taken");

      const res = await admin.patch(`/api/teams/${team.id}`).send({ name: other.name }).expect(409);

      expect(res.body).toEqual({ error: "A team with this name already exists" });
      expect(await findTeam(team.id)).toEqual(team);
    });

    it.each(["999999999", "abc"])("answers 404 for id %s", async (id) => {
      const res = await admin
        .patch(`/api/teams/${id}`)
        .send({ name: `${prefix}-missing` })
        .expect(404);

      expect(res.body.error).toBe("Team not found");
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

    it("unmarks the manager once their last team is deleted", async () => {
      const { id } = await prisma.user.findUniqueOrThrow({ where: { email: outsiderEmail } });
      const createManaged = async (name: string) => {
        const res = await admin
          .post("/api/teams")
          .send({ name: `${prefix}-${name}`, managerId: id })
          .expect(201);
        return res.body.team.id as number;
      };
      const isManager = async () =>
        (await prisma.user.findUniqueOrThrow({ where: { id } })).manager;
      const first = await createManaged("flag-first");
      const second = await createManaged("flag-second");

      await admin.delete(`/api/teams/${first}`).expect(204);
      expect(await isManager()).toBe(true);

      await admin.delete(`/api/teams/${second}`).expect(204);
      expect(await isManager()).toBe(false);
    });

    it.each(["999999999", "abc"])("answers 404 for id %s", async (id) => {
      const res = await admin.delete(`/api/teams/${id}`).expect(404);

      expect(res.body.error).toBe("Team not found");
    });
  });
});
