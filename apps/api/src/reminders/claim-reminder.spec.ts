import "../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db/prisma";
import { claimReminder } from "./claim-reminder";

const run = Date.now();
const ownerId = `claim-reminder-owner-${run}`;
const startsAt = new Date("2099-06-01T09:00:00Z");

const newTodo = () =>
  prisma.todo.create({
    data: { title: "Plan the trip", startsAt, deadline: new Date("2099-12-24"), userId: ownerId },
  });

beforeAll(async () => {
  await prisma.user.create({
    data: { id: ownerId, name: "Owner", email: `${ownerId}@example.com` },
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: ownerId } });
});

describe("claimReminder", () => {
  it("claims a reminder only once", async () => {
    const todo = await newTodo();

    const first = await claimReminder(todo.id, "starts_today", startsAt);
    const second = await claimReminder(todo.id, "starts_today", startsAt);

    expect([first, second]).toEqual([true, false]);
    expect(await prisma.todoReminder.count({ where: { todoId: todo.id } })).toBe(1);
  });

  it("claims again for a different date", async () => {
    const todo = await newTodo();
    const movedTo = new Date("2099-06-02T09:00:00Z");

    expect(await claimReminder(todo.id, "starts_today", startsAt)).toBe(true);
    expect(await claimReminder(todo.id, "starts_today", movedTo)).toBe(true);
  });

  it("only one of two concurrent claims wins", async () => {
    const todo = await newTodo();

    const results = await Promise.all([
      claimReminder(todo.id, "starts_today", startsAt),
      claimReminder(todo.id, "starts_today", startsAt),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("deletes the reminders with their todo", async () => {
    const todo = await newTodo();
    await claimReminder(todo.id, "starts_today", startsAt);

    await prisma.todo.delete({ where: { id: todo.id } });

    expect(await prisma.todoReminder.count({ where: { todoId: todo.id } })).toBe(0);
  });
});
