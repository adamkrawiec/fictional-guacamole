import { prisma } from "../db/prisma";
import type { TodoReminderKind } from "../generated/prisma/client";

export async function claimReminder(
  todoId: number,
  kind: TodoReminderKind,
  forDate: Date,
): Promise<boolean> {
  const { count } = await prisma.todoReminder.createMany({
    data: [{ todoId, kind, forDate }],
    skipDuplicates: true,
  });
  return count === 1;
}
