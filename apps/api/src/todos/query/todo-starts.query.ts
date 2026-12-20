import { prisma } from "../../db/prisma";
import type { TodoWithOwnerAndAssigner } from "../../db/types/todo.type";
import type { Prisma } from "../../generated/prisma/client";
import { startOfDay, startOfNextDay } from "../../helpers/time/start-of-day";

export type TodoStartingToday = TodoWithOwnerAndAssigner & { startsAt: Date };

export const todoStartsWhere = (now: Date, timezone: string): Prisma.TodoWhereInput => {
  const today = { gte: startOfDay(now, timezone), lt: startOfNextDay(now, timezone) };
  return {
    completedAt: null,
    startsAt: today,
    reminders: { none: { kind: "starts_today", forDate: today } },
  };
};

export async function todosStartingToday(
  now: Date,
  timezone: string,
): Promise<TodoStartingToday[]> {
  const todos = await prisma.todo.findMany({
    where: todoStartsWhere(now, timezone),
    include: { user: true, assigner: true },
    orderBy: { id: "asc" },
  });
  return todos as TodoStartingToday[];
}
