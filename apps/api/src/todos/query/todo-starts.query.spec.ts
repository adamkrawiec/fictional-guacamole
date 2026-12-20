import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { claimReminder } from "../../reminders/claim-reminders";
import {
  findTodosStarting,
  TodosStartedReminderSent,
  TodosStartingToday,
} from "./todo-starts.query";

const run = Date.now();
const ownerId = `todo-starts-query-owner-${run}`;
const assignerId = `todo-starts-query-assigner-${run}`;
const now = new Date("2098-03-10T12:00:00Z");

const newTodo = (startsAt: Date | null, completedAt: Date | null = null) =>
  prisma.todo.create({
    data: {
      title: `starts-query-${run}`,
      startsAt,
      completedAt,
      deadline: new Date("2098-12-24"),
      userId: ownerId,
      assignerId,
    },
  });

const idsWhere = async (where: Prisma.TodoWhereInput) =>
  (await findTodosStarting(where)).map((todo) => todo.id);

const foundIds = (timezone = "UTC") => idsWhere(TodosStartingToday(now, timezone));
const remindedIds = (timezone = "UTC") => idsWhere(TodosStartedReminderSent(now, timezone));

beforeAll(async () => {
  await prisma.user.createMany({
    data: [
      { id: ownerId, name: "Owner", email: `${ownerId}@example.com` },
      { id: assignerId, name: "Assigner", email: `${assignerId}@example.com` },
    ],
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [ownerId, assignerId] } } });
});

describe("TodosStartingToday", () => {
  it("finds a todo that started earlier today, with its owner and assigner", async () => {
    const todo = await newTodo(new Date("2098-03-10T08:00:00Z"));

    const found = (await findTodosStarting(TodosStartingToday(now, "UTC"))).find(
      ({ id }) => id === todo.id,
    );

    expect(found?.user.id).toBe(ownerId);
    expect(found?.assigner?.id).toBe(assignerId);
  });

  it("finds todos starting later today, up to the last minute of the day", async () => {
    const later = await newTodo(new Date("2098-03-10T18:00:00Z"));
    const lastMinute = await newTodo(new Date("2098-03-10T23:59:00Z"));

    const ids = await foundIds();
    expect(ids).toContain(later.id);
    expect(ids).toContain(lastMinute.id);
  });

  it("skips todos starting tomorrow or yesterday", async () => {
    const tomorrow = await newTodo(new Date("2098-03-11T00:00:00Z"));
    const yesterday = await newTodo(new Date("2098-03-09T23:00:00Z"));

    const ids = await foundIds();
    expect(ids).not.toContain(tomorrow.id);
    expect(ids).not.toContain(yesterday.id);
  });

  it("skips completed todos and todos without a start", async () => {
    const completed = await newTodo(
      new Date("2098-03-10T08:00:00Z"),
      new Date("2098-03-10T09:00:00Z"),
    );
    const noStart = await newTodo(null);

    const ids = await foundIds();
    expect(ids).not.toContain(completed.id);
    expect(ids).not.toContain(noStart.id);
  });

  it("decides what today is in the given time zone", async () => {
    const lateEveningWarsaw = await newTodo(new Date("2098-03-09T23:30:00Z"));

    expect(await foundIds("UTC")).not.toContain(lateEveningWarsaw.id);
    expect(await foundIds("Europe/Warsaw")).toContain(lateEveningWarsaw.id);
  });
});

describe("TodosStartedReminderSent", () => {
  it("matches a todo reminded today", async () => {
    const startsAt = new Date("2098-03-10T07:00:00Z");
    const reminded = await newTodo(startsAt);
    const notReminded = await newTodo(startsAt);
    await claimReminder(reminded.id, "starts_today", startsAt);

    const ids = await remindedIds();
    expect(ids).toContain(reminded.id);
    expect(ids).not.toContain(notReminded.id);
  });

  it("does not match a todo reminded on another day", async () => {
    const moved = await newTodo(new Date("2098-03-10T07:00:00Z"));
    await claimReminder(moved.id, "starts_today", new Date("2098-03-05T07:00:00Z"));

    expect(await remindedIds()).not.toContain(moved.id);
  });

  it("matches a todo reminded today whose start moved later the same day", async () => {
    const movedLater = await newTodo(new Date("2098-03-10T18:00:00Z"));
    await claimReminder(movedLater.id, "starts_today", new Date("2098-03-10T07:00:00Z"));

    expect(await remindedIds()).toContain(movedLater.id);
  });

  it("decides what today is in the given time zone", async () => {
    const startsAt = new Date("2098-03-09T23:30:00Z");
    const lateEveningWarsaw = await newTodo(startsAt);
    await claimReminder(lateEveningWarsaw.id, "starts_today", startsAt);

    expect(await remindedIds("UTC")).not.toContain(lateEveningWarsaw.id);
    expect(await remindedIds("Europe/Warsaw")).toContain(lateEveningWarsaw.id);
  });
});
