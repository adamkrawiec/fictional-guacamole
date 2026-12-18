import "../env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../db/prisma";
import { logger } from "../logger";
import { enqueueEmail } from "../queue/email-queue";
import { sweepTodoStarts } from "./todo-starts-sweep";

vi.mock("../queue/email-queue", () => ({ enqueueEmail: vi.fn(async () => {}) }));

const run = Date.now();
const ownerId = `todo-starts-sweep-owner-${run}`;
const ownerEmail = `${ownerId}@example.com`;
const now = new Date("2098-04-20T12:00:00Z");

const newTodo = (startsAt: Date) =>
  prisma.todo.create({
    data: {
      title: `starts-sweep-${run}`,
      startsAt,
      deadline: new Date("2098-12-24T12:00:00Z"),
      userId: ownerId,
    },
  });

const jobsFor = (title: string) =>
  vi
    .mocked(enqueueEmail)
    .mock.calls.map(([job]) => job)
    .filter((job) => job.type === "todo-starts" && job.title === title);

beforeAll(async () => {
  await prisma.user.create({ data: { id: ownerId, name: "Owner", email: ownerEmail } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: ownerId } });
});

beforeEach(async () => {
  vi.mocked(enqueueEmail).mockClear();
  await prisma.todo.deleteMany({ where: { userId: ownerId } });
});

describe("sweepTodoStarts", () => {
  it("enqueues the email for a todo that started today, once", async () => {
    const todo = await newTodo(new Date("2098-04-20T08:00:00Z"));

    const first = await sweepTodoStarts(now, "UTC", logger);
    const second = await sweepTodoStarts(now, "UTC", logger);

    expect(jobsFor(todo.title)).toEqual([expect.objectContaining({ to: ownerEmail })]);
    expect(first.enqueued).toBeGreaterThanOrEqual(1);
    expect(second).toEqual({ found: 0, enqueued: 0 });
  });

  it("waits until the todo's start time", async () => {
    const todo = await newTodo(new Date("2098-04-20T15:00:00Z"));

    await sweepTodoStarts(now, "UTC", logger);
    expect(jobsFor(todo.title)).toHaveLength(0);

    await sweepTodoStarts(new Date("2098-04-20T15:15:00Z"), "UTC", logger);
    expect(jobsFor(todo.title)).toHaveLength(1);
  });

  it("does not enqueue twice when two sweeps run at once", async () => {
    const todo = await newTodo(new Date("2098-04-20T08:00:00Z"));

    await Promise.all([sweepTodoStarts(now, "UTC", logger), sweepTodoStarts(now, "UTC", logger)]);

    expect(jobsFor(todo.title)).toHaveLength(1);
  });

  it("sends again when the start moves to another day", async () => {
    const todo = await newTodo(new Date("2098-04-20T08:00:00Z"));
    await sweepTodoStarts(now, "UTC", logger);

    await prisma.todo.update({
      where: { id: todo.id },
      data: { startsAt: new Date("2098-04-22T08:00:00Z") },
    });
    await sweepTodoStarts(new Date("2098-04-22T09:00:00Z"), "UTC", logger);

    expect(jobsFor(todo.title)).toHaveLength(2);
  });

  it("does not count a failed enqueue, and does not retry it", async () => {
    const todo = await newTodo(new Date("2098-04-20T08:00:00Z"));
    vi.mocked(enqueueEmail).mockRejectedValueOnce(new Error("queue down"));

    const result = await sweepTodoStarts(now, "UTC", logger);
    await sweepTodoStarts(now, "UTC", logger);

    expect(result).toEqual({ found: 1, enqueued: 0 });
    expect(jobsFor(todo.title)).toHaveLength(1);
  });

  it("logs a summary of each run", async () => {
    const info = vi.spyOn(logger, "info");
    await newTodo(new Date("2098-04-20T08:00:00Z"));

    await sweepTodoStarts(now, "UTC", logger);

    expect(info).toHaveBeenCalledWith({ found: 1, enqueued: 1 }, "todo starts sweep");
    info.mockRestore();
  });
});
