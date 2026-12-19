import "../env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../db/prisma";
import type { TodoStartsEmailJob } from "../emails/email-job.type";
import { renderEmail } from "../emails/templates";
import { logger } from "../logger";
import { recordedEmailJobs } from "../queue/email-queue";
import { scheduledJobs } from "../scheduler/jobs";
import { sweepTodoStarts } from "./todo-starts-sweep";

const run = Date.now();
const owner = {
  id: `starts-e2e-owner-${run}`,
  name: "Owner",
  email: `starts-e2e-owner-${run}@example.com`,
};
const assigner = {
  id: `starts-e2e-assigner-${run}`,
  name: "Ada",
  email: `starts-e2e-assigner-${run}@example.com`,
};
const deadline = new Date("2097-07-31T12:00:00Z");
const now = new Date("2097-07-15T12:00:00Z");
let counter = 0;

const newTodo = async (
  startsAt: Date,
  {
    completedAt = null,
    assignerId = null,
  }: { completedAt?: Date | null; assignerId?: string | null } = {},
) =>
  prisma.todo.create({
    data: {
      title: `starts-e2e-${run}-${++counter}`,
      startsAt,
      completedAt,
      deadline,
      userId: owner.id,
      assignerId,
    },
  });

const jobsFor = (title: string) =>
  recordedEmailJobs.filter(
    (job): job is TodoStartsEmailJob => job.type === "todo-starts" && job.title === title,
  );

const sweep = (at: Date, timezone = "UTC") => sweepTodoStarts(at, timezone, logger);

beforeAll(async () => {
  await prisma.user.createMany({ data: [owner, assigner] });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [owner.id, assigner.id] } } });
});

beforeEach(async () => {
  await prisma.todo.deleteMany({ where: { userId: owner.id } });
});

describe("todo starts today reminder", () => {
  it("emails the owner once, never the assigner", async () => {
    const todo = await newTodo(new Date("2097-07-15T08:00:00Z"), { assignerId: assigner.id });

    await sweep(now);
    await sweep(now);

    expect(jobsFor(todo.title).map((job) => job.to)).toEqual([owner.email]);
    expect(recordedEmailJobs.some((job) => job.to === assigner.email)).toBe(false);
  });

  it("waits for a start later today, then emails once it is reached", async () => {
    const todo = await newTodo(new Date("2097-07-15T16:00:00Z"));

    await sweep(now);
    expect(jobsFor(todo.title)).toHaveLength(0);

    await sweep(new Date("2097-07-15T16:15:00Z"));
    expect(jobsFor(todo.title)).toHaveLength(1);
  });

  it("skips completed todos and todos starting tomorrow or yesterday", async () => {
    const completed = await newTodo(new Date("2097-07-15T08:00:00Z"), {
      completedAt: new Date("2097-07-15T09:00:00Z"),
    });
    const tomorrow = await newTodo(new Date("2097-07-16T08:00:00Z"));
    const yesterday = await newTodo(new Date("2097-07-14T08:00:00Z"));

    await sweep(now);

    for (const todo of [completed, tomorrow, yesterday]) {
      expect(jobsFor(todo.title)).toHaveLength(0);
    }
  });

  it("emails again when the start moves to another day", async () => {
    const todo = await newTodo(new Date("2097-07-15T08:00:00Z"));
    await sweep(now);

    await prisma.todo.update({
      where: { id: todo.id },
      data: { startsAt: new Date("2097-07-18T08:00:00Z") },
    });
    await sweep(new Date("2097-07-18T09:00:00Z"));
    await sweep(new Date("2097-07-18T10:00:00Z"));

    expect(jobsFor(todo.title)).toHaveLength(2);
  });

  it("names the assigner in the body only when there is one", async () => {
    const assigned = await newTodo(new Date("2097-07-15T08:00:00Z"), { assignerId: assigner.id });
    const own = await newTodo(new Date("2097-07-15T08:00:00Z"));

    await sweep(now);

    const [assignedEmail] = jobsFor(assigned.title).map(renderEmail);
    const [ownEmail] = jobsFor(own.title).map(renderEmail);
    expect(assignedEmail.subject).toBe(`your todo ${assigned.title} starts today`);
    expect(assignedEmail.text).toBe(
      `Please be informed your todo ${assigned.title} assigned by Ada starts today. Complete the todo by ${deadline.toDateString()}`,
    );
    expect(ownEmail.text).toBe(
      `Please be informed your todo ${own.title} starts today. Complete the todo by ${deadline.toDateString()}`,
    );
  });

  describe("day boundary in the scheduler time zone", () => {
    const lateEvening = new Date("2097-07-15T21:30:00Z");
    const afterMidnight = new Date("2097-07-15T22:30:00Z");

    it("treats 23:30 and 00:30 Warsaw time as different days", async () => {
      const todo = await newTodo(lateEvening);

      await sweep(new Date("2097-07-15T21:45:00Z"), "Europe/Warsaw");
      expect(jobsFor(todo.title)).toHaveLength(1);

      const nextDay = await newTodo(afterMidnight);
      await sweep(new Date("2097-07-15T21:59:00Z"), "Europe/Warsaw");
      await sweep(new Date("2097-07-15T22:45:00Z"), "Europe/Warsaw");
      expect(jobsFor(nextDay.title)).toHaveLength(1);
    });

    it("does not email a todo from 23:30 yesterday after Warsaw midnight", async () => {
      const todo = await newTodo(lateEvening);

      await sweep(afterMidnight, "Europe/Warsaw");

      expect(jobsFor(todo.title)).toHaveLength(0);
    });
  });

  describe("through the scheduler", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("sweeps when the scheduler starts", async () => {
      const todo = await newTodo(new Date("2097-07-15T08:00:00Z"));
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(now);
      const [job] = scheduledJobs(logger);

      job.start();
      await job.stop();

      expect(jobsFor(todo.title)).toHaveLength(1);
    });
  });
});
