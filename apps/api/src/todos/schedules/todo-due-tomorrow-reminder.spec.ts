import "../../env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../../db/prisma";
import type { TodoDueTomorrowEmailJob } from "../../emails/email-job.type";
import { renderEmail } from "../../emails/templates";
import { logger } from "../../logger";
import { recordedEmailJobs } from "../../queue/email-queue";
import { schedules } from "../../scheduler/schedules";
import { sweepTodoDueTomorrow } from "./todo-due-tomorrow-sweep";

const run = Date.now();
const owner = {
  id: `due-e2e-owner-${run}`,
  name: "Owner",
  email: `due-e2e-owner-${run}@example.com`,
};
const assigner = {
  id: `due-e2e-assigner-${run}`,
  name: "Ada",
  email: `due-e2e-assigner-${run}@example.com`,
};
const now = new Date("2097-08-15T06:00:00Z");
let counter = 0;

const newTodo = async (
  deadline: Date,
  {
    completedAt = null,
    assignerId = null,
  }: { completedAt?: Date | null; assignerId?: string | null } = {},
) =>
  prisma.todo.create({
    data: {
      title: `due-e2e-${run}-${++counter}`,
      deadline,
      completedAt,
      userId: owner.id,
      assignerId,
    },
  });

const jobsFor = (title: string) =>
  recordedEmailJobs.filter(
    (job): job is TodoDueTomorrowEmailJob =>
      job.type === "todo-due-tomorrow" && job.title === title,
  );

const sweep = (at: Date, timezone = "UTC") => {
  vi.setSystemTime(at);
  return sweepTodoDueTomorrow(timezone, logger);
};

beforeAll(async () => {
  await prisma.user.createMany({ data: [owner, assigner] });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [owner.id, assigner.id] } } });
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  await prisma.todo.deleteMany({ where: { userId: owner.id } });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("todo deadline tomorrow reminder", () => {
  it("emails the owner once, never the assigner", async () => {
    const todo = await newTodo(new Date("2097-08-16T12:00:00Z"), { assignerId: assigner.id });

    await sweep(now);
    await sweep(now);
    await sweep(new Date("2097-08-15T20:00:00Z"));

    expect(jobsFor(todo.title).map((job) => job.to)).toEqual([owner.email]);
    expect(recordedEmailJobs.some((job) => job.to === assigner.email)).toBe(false);
  });

  it("sends the subject and body from the ticket", async () => {
    const todo = await newTodo(new Date("2097-08-16T12:00:00Z"));

    await sweep(now);

    const [job] = jobsFor(todo.title);
    const email = renderEmail(job);
    expect(email.subject).toBe(`Todo due tomorrow: ${todo.title}`);
    expect(email.html).toContain(`your todo <b>${todo.title}</b> is due tomorrow`);
    expect(email.text).toBe(
      `This is to kindly remind you your todo ${todo.title} is due tomorrow. Please complete the todo before the deadline pass`,
    );
  });

  it("skips completed todos and todos due today or in two days", async () => {
    const completed = await newTodo(new Date("2097-08-16T12:00:00Z"), {
      completedAt: new Date("2097-08-14T09:00:00Z"),
    });
    const today = await newTodo(new Date("2097-08-15T12:00:00Z"));
    const inTwoDays = await newTodo(new Date("2097-08-17T12:00:00Z"));

    await sweep(now);

    for (const todo of [completed, today, inTwoDays]) {
      expect(jobsFor(todo.title)).toHaveLength(0);
    }
  });

  describe("day boundary in the scheduler time zone", () => {
    const warsawMorningRun = (day: string) => new Date(`${day}T04:00:00Z`);

    it("emails a todo due at 00:30 Warsaw time the Warsaw day before", async () => {
      const todo = await newTodo(new Date("2097-08-15T22:30:00Z"));

      await sweep(warsawMorningRun("2097-08-14"), "Europe/Warsaw");
      expect(jobsFor(todo.title)).toHaveLength(0);

      await sweep(warsawMorningRun("2097-08-15"), "Europe/Warsaw");
      expect(jobsFor(todo.title)).toHaveLength(1);
    });
  });

  describe("through the scheduler", () => {
    it("sweeps when the scheduler starts", async () => {
      const todo = await newTodo(new Date("2097-08-16T12:00:00Z"));
      vi.setSystemTime(now);
      const schedule = schedules(logger).find(({ name }) => name === "todo-due-tomorrow");

      schedule?.start();
      await schedule?.stop();

      expect(jobsFor(todo.title)).toHaveLength(1);
    });
  });
});
