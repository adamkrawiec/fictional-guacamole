import { prisma } from "../../db/prisma";
import type { TodoWithOwnerAndAssigner } from "../../db/types/todo.type";
import type { Prisma } from "../../generated/prisma/client";
import { startOfDay, startOfNextDay } from "../../helpers/time/start-of-day";

export type TodoStartingToday = TodoWithOwnerAndAssigner & { startsAt: Date };

export const todoStartsWhere = (now: Date, timezone: string): Prisma.TodoWhereInput => ({
  completedAt: null,
  startsAt: { gte: startOfDay(now, timezone), lt: startOfNextDay(now, timezone) },
});

export async function todosStartingToday(
  now: Date,
  timezone: string,
): Promise<TodoStartingToday[]> {
  const todos = await prisma.todo.findMany({
    where: todoStartsWhere(now, timezone),
    include: {
      user: true,
      assigner: true,
      reminders: { where: { kind: "starts_today" }, select: { forDate: true } },
    },
    orderBy: { id: "asc" },
  });

  return todos
    .filter(({ startsAt, reminders }) =>
      reminders.every((reminder) => reminder.forDate.getTime() !== startsAt?.getTime()),
    )
    .map(({ reminders: _, ...todo }) => todo as TodoStartingToday);
}
