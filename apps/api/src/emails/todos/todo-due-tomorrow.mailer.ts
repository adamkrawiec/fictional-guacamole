import type { TodoWithOwnerAndAssigner } from "../../db/types/todo.type";
import { logger } from "../../logger";
import { enqueueEmail } from "../../queue/email-queue";
import type { TodoDueTomorrowEmailJob } from "../email-job.type";
import type { QueuedMailer } from "../queued-mailer";

export default class TodoDueTomorrowMailer implements QueuedMailer {
  todo: TodoWithOwnerAndAssigner;

  constructor(todo: TodoWithOwnerAndAssigner) {
    this.todo = todo;
  }

  job(): TodoDueTomorrowEmailJob {
    return { type: "todo-due-tomorrow", to: this.todo.user.email, title: this.todo.title };
  }

  enqueue(): Promise<boolean> {
    return enqueueEmail(this.job()).then(
      () => true,
      (err) => {
        logger.error(
          { err, module: "todo", todoId: this.todo.id },
          "could not enqueue todo due tomorrow email",
        );
        return false;
      },
    );
  }
}
