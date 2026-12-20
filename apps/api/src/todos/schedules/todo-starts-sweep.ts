import type { Logger } from "pino";
import TodoStartsMailer from "../../emails/todos/todo-starts.mailer";
import {
  findTodosStarting,
  TodosStartedReminderSent,
  TodosStartingToday,
} from "../query/todo-starts.query";
import { claimReminders } from "../reminders/claim-reminders";

export type SweepResult = { found: number; enqueued: number };

export async function sweepTodoStarts(timezone: string, logger: Logger): Promise<SweepResult> {
  const now = new Date();
  const todos = await findTodosStarting({
    AND: [TodosStartingToday(now, timezone), { NOT: TodosStartedReminderSent(now, timezone) }],
  });
  const claimed = await claimReminders(
    "starts_today",
    todos.map((todo) => ({ todoId: todo.id, forDate: todo.startsAt })),
  );

  const sent = await Promise.all(
    todos
      .filter((todo) => claimed.has(todo.id))
      .map((todo) => new TodoStartsMailer(todo).enqueue()),
  );

  const result = { found: todos.length, enqueued: sent.filter(Boolean).length };
  logger.info(result, "todo starts sweep");
  return result;
}
