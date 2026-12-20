import { prisma } from "../../db/prisma";
import type { TodoReminderKind } from "../../generated/prisma/client";

export type ReminderClaim = { todoId: number; forDate: Date };

export async function claimReminders(
  kind: TodoReminderKind,
  claims: ReminderClaim[],
): Promise<Set<number>> {
  if (claims.length === 0) return new Set();

  const claimed = await prisma.todoReminder.createManyAndReturn({
    data: claims.map(({ todoId, forDate }) => ({ todoId, kind, forDate })),
    skipDuplicates: true,
    select: { todoId: true },
  });
  return new Set(claimed.map(({ todoId }) => todoId));
}

export async function claimReminder(
  todoId: number,
  kind: TodoReminderKind,
  forDate: Date,
): Promise<boolean> {
  const claimed = await claimReminders(kind, [{ todoId, forDate }]);
  return claimed.has(todoId);
}
