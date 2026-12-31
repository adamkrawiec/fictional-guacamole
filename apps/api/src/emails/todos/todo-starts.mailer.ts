import type { TodoWithOwnerAndAssigner } from "../../db/types/todo.type";
import { logger } from "../../logger";
import { enqueueEmail } from "../../queue/email-queue";
import type { TodoStartsEmailJob } from "../email-job.type";
import type { QueuedMailer } from "../queued-mailer";

export default class TodoStartsMailer implements QueuedMailer {
  todo: TodoWithOwnerAndAssigner;

  constructor(todo: TodoWithOwnerAndAssigner) {
    this.todo = todo;
  }

  job(): TodoStartsEmailJob {
    const job: TodoStartsEmailJob = {
      type: "todo-starts",
      to: this.todo.user.email,
      title: this.todo.title,
      deadline: this.todo.deadline.toDateString(),
    };
    if (this.todo.assigner) job.assignerName = this.todo.assigner.name;
    return job;
  }

  enqueue(): Promise<boolean> {
    return enqueueEmail(this.job()).then(
      () => true,
      (err) => {
        logger.error(
          { err, module: "todo", todoId: this.todo.id },
          "could not enqueue todo starts email",
        );
        return false;
      },
    );
  }
}
