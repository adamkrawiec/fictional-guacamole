import type { Logger } from "pino";
import TodoDueTomorrowMailer from "../../emails/todos/todo-due-tomorrow.mailer";
import {
  findTodosDue,
  TodosDueTomorrow,
  TodosDueTomorrowReminderSent,
} from "../query/todo-deadline.query";
import { claimReminders } from "../reminders/claim-reminders";
import type { SweepResult } from "./todo-starts-sweep";

export async function sweepTodoDueTomorrow(timezone: string, logger: Logger): Promise<SweepResult> {
  const now = new Date();
  const todos = await findTodosDue({
    AND: [TodosDueTomorrow(now, timezone), { NOT: TodosDueTomorrowReminderSent(now, timezone) }],
  });
  const claimed = await claimReminders(
    "deadline_tomorrow",
    todos.map((todo) => ({ todoId: todo.id, forDate: todo.deadline })),
  );

  const sent = await Promise.all(
    todos
      .filter((todo) => claimed.has(todo.id))
      .map((todo) => new TodoDueTomorrowMailer(todo).enqueue()),
  );

  const result = { found: todos.length, enqueued: sent.filter(Boolean).length };
  logger.info(result, "todo due tomorrow sweep");
  return result;
}
