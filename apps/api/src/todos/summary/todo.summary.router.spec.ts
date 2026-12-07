import "../../env";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../../app";
import { auth } from "../../auth/auth";
import { prisma } from "../../db/prisma";
import type { User } from "../../generated/prisma/client";

const password = "correct-horse-battery";

async function signedInAgent(email: string, role: "user" | "admin") {
  await auth.api.createUser({
    body: { email, password, name: role, role, data: { emailVerified: true } },
  });
  const agent = request.agent(app);
  await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200);
  return agent;
}

describe("GET /api/todos/summary", () => {
  const ownerEmail = `todo-summary-owner-${Date.now()}@example.com`;
  const adminEmail = `todo-summary-admin-${Date.now()}@example.com`;
  let admin: ReturnType<typeof request.agent>;
  let owner: User;
  const summaryMarker = `router-summary-${Date.now()}`;
  const memberEmail = `todo-summary-member-${Date.now()}@example.com`;
  let member: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    admin = await signedInAgent(adminEmail, "admin");
    member = await signedInAgent(memberEmail, "user");
    owner = await prisma.user.create({
      data: { id: `todo-summary-owner-${Date.now()}`, name: "Owner", email: ownerEmail },
    });
    await prisma.todo.createMany({
      data: [
        {
          title: `${summaryMarker} done`,
          deadline: new Date("2099-12-24"),
          completedAt: new Date("2026-11-20T08:00:00.000Z"),
          userId: owner.id,
        },
        {
          title: `${summaryMarker} overdue`,
          deadline: new Date("2026-01-01"),
          userId: owner.id,
        },
        { title: `${summaryMarker} open`, deadline: new Date("2099-12-24"), userId: owner.id },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [memberEmail, adminEmail, ownerEmail] } },
    });
  });

  it("returns 401 without a session", async () => {
    await request(app).get("/api/todos/summary").expect(401);
  });

  it("returns 403 to a user who isn't an admin", async () => {
    await member.get("/api/todos/summary").expect(403);
  });

  it("returns the summary of the filtered todos, in the agreed shape", async () => {
    const res = await admin.get(`/api/todos/summary?title=${summaryMarker}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      summary: { completed: 1, overdue: 1, total: 3, percentage: 33 },
    });
  });

  it("counts every todo without a filter", async () => {
    const res = await admin.get("/api/todos/summary").expect(200);

    expect(res.body.summary.total).toBeGreaterThanOrEqual(3);
    expect(Object.keys(res.body.summary).sort()).toEqual([
      "completed",
      "overdue",
      "percentage",
      "total",
    ]);
  });

  it("returns 400 for a title filter that isn't a single string", async () => {
    const res = await admin.get("/api/todos/summary?title=a&title=b");

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('"title" must be a string');
  });
});
