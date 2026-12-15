import "../../env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthSession } from "../../auth/auth.middleware";
import { prisma } from "../../db/prisma";
import { enqueueEmail } from "../../queue/email-queue";
import { TodoCompleteService } from "./todo-complete.service";

vi.mock("../../queue/email-queue", () => ({ enqueueEmail: vi.fn(async () => {}) }));

const run = Date.now();
const ownerEmail = `complete-service-owner-${run}@example.com`;
const adminEmail = `complete-service-admin-${run}@example.com`;
let owner: AuthSession["user"];
let admin: AuthSession["user"];

const newTodo = (completedAt: Date | null = null) =>
  prisma.todo.create({
    data: {
      title: "Plan the trip",
      deadline: new Date("2099-12-24"),
      userId: owner.id,
      completedAt,
    },
  });

beforeAll(async () => {
  owner = (await prisma.user.create({
    data: { id: `complete-service-owner-${run}`, name: "Owner", email: ownerEmail },
  })) as AuthSession["user"];
  admin = (await prisma.user.create({
    data: { id: `complete-service-admin-${run}`, name: "Admin", email: adminEmail, role: "admin" },
  })) as AuthSession["user"];
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: [ownerEmail, adminEmail] } } });
});

beforeEach(() => {
  vi.mocked(enqueueEmail).mockClear();
});

describe("TodoCompleteService", () => {
  it("completes the todo and emails the owner the completion date", async () => {
    const todo = await newTodo();

    const completed = await new TodoCompleteService(todo, owner).call();

    expect(completed.completedAt).toBeInstanceOf(Date);
    expect(enqueueEmail).toHaveBeenCalledWith({
      type: "todo-completed",
      to: ownerEmail,
      title: "Plan the trip",
      completedAt: completed.completedAt?.toISOString(),
    });
  });

  it("emails the owner when someone else completes their todo", async () => {
    const todo = await newTodo();

    await new TodoCompleteService(todo, admin).call();

    expect(enqueueEmail).toHaveBeenCalledOnce();
    expect(enqueueEmail).toHaveBeenCalledWith(expect.objectContaining({ to: ownerEmail }));
  });

  it("neither changes nor emails a todo that is already completed", async () => {
    const completedAt = new Date("2026-11-20T08:00:00.000Z");
    const todo = await newTodo(completedAt);

    const result = await new TodoCompleteService(todo, owner).call();

    expect(result.completedAt).toEqual(completedAt);
    expect(enqueueEmail).not.toHaveBeenCalled();
  });

  it("still completes the todo when the email can't be enqueued", async () => {
    vi.mocked(enqueueEmail).mockRejectedValueOnce(new Error("queue down"));
    const todo = await newTodo();

    const completed = await new TodoCompleteService(todo, owner).call();

    expect(completed.completedAt).toBeInstanceOf(Date);
  });
});
