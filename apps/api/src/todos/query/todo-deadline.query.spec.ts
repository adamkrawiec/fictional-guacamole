import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { claimReminder } from "../reminders/claim-reminders";
import {
  findTodosDue,
  TodosDueTomorrow,
  TodosDueTomorrowReminderSent,
} from "./todo-deadline.query";

const run = Date.now();
const ownerId = `todo-deadline-query-owner-${run}`;
const assignerId = `todo-deadline-query-assigner-${run}`;
const now = new Date("2098-05-10T12:00:00Z");

const newTodo = (deadline: Date, completedAt: Date | null = null) =>
  prisma.todo.create({
    data: { title: `deadline-query-${run}`, deadline, completedAt, userId: ownerId, assignerId },
  });

const idsWhere = async (where: Prisma.TodoWhereInput) =>
  (await findTodosDue(where)).map((todo) => todo.id);

const foundIds = (timezone = "UTC") => idsWhere(TodosDueTomorrow(now, timezone));
const remindedIds = (timezone = "UTC") => idsWhere(TodosDueTomorrowReminderSent(now, timezone));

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

describe("TodosDueTomorrow", () => {
  it("finds a todo due tomorrow, with its owner and assigner", async () => {
    const todo = await newTodo(new Date("2098-05-11T12:00:00Z"));

    const found = (await findTodosDue(TodosDueTomorrow(now, "UTC"))).find(
      ({ id }) => id === todo.id,
    );

    expect(found?.user.id).toBe(ownerId);
    expect(found?.assigner?.id).toBe(assignerId);
  });

  it("finds todos due from the first to the last minute of tomorrow", async () => {
    const first = await newTodo(new Date("2098-05-11T00:00:00Z"));
    const last = await newTodo(new Date("2098-05-11T23:59:00Z"));

    const ids = await foundIds();
    expect(ids).toContain(first.id);
    expect(ids).toContain(last.id);
  });

  it("skips todos due today, overdue or due the day after tomorrow", async () => {
    const today = await newTodo(new Date("2098-05-10T23:59:00Z"));
    const overdue = await newTodo(new Date("2098-05-09T12:00:00Z"));
    const later = await newTodo(new Date("2098-05-12T00:00:00Z"));

    const ids = await foundIds();
    expect(ids).not.toContain(today.id);
    expect(ids).not.toContain(overdue.id);
    expect(ids).not.toContain(later.id);
  });

  it("skips completed todos", async () => {
    const completed = await newTodo(
      new Date("2098-05-11T12:00:00Z"),
      new Date("2098-05-10T09:00:00Z"),
    );

    expect(await foundIds()).not.toContain(completed.id);
  });

  it("decides what tomorrow is in the given time zone", async () => {
    const lateEveningWarsaw = await newTodo(new Date("2098-05-10T22:30:00Z"));

    expect(await foundIds("UTC")).not.toContain(lateEveningWarsaw.id);
    expect(await foundIds("Europe/Warsaw")).toContain(lateEveningWarsaw.id);
  });
});

describe("TodosDueTomorrowReminderSent", () => {
  it("matches a todo reminded about tomorrow's deadline", async () => {
    const deadline = new Date("2098-05-11T12:00:00Z");
    const reminded = await newTodo(deadline);
    const notReminded = await newTodo(deadline);
    await claimReminder(reminded.id, "deadline_tomorrow", deadline);

    const ids = await remindedIds();
    expect(ids).toContain(reminded.id);
    expect(ids).not.toContain(notReminded.id);
  });

  it("does not match a todo reminded about an earlier deadline", async () => {
    const moved = await newTodo(new Date("2098-05-11T12:00:00Z"));
    await claimReminder(moved.id, "deadline_tomorrow", new Date("2098-05-05T12:00:00Z"));

    expect(await remindedIds()).not.toContain(moved.id);
  });

  it("does not match a todo with only a starts today reminder", async () => {
    const deadline = new Date("2098-05-11T12:00:00Z");
    const todo = await newTodo(deadline);
    await claimReminder(todo.id, "starts_today", deadline);

    expect(await remindedIds()).not.toContain(todo.id);
  });

  it("matches a todo whose deadline moved later the same day", async () => {
    const movedLater = await newTodo(new Date("2098-05-11T18:00:00Z"));
    await claimReminder(movedLater.id, "deadline_tomorrow", new Date("2098-05-11T12:00:00Z"));

    expect(await remindedIds()).toContain(movedLater.id);
  });
});
