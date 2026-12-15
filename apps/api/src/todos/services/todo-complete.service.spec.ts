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
const assignerEmail = `complete-service-assigner-${run}@example.com`;
let owner: AuthSession["user"];
let admin: AuthSession["user"];
let assigner: AuthSession["user"];

const newTodo = (completedAt: Date | null = null, assignerId: string | null = null) =>
  prisma.todo.create({
    data: {
      title: "Plan the trip",
      deadline: new Date("2099-12-24"),
      userId: owner.id,
      assignerId,
      completedAt,
    },
  });

const assignerJobs = () =>
  vi
    .mocked(enqueueEmail)
    .mock.calls.map(([job]) => job)
    .filter((job) => job.type === "todo-completed-assigner");

beforeAll(async () => {
  owner = (await prisma.user.create({
    data: { id: `complete-service-owner-${run}`, name: "Owner", email: ownerEmail },
  })) as AuthSession["user"];
  admin = (await prisma.user.create({
    data: { id: `complete-service-admin-${run}`, name: "Admin", email: adminEmail, role: "admin" },
  })) as AuthSession["user"];
  assigner = (await prisma.user.create({
    data: { id: `complete-service-assigner-${run}`, name: "Assigner", email: assignerEmail },
  })) as AuthSession["user"];
});

afterAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { in: [ownerEmail, adminEmail, assignerEmail] } },
  });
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

  describe("for a todo someone else assigned", () => {
    it("emails the assigner that the owner completed it", async () => {
      const todo = await newTodo(null, assigner.id);

      const completed = await new TodoCompleteService(todo, owner).call();

      expect(assignerJobs()).toEqual([
        {
          type: "todo-completed-assigner",
          to: assignerEmail,
          ownerName: "Owner",
          title: "Plan the trip",
          completedAt: completed.completedAt?.toISOString(),
          completedByOwner: true,
        },
      ]);
    });

    it("emails the assigner when someone other than the owner completes it", async () => {
      const todo = await newTodo(null, assigner.id);

      await new TodoCompleteService(todo, admin).call();

      expect(assignerJobs()).toEqual([
        expect.objectContaining({ to: assignerEmail, completedByOwner: false }),
      ]);
    });

    it("doesn't email the assigner about their own completion", async () => {
      const todo = await newTodo(null, assigner.id);

      await new TodoCompleteService(todo, assigner).call();

      expect(assignerJobs()).toEqual([]);
    });
  });

  it.each([
    ["no one", () => null],
    ["the owner", () => owner.id],
  ])("doesn't email an assigner when the todo was assigned by %s", async (_, assignerId) => {
    const todo = await newTodo(null, assignerId());

    await new TodoCompleteService(todo, owner).call();

    expect(assignerJobs()).toEqual([]);
  });
});
