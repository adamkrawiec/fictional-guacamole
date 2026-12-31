import { prisma } from "../../db/prisma";
import type { TodoWithOwnerAndAssigner } from "../../db/types/todo.type";
import type { Prisma } from "../../generated/prisma/client";
import { startOfDay, startOfNextDay } from "../../helpers/time/start-of-day";

export type TodoStartingToday = TodoWithOwnerAndAssigner & { startsAt: Date };

const today = (now: Date, timezone: string) => ({
  gte: startOfDay(now, timezone),
  lt: startOfNextDay(now, timezone),
});

export const TodosStartingToday = (now: Date, timezone: string): Prisma.TodoWhereInput => ({
  completedAt: null,
  startsAt: today(now, timezone),
});

export const TodosStartedReminderSent = (now: Date, timezone: string): Prisma.TodoWhereInput => ({
  reminders: { some: { kind: "starts_today", forDate: today(now, timezone) } },
});

export async function findTodosStarting(
  where: Prisma.TodoWhereInput,
): Promise<TodoStartingToday[]> {
  const todos = await prisma.todo.findMany({
    where,
    include: { user: true, assigner: true },
    orderBy: { id: "asc" },
  });
  return todos as TodoStartingToday[];
}
