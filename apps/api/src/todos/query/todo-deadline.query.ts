import { prisma } from "../../db/prisma";
import type { TodoWithOwnerAndAssigner } from "../../db/types/todo.type";
import type { Prisma } from "../../generated/prisma/client";
import { startOfNextDay } from "../../helpers/time/start-of-day";

const tomorrow = (now: Date, timezone: string) => {
  const start = startOfNextDay(now, timezone);
  return { gte: start, lt: startOfNextDay(start, timezone) };
};

export const TodosDueTomorrow = (now: Date, timezone: string): Prisma.TodoWhereInput => ({
  completedAt: null,
  deadline: tomorrow(now, timezone),
});

export const TodosDueTomorrowReminderSent = (
  now: Date,
  timezone: string,
): Prisma.TodoWhereInput => ({
  reminders: { some: { kind: "deadline_tomorrow", forDate: tomorrow(now, timezone) } },
});

export function findTodosDue(where: Prisma.TodoWhereInput): Promise<TodoWithOwnerAndAssigner[]> {
  return prisma.todo.findMany({
    where,
    include: { user: true, assigner: true },
    orderBy: { id: "asc" },
  });
}
