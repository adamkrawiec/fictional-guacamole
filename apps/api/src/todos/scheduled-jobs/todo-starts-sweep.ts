import type { Logger } from "pino";
import TodoStartsMailer from "../../emails/todos/todo-starts.mailer";
import { claimReminder } from "../../reminders/claim-reminder";
import { todosStartingToday } from "../query/todo-starts.query";

export type SweepResult = { found: number; enqueued: number };

export async function sweepTodoStarts(
  now: Date,
  timezone: string,
  logger: Logger,
): Promise<SweepResult> {
  const todos = await todosStartingToday(now, timezone);
  let enqueued = 0;

  for (const todo of todos) {
    if (!(await claimReminder(todo.id, "starts_today", todo.startsAt))) continue;
    if (await new TodoStartsMailer(todo).enqueue()) enqueued++;
  }

  const result = { found: todos.length, enqueued };
  logger.info(result, "todo starts sweep");
  return result;
}
