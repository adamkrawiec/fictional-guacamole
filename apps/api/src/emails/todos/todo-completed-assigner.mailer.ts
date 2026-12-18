import type { QueuedMailer } from "../queued-mailer";
import type { CompletedTodoWithAssigner } from "../../db/types/todo.type";
import { logger } from "../../logger";
import { enqueueEmail } from "../../queue/email-queue";
import type { TodoCompletedAssignerEmailJob } from "../email-job.type";

export default class TodoCompletedAssignerMailer implements QueuedMailer {
  todo: CompletedTodoWithAssigner;

  constructor(todo: CompletedTodoWithAssigner) {
    this.todo = todo;
  }

  enqueue() {
    enqueueEmail(this.job()).catch((err) => {
      logger.error(
        { err, module: "tood" },
        "could not enqueue email completed to assinger"
      );
    });
  }

  private job(): TodoCompletedAssignerEmailJob {
    return {
      type: "todo-completed-assigner",
      to: this.todo.assigner.email,
      ownerName: this.todo.user.name,
      title: this.todo.title,
      completedAt: this.todo.completedAt.toDateString(),
     }
  }
}