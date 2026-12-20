import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { claimReminders } from "../../reminders/claim-reminders";
import { todosStartingToday } from "./todo-starts.query";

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

const foundIds = async (timezone = "UTC") =>
  (await todosStartingToday(now, timezone)).map((todo) => todo.id);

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

describe("todosStartingToday", () => {
  it("finds a todo that started earlier today, with its owner and assigner", async () => {
    const todo = await newTodo(new Date("2098-03-10T08:00:00Z"));

    const found = (await todosStartingToday(now, "UTC")).find(({ id }) => id === todo.id);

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

  it("skips a todo already reminded for this start, but not for an earlier one", async () => {
    const startsAt = new Date("2098-03-10T07:00:00Z");
    const reminded = await newTodo(startsAt);
    await claimReminders("starts_today", [{ todoId: reminded.id, forDate: startsAt }]);
    const moved = await newTodo(startsAt);
    await claimReminders("starts_today", [
      { todoId: moved.id, forDate: new Date("2098-03-05T07:00:00Z") },
    ]);

    const ids = await foundIds();
    expect(ids).not.toContain(reminded.id);
    expect(ids).toContain(moved.id);
  });

  it("skips a todo reminded today whose start moved later the same day", async () => {
    const movedLater = await newTodo(new Date("2098-03-10T18:00:00Z"));
    await claimReminders("starts_today", [
      { todoId: movedLater.id, forDate: new Date("2098-03-10T07:00:00Z") },
    ]);

    expect(await foundIds()).not.toContain(movedLater.id);
  });

  it("decides what today is in the given time zone", async () => {
    const lateEveningWarsaw = await newTodo(new Date("2098-03-09T23:30:00Z"));

    expect(await foundIds("UTC")).not.toContain(lateEveningWarsaw.id);
    expect(await foundIds("Europe/Warsaw")).toContain(lateEveningWarsaw.id);
  });
});
