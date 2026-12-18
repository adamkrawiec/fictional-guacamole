import type { CompletedtodoWithOwner } from "../../db/types/todo.type";
import { logger } from "../../logger";
import { enqueueEmail } from "../../queue/email-queue";
import type { TodoCompletedEmailJob } from "../email-job.type";
import { QueuedMailer } from "../queued-mailer";

export default class TodoCompletedMailer implements QueuedMailer {
  todo: CompletedtodoWithOwner;

  constructor(todo: CompletedtodoWithOwner) {
    this.todo = todo;
  }

  job(): TodoCompletedEmailJob {
    return {
      type: "todo-completed",
      to: this.todo.user.email,
      title: this.todo.title,
      completedAt: this.todo.completedAt.toDateString()
    }
  }

  enqueue() {
    enqueueEmail(this.job()).catch((err) => {
      logger.error(
        { err, module: "tood" },
        "could not enqueue email completed to assinger"
      );
    })
  }
}