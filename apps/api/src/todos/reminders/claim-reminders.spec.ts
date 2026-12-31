import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { claimReminder, claimReminders } from "./claim-reminders";

const run = Date.now();
const ownerId = `claim-reminders-owner-${run}`;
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

describe("claimReminders", () => {
  it("claims every todo in one batch and returns their ids", async () => {
    const [a, b] = [await newTodo(), await newTodo()];

    const claimed = await claimReminders("starts_today", [
      { todoId: a.id, forDate: startsAt },
      { todoId: b.id, forDate: startsAt },
    ]);

    expect(claimed).toEqual(new Set([a.id, b.id]));
    expect(await prisma.todoReminder.count({ where: { todoId: { in: [a.id, b.id] } } })).toBe(2);
  });

  it("returns only the todos not claimed before", async () => {
    const [done, fresh] = [await newTodo(), await newTodo()];
    await claimReminders("starts_today", [{ todoId: done.id, forDate: startsAt }]);

    const claimed = await claimReminders("starts_today", [
      { todoId: done.id, forDate: startsAt },
      { todoId: fresh.id, forDate: startsAt },
    ]);

    expect(claimed).toEqual(new Set([fresh.id]));
  });

  it("claims again for a different date", async () => {
    const todo = await newTodo();
    const movedTo = new Date("2099-06-02T09:00:00Z");
    await claimReminders("starts_today", [{ todoId: todo.id, forDate: startsAt }]);

    const claimed = await claimReminders("starts_today", [{ todoId: todo.id, forDate: movedTo }]);

    expect(claimed).toEqual(new Set([todo.id]));
  });

  it("gives each todo to only one of two concurrent claims", async () => {
    const todos = await Promise.all([newTodo(), newTodo(), newTodo()]);
    const claims = todos.map((todo) => ({ todoId: todo.id, forDate: startsAt }));

    const [first, second] = await Promise.all([
      claimReminders("starts_today", claims),
      claimReminders("starts_today", claims),
    ]);

    expect(first.size + second.size).toBe(3);
    expect([...first].filter((id) => second.has(id))).toEqual([]);
  });

  it("claims nothing for an empty batch", async () => {
    expect(await claimReminders("starts_today", [])).toEqual(new Set());
  });

  it("deletes the reminders with their todo", async () => {
    const todo = await newTodo();
    await claimReminders("starts_today", [{ todoId: todo.id, forDate: startsAt }]);

    await prisma.todo.delete({ where: { id: todo.id } });

    expect(await prisma.todoReminder.count({ where: { todoId: todo.id } })).toBe(0);
  });
});

describe("claimReminder", () => {
  it("claims a reminder only once", async () => {
    const todo = await newTodo();

    const first = await claimReminder(todo.id, "starts_today", startsAt);
    const second = await claimReminder(todo.id, "starts_today", startsAt);

    expect([first, second]).toEqual([true, false]);
    expect(await prisma.todoReminder.count({ where: { todoId: todo.id } })).toBe(1);
  });

  it("only one of two concurrent claims wins", async () => {
    const todo = await newTodo();

    const results = await Promise.all([
      claimReminder(todo.id, "starts_today", startsAt),
      claimReminder(todo.id, "starts_today", startsAt),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
  });
});
