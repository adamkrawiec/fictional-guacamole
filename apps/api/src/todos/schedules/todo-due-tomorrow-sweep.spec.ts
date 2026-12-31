import "../../env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../../db/prisma";
import { logger } from "../../logger";
import { enqueueEmail } from "../../queue/email-queue";
import { sweepTodoDueTomorrow } from "./todo-due-tomorrow-sweep";

vi.mock("../../queue/email-queue", () => ({ enqueueEmail: vi.fn(async () => {}) }));

const run = Date.now();
const ownerId = `todo-due-sweep-owner-${run}`;
const ownerEmail = `${ownerId}@example.com`;
const now = new Date("2098-06-20T06:00:00Z");

const newTodo = (deadline: Date) =>
  prisma.todo.create({ data: { title: `due-sweep-${run}`, deadline, userId: ownerId } });

const jobsFor = (title: string) =>
  vi
    .mocked(enqueueEmail)
    .mock.calls.map(([job]) => job)
    .filter((job) => job.type === "todo-due-tomorrow" && job.title === title);

const sweepAt = (at: Date) => {
  vi.setSystemTime(at);
  return sweepTodoDueTomorrow("UTC", logger);
};

beforeAll(async () => {
  await prisma.user.create({ data: { id: ownerId, name: "Owner", email: ownerEmail } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: ownerId } });
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.mocked(enqueueEmail).mockClear();
  await prisma.todo.deleteMany({ where: { userId: ownerId } });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("sweepTodoDueTomorrow", () => {
  it("enqueues the email for a todo due tomorrow, once", async () => {
    const todo = await newTodo(new Date("2098-06-21T12:00:00Z"));

    const first = await sweepAt(now);
    const second = await sweepAt(new Date("2098-06-20T18:00:00Z"));

    expect(jobsFor(todo.title)).toEqual([expect.objectContaining({ to: ownerEmail })]);
    expect(first).toEqual({ found: 1, enqueued: 1 });
    expect(second).toEqual({ found: 0, enqueued: 0 });
  });

  it("does not enqueue twice when two sweeps run at once", async () => {
    const todo = await newTodo(new Date("2098-06-21T12:00:00Z"));

    vi.setSystemTime(now);
    await Promise.all([sweepTodoDueTomorrow("UTC", logger), sweepTodoDueTomorrow("UTC", logger)]);

    expect(jobsFor(todo.title)).toHaveLength(1);
  });

  it("does not remind again on the day of the deadline", async () => {
    const todo = await newTodo(new Date("2098-06-21T12:00:00Z"));

    await sweepAt(now);
    await sweepAt(new Date("2098-06-21T06:00:00Z"));

    expect(jobsFor(todo.title)).toHaveLength(1);
  });

  it("does not count a failed enqueue, and does not retry it", async () => {
    const todo = await newTodo(new Date("2098-06-21T12:00:00Z"));
    vi.mocked(enqueueEmail).mockRejectedValueOnce(new Error("queue down"));

    const result = await sweepAt(now);
    await sweepAt(now);

    expect(result).toEqual({ found: 1, enqueued: 0 });
    expect(jobsFor(todo.title)).toHaveLength(1);
  });

  it("logs a summary of each run", async () => {
    const info = vi.spyOn(logger, "info");
    await newTodo(new Date("2098-06-21T12:00:00Z"));

    await sweepAt(now);

    expect(info).toHaveBeenCalledWith({ found: 1, enqueued: 1 }, "todo due tomorrow sweep");
    info.mockRestore();
  });
});
