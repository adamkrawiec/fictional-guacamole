import "../env";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../app";
import { auth } from "../auth/auth";
import { prisma } from "../db/prisma";
import type { Todo, User } from "../generated/prisma/client";
import { recordedEmailJobs } from "../queue/email-queue";

const password = "correct-horse-battery";
const adminEmail = `todo-admin-${Date.now()}@example.com`;

async function signedInAgent(email: string, role: "user" | "admin") {
  await auth.api.createUser({
    body: { email, password, name: role, role, data: { emailVerified: true } },
  });
  const agent = request.agent(app);
  await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200);
  return agent;
}

describe("todo.router", () => {
  let owner: User;
  let assigner: User;
  let todos: Todo[] = [];
  let admin: ReturnType<typeof request.agent>;
  let adminId: string;

  beforeAll(async () => {
    admin = await signedInAgent(adminEmail, "admin");
    adminId = (await prisma.user.findUniqueOrThrow({ where: { email: adminEmail } })).id;
    owner = await prisma.user.create({
      data: {
        id: `todo-spec-${Date.now()}`,
        name: "Todo Owner",
        email: `todo-spec-${Date.now()}@example.com`,
      },
    });
    assigner = await prisma.user.create({
      data: {
        id: `todo-spec-assigner-${Date.now()}`,
        name: "Todo Assigner",
        email: `todo-spec-assigner-${Date.now()}@example.com`,
      },
    });
    todos = await prisma.$transaction([
      prisma.todo.create({
        data: {
          title: "Buy groceries",
          userId: owner.id,
          assignerId: assigner.id,
          deadline: new Date("2099-12-01T12:00:00.000Z"),
        },
      }),
      prisma.todo.create({
        data: {
          title: "Walk the dog",
          done: true,
          deadline: new Date("2026-11-21T00:00:00.000Z"),
          completedAt: new Date("2026-11-20T08:00:00.000Z"),
          userId: owner.id,
        },
      }),
    ]);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { id: { in: [owner, assigner].filter(Boolean).map(({ id }) => id) } },
    });
    await prisma.user.deleteMany({ where: { email: adminEmail } });
  });

  describe("GET /api/todos", () => {
    const oldestFirst = [{ createdAt: "asc" as const }, { id: "asc" as const }];

    it("returns 401 without a session", async () => {
      const res = await request(app).get("/api/todos");

      expect(res.status).toBe(401);
    });

    it("returns the first page of 10, oldest first, with pagination details", async () => {
      const res = await admin.get("/api/todos");
      const totalCount = await prisma.todo.count();
      const expected = await prisma.todo.findMany({ orderBy: oldestFirst, take: 10 });

      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/application\/json/);
      expect(res.body.todos.map((todo: { id: number }) => todo.id)).toEqual(
        expected.map(({ id }) => id),
      );
      expect(res.body.pagination).toEqual({
        page: 1,
        pageSize: 10,
        totalCount,
        pageCount: Math.ceil(totalCount / 10),
      });
    });

    it("returns the requested page", async () => {
      const res = await admin.get("/api/todos?page=2&pageSize=1");
      const [second] = await prisma.todo.findMany({ orderBy: oldestFirst, skip: 1, take: 1 });

      expect(res.status).toBe(200);
      expect(res.body.todos).toHaveLength(1);
      expect(res.body.todos[0].id).toBe(second.id);
      expect(res.body.pagination).toMatchObject({ page: 2, pageSize: 1 });
    });

    it("returns each todo as a TodoDto", async () => {
      const [firstTodo] = todos;
      const before = await prisma.todo.count({
        where: {
          OR: [
            { createdAt: { lt: firstTodo.createdAt } },
            { createdAt: firstTodo.createdAt, id: { lt: firstTodo.id } },
          ],
        },
      });
      const res = await admin.get(`/api/todos?page=${before + 1}&pageSize=1`);

      expect(res.body.todos).toEqual([
        {
          id: firstTodo.id,
          title: "Buy groceries",
          status: "todo",
          startsAt: null,
          deadline: "2099-12-01T12:00:00.000Z",
          completedAt: null,
          createdAt: firstTodo.createdAt.toISOString(),
          owner: { id: owner.id, name: "Todo Owner" },
          assigner: { id: assigner.id, name: "Todo Assigner" },
          availableActions: {
            editPath: `/api/todos/${firstTodo.id}`,
            completePath: `/api/todos/${firstTodo.id}/complete`,
            destroyPath: `/api/todos/${firstTodo.id}`,
          },
        },
      ]);
    });

    it("filters by title, case-insensitively", async () => {
      const res = await admin.get("/api/todos?title=GROCERIES&pageSize=100");

      expect(res.status).toBe(200);
      const titles = res.body.todos.map((todo: { title: string }) => todo.title);
      expect(titles.length).toBeGreaterThan(0);
      for (const title of titles) expect(title).toMatch(/groceries/i);
      expect(res.body.todos.map((todo: { id: number }) => todo.id)).toContain(todos[0].id);
      expect(res.body.pagination.totalCount).toBe(
        await prisma.todo.count({
          where: { title: { contains: "groceries", mode: "insensitive" } },
        }),
      );
    });

    it("filters by status together with the title", async () => {
      const marker = `status-index-${Date.now()}`;
      const past = new Date("2020-01-01T00:00:00.000Z");
      await prisma.todo.createMany({
        data: [
          { title: `${marker} done`, deadline: past, completedAt: past, userId: owner.id },
          { title: `${marker} overdue`, deadline: past, userId: owner.id },
          { title: `${marker} open`, deadline: new Date("2099-12-24"), userId: owner.id },
        ],
      });

      const res = await admin.get(`/api/todos?title=${marker}&status=overdue`);

      expect(res.status).toBe(200);
      expect(res.body.todos.map((todo: { title: string }) => todo.title)).toEqual([
        `${marker} overdue`,
      ]);
      expect(res.body.todos[0].status).toBe("overdue");
    });

    it("returns 400 for a title filter that isn't a single string", async () => {
      const res = await admin.get("/api/todos?title=a&title=b");

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('"title" must be a string');
    });

    it("returns an empty page past the end", async () => {
      const totalCount = await prisma.todo.count();
      const res = await admin.get(`/api/todos?page=${totalCount + 1}&pageSize=1`);

      expect(res.status).toBe(200);
      expect(res.body.todos).toEqual([]);
    });

    it.each([
      ["page=0", '"page" must be greater than or equal to 1'],
      ["pageSize=101", '"pageSize" must be less than or equal to 100'],
      ["page=abc", '"page" must be a number'],
    ])("returns 400 for %s", async (query, error) => {
      const res = await admin.get(`/api/todos?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error });
    });
  });

  describe("GET /api/todos/:id", () => {
    it("returns 404 for a missing todo", async () => {
      const res = await request(app).get("/api/todos/999999999");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Todo not found" });
    });

    it("returns 404 for a non-numeric id", async () => {
      const res = await request(app).get("/api/todos/abc");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Todo not found" });
    });

    it("returns one todo as a TodoDto", async () => {
      const res = await request(app).get(`/api/todos/${todos[0].id}`);

      expect(res.status).toBe(200);
      expect(res.body.todo).toEqual({
        id: todos[0].id,
        title: "Buy groceries",
        status: "todo",
        startsAt: null,
        deadline: "2099-12-01T12:00:00.000Z",
        completedAt: null,
        createdAt: todos[0].createdAt.toISOString(),
        owner: { id: owner.id, name: "Todo Owner" },
        assigner: { id: assigner.id, name: "Todo Assigner" },
        availableActions: {},
      });
    });
  });

  describe("POST /api/todos", () => {
    const email = `todo-create-${Date.now()}@example.com`;
    const password = "correct-horse-battery";
    let agent: ReturnType<typeof request.agent>;
    let creatorId: string;

    beforeAll(async () => {
      const { user } = await auth.api.createUser({ body: { name: "Creator", email, password } });
      creatorId = user.id;
      await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
      agent = request.agent(app);
      await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200);
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email } });
    });

    it("returns 401 without a session", async () => {
      const res = await request(app)
        .post("/api/todos")
        .send({ title: "Nope", deadline: "2099-12-24" });

      expect(res.status).toBe(401);
    });

    it("creates a todo for themselves, with every action available", async () => {
      const res = await agent.post("/api/todos").send({
        title: "  Plan the trip  ",
        startsAt: "2099-12-20",
        deadline: "2099-12-24T18:00:00.000Z",
        ownerId: creatorId,
      });

      expect(res.status).toBe(201);
      const id = res.body.todo.id;
      expect(res.body.todo).toEqual({
        id: expect.any(Number),
        title: "Plan the trip",
        status: "scheduled",
        startsAt: "2099-12-20T00:00:00.000Z",
        deadline: "2099-12-24T18:00:00.000Z",
        completedAt: null,
        createdAt: expect.any(String),
        owner: { id: creatorId, name: "Creator" },
        assigner: { id: creatorId, name: "Creator" },
        availableActions: {
          editPath: `/api/todos/${id}`,
          completePath: `/api/todos/${id}/complete`,
          destroyPath: `/api/todos/${id}`,
        },
      });
      const saved = await prisma.todo.findUniqueOrThrow({ where: { id } });
      expect(saved).toMatchObject({ userId: creatorId, assignerId: creatorId, done: false });
    });

    it("returns 403 when assigning the todo to someone else", async () => {
      const before = await prisma.todo.count({ where: { userId: owner.id } });

      const res = await agent.post("/api/todos").send({
        title: "For you",
        deadline: "2099-12-24",
        ownerId: owner.id,
      });

      expect(res.status).toBe(403);
      expect(await prisma.todo.count({ where: { userId: owner.id } })).toBe(before);
    });

    it("makes the signed-in user both owner and assigner when ownerId is missing", async () => {
      const res = await agent
        .post("/api/todos")
        .send({ title: "Just this", deadline: "2099-12-24" });

      expect(res.status).toBe(201);
      expect(res.body.todo).toMatchObject({
        startsAt: null,
        deadline: "2099-12-24T00:00:00.000Z",
        owner: { id: creatorId, name: "Creator" },
        assigner: { id: creatorId, name: "Creator" },
      });
    });

    it("returns 403 when the owner doesn't exist", async () => {
      const res = await agent.post("/api/todos").send({
        title: "x",
        deadline: "2099-12-24",
        ownerId: "no-such-user",
      });

      expect(res.status).toBe(403);
    });

    it("returns 400 for an invalid body", async () => {
      const res = await agent.post("/api/todos").send({ title: "", deadline: "2099-12-24" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('"title" is not allowed to be empty');
    });

    it("returns 400 without a deadline", async () => {
      const res = await agent.post("/api/todos").send({ title: "No date" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('"deadline" is required');
    });
  });

  describe("GET /api/todos/my", () => {
    const email = `todo-my-${Date.now()}@example.com`;
    const password = "correct-horse-battery";
    let agent: ReturnType<typeof request.agent>;
    let meId: string;

    beforeAll(async () => {
      const { user } = await auth.api.createUser({ body: { name: "Me", email, password } });
      meId = user.id;
      await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
      const deadline = new Date("2099-12-24");
      await prisma.todo.createMany({
        data: [
          { title: "Mine, from someone else", deadline, userId: meId, assignerId: assigner.id },
          { title: "Mine, from me", deadline, userId: meId, assignerId: meId },
          { title: "Someone else's, from me", deadline, userId: owner.id, assignerId: meId },
        ],
      });
      agent = request.agent(app);
      await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200);
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email } });
    });

    it("returns 401 without a session", async () => {
      const res = await request(app).get("/api/todos/my");

      expect(res.status).toBe(401);
    });

    it("filters the user's own todos by status", async () => {
      const past = new Date("2020-01-01T00:00:00.000Z");
      const created = await prisma.todo.createManyAndReturn({
        data: [
          { title: "Mine, done", deadline: past, completedAt: past, userId: meId },
          { title: "Mine, overdue", deadline: past, userId: meId },
          { title: "Someone else's, overdue", deadline: past, userId: owner.id },
        ],
      });
      const titles = (res: request.Response) =>
        res.body.todos.map((todo: { title: string }) => todo.title);

      try {
        const completed = await agent.get("/api/todos/my?status=completed");
        const overdue = await agent.get("/api/todos/my?status=overdue");

        expect(titles(completed)).toEqual(["Mine, done"]);
        expect(titles(overdue)).toEqual(["Mine, overdue"]);
        expect(overdue.body.pagination).toMatchObject({ totalCount: 1 });
      } finally {
        await prisma.todo.deleteMany({ where: { id: { in: created.map(({ id }) => id) } } });
      }
    });

    it("returns 400 for a status that isn't completed or overdue", async () => {
      const res = await agent.get("/api/todos/my?status=open");

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/"status"/);
    });

    it("returns only the todos the signed-in user owns", async () => {
      const res = await agent.get("/api/todos/my");

      expect(res.status).toBe(200);
      const titles = res.body.todos.map((todo: { title: string }) => todo.title);
      expect(titles).toHaveLength(2);
      expect(titles).toEqual(expect.arrayContaining(["Mine, from someone else", "Mine, from me"]));
      for (const todo of res.body.todos) {
        expect(todo.owner).toEqual({ id: meId, name: "Me" });
        expect(todo.availableActions).toEqual({
          editPath: `/api/todos/${todo.id}`,
          completePath: `/api/todos/${todo.id}/complete`,
          destroyPath: `/api/todos/${todo.id}`,
        });
      }
    });

    it("returns 403 for the full list: only admins may see every todo", async () => {
      const res = await agent.get("/api/todos");

      expect(res.status).toBe(403);
    });

    it("returns pagination details counting only the signed-in user's todos", async () => {
      const res = await agent.get("/api/todos/my");

      expect(res.body.pagination).toEqual({ page: 1, pageSize: 10, totalCount: 2, pageCount: 1 });
    });

    it("returns the requested page, oldest first", async () => {
      const mine = await prisma.todo.findMany({
        where: { userId: meId },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });

      const res = await agent.get("/api/todos/my?page=2&pageSize=1");

      expect(res.status).toBe(200);
      expect(res.body.todos.map((todo: { id: number }) => todo.id)).toEqual([mine[1].id]);
      expect(res.body.pagination).toEqual({ page: 2, pageSize: 1, totalCount: 2, pageCount: 2 });
    });

    it("filters their own todos by title, without counting anyone else's", async () => {
      const res = await agent.get("/api/todos/my?title=FROM%20ME");

      expect(res.status).toBe(200);
      expect(res.body.todos.map((todo: { title: string }) => todo.title)).toEqual([
        "Mine, from me",
      ]);
      expect(res.body.pagination).toMatchObject({ totalCount: 1, pageCount: 1 });
    });

    it("returns 400 for invalid page params", async () => {
      const res = await agent.get("/api/todos/my?page=0");

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: '"page" must be greater than or equal to 1' });
    });
  });

  describe("a signed-in owner's own todos", () => {
    const email = `todo-owner-${Date.now()}@example.com`;
    const password = "correct-horse-battery";
    let agent: ReturnType<typeof request.agent>;
    let ownerId: string;
    let mine: Todo;

    beforeAll(async () => {
      const { user } = await auth.api.createUser({ body: { name: "Owner", email, password } });
      ownerId = user.id;
      await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
      mine = await prisma.todo.create({
        data: { title: "Mine", deadline: new Date("2099-12-24"), userId: user.id },
      });
      agent = request.agent(app);
      await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200);
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email } });
    });

    it.each(["/complete", ""])("returns 401 without a session (PUT /:id%s)", async (suffix) => {
      const res = await request(app).put(`/api/todos/${mine.id}${suffix}`);

      expect(res.status).toBe(401);
    });

    it.each(["/complete", ""])(
      "returns 403 for someone else's todo (PUT /:id%s)",
      async (suffix) => {
        const res = await agent.put(`/api/todos/${todos[0].id}${suffix}`);

        expect(res.status).toBe(403);
        const reloaded = await prisma.todo.findUniqueOrThrow({ where: { id: todos[0].id } });
        expect(reloaded.completedAt).toBeNull();
      },
    );

    it.each(["/complete", ""])("returns 404 for a missing todo (PUT /:id%s)", async (suffix) => {
      const res = await agent.put(`/api/todos/999999999${suffix}`);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Todo not found" });
    });

    it("updates their own todo", async () => {
      const res = await agent.put(`/api/todos/${mine.id}`);

      expect(res.status).toBe(200);
      expect(res.body.todo.id).toBe(mine.id);
    });

    it("completes their own todo and stops offering complete", async () => {
      const res = await agent.put(`/api/todos/${mine.id}/complete`);

      expect(res.status).toBe(200);
      expect(res.body.todo).toMatchObject({
        status: "completed",
        completedAt: expect.any(String),
        availableActions: {
          editPath: `/api/todos/${mine.id}`,
          destroyPath: `/api/todos/${mine.id}`,
        },
      });
      expect(res.body.todo.availableActions).not.toHaveProperty("completePath");
      expect(recordedEmailJobs).toContainEqual(
        expect.objectContaining({ type: "todo-completed", to: email, title: "Mine" }),
      );
    });

    it("returns 403 and keeps the completion date when the todo is already completed", async () => {
      const completedAt = new Date("2026-11-20T08:00:00.000Z");
      const done = await prisma.todo.create({
        data: { title: "Done", deadline: new Date("2099-12-24"), userId: ownerId, completedAt },
      });

      const res = await agent.put(`/api/todos/${done.id}/complete`);

      expect(res.status).toBe(403);
      const reloaded = await prisma.todo.findUniqueOrThrow({ where: { id: done.id } });
      expect(reloaded.completedAt).toEqual(completedAt);
    });

    it("GET /api/todos/:id offers the owner their actions", async () => {
      const todo = await prisma.todo.create({
        data: { title: "Open", deadline: new Date("2099-12-24"), userId: ownerId },
      });

      const res = await agent.get(`/api/todos/${todo.id}`);

      expect(res.status).toBe(200);
      expect(res.body.todo.availableActions).toEqual({
        editPath: `/api/todos/${todo.id}`,
        completePath: `/api/todos/${todo.id}/complete`,
        destroyPath: `/api/todos/${todo.id}`,
      });
    });

    it("DELETE /api/todos/:id deletes their own todo", async () => {
      const todo = await prisma.todo.create({
        data: { title: "Delete me", deadline: new Date("2099-12-24"), userId: ownerId },
      });

      const res = await agent.delete(`/api/todos/${todo.id}`);

      expect(res.status).toBe(204);
      expect(res.body).toEqual({});
      expect(await prisma.todo.findUnique({ where: { id: todo.id } })).toBeNull();
    });

    it("DELETE /api/todos/:id deletes a completed todo too", async () => {
      const todo = await prisma.todo.create({
        data: {
          title: "Done, delete me",
          deadline: new Date("2099-12-24"),
          userId: ownerId,
          completedAt: new Date("2026-11-20T08:00:00.000Z"),
        },
      });

      const res = await agent.delete(`/api/todos/${todo.id}`);

      expect(res.status).toBe(204);
      expect(await prisma.todo.findUnique({ where: { id: todo.id } })).toBeNull();
    });

    it("DELETE /api/todos/:id returns 401 without a session", async () => {
      const res = await request(app).delete(`/api/todos/${mine.id}`);

      expect(res.status).toBe(401);
      expect(await prisma.todo.findUnique({ where: { id: mine.id } })).not.toBeNull();
    });

    it("DELETE /api/todos/:id returns 403 for someone else's todo and keeps it", async () => {
      const res = await agent.delete(`/api/todos/${todos[0].id}`);

      expect(res.status).toBe(403);
      expect(await prisma.todo.findUnique({ where: { id: todos[0].id } })).not.toBeNull();
    });

    it("DELETE /api/todos/:id returns 404 for a missing todo", async () => {
      const res = await agent.delete("/api/todos/999999999");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Todo not found" });
    });

    it("the destroyPath offered for a todo deletes it", async () => {
      const todo = await prisma.todo.create({
        data: { title: "Follow the link", deadline: new Date("2099-12-24"), userId: ownerId },
      });
      const shown = await agent.get(`/api/todos/${todo.id}`);

      const res = await agent.delete(shown.body.todo.availableActions.destroyPath);

      expect(res.status).toBe(204);
      expect(await prisma.todo.findUnique({ where: { id: todo.id } })).toBeNull();
    });

    it("GET /api/todos/:id offers no actions on someone else's todo", async () => {
      const res = await agent.get(`/api/todos/${todos[0].id}`);

      expect(res.status).toBe(200);
      expect(res.body.todo.availableActions).toEqual({});
    });
  });

  describe("as an admin", () => {
    const newOpenTodo = () =>
      prisma.todo.create({
        data: { title: "Someone's", deadline: new Date("2099-12-24"), userId: owner.id },
      });

    it("creates a todo for someone else, assigned by the admin", async () => {
      const res = await admin.post("/api/todos").send({
        title: "For the owner",
        deadline: "2099-12-24",
        ownerId: owner.id,
      });

      expect(res.status).toBe(201);
      expect(res.body.todo).toMatchObject({
        owner: { id: owner.id, name: "Todo Owner" },
        assigner: { id: adminId, name: "admin" },
      });
    });

    it("returns 400 when the owner doesn't exist", async () => {
      const res = await admin.post("/api/todos").send({
        title: "x",
        deadline: "2099-12-24",
        ownerId: "no-such-user",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "Owner not found" });
    });

    it("sees every action on someone else's todo", async () => {
      const todo = await newOpenTodo();

      const res = await admin.get(`/api/todos/${todo.id}`);

      expect(res.body.todo.availableActions).toEqual({
        editPath: `/api/todos/${todo.id}`,
        completePath: `/api/todos/${todo.id}/complete`,
        destroyPath: `/api/todos/${todo.id}`,
      });
    });

    it("updates someone else's todo", async () => {
      const todo = await newOpenTodo();

      const res = await admin.put(`/api/todos/${todo.id}`);

      expect(res.status).toBe(200);
    });

    it("completes someone else's todo, but not twice", async () => {
      const todo = await newOpenTodo();

      const res = await admin.put(`/api/todos/${todo.id}/complete`);

      expect(res.status).toBe(200);
      expect(res.body.todo.status).toBe("completed");
      await admin.put(`/api/todos/${todo.id}/complete`).expect(403);
    });

    it("deletes someone else's todo", async () => {
      const todo = await newOpenTodo();

      const res = await admin.delete(`/api/todos/${todo.id}`);

      expect(res.status).toBe(204);
      expect(await prisma.todo.findUnique({ where: { id: todo.id } })).toBeNull();
    });
  });

  it("keeps a todo, without an assigner, when the assigner is deleted", async () => {
    const formerAssigner = await prisma.user.create({
      data: {
        id: `todo-assigner-${Date.now()}`,
        name: "",
        email: `todo-assigner-${Date.now()}@example.com`,
      },
    });
    const todo = await prisma.todo.create({
      data: {
        title: "Assigned to owner",
        deadline: new Date("2099-12-24"),
        userId: owner.id,
        assignerId: formerAssigner.id,
      },
    });

    await prisma.user.delete({ where: { id: formerAssigner.id } });

    const reloaded = await prisma.todo.findUniqueOrThrow({ where: { id: todo.id } });
    expect(reloaded.assignerId).toBeNull();
  });

  it("deletes a user's todos when the user is deleted", async () => {
    const user = await prisma.user.create({
      data: {
        id: `todo-cascade-${Date.now()}`,
        name: "",
        email: `todo-cascade-${Date.now()}@example.com`,
      },
    });
    const todo = await prisma.todo.create({
      data: { title: "Gone soon", deadline: new Date("2099-12-24"), userId: user.id },
    });

    await prisma.user.delete({ where: { id: user.id } });

    expect(await prisma.todo.findUnique({ where: { id: todo.id } })).toBeNull();
  });
});
