import type { AuthSession } from "../../auth/auth.middleware";
import { prisma } from "../../db/prisma";
import type { EmailJob } from "../../emails/email-job";
import type { Todo } from "../../generated/prisma/client";
import { logger } from "../../logger";
import { enqueueEmail } from "../../queue/email-queue";

const personWithEmail = { select: { id: true, name: true, email: true } } as const;
const include = { user: personWithEmail, assigner: personWithEmail } as const;

type CompletedTodo = Awaited<ReturnType<typeof loadCompletedTodo>>;

const loadCompletedTodo = (id: number) => prisma.todo.findUniqueOrThrow({ where: { id }, include });

export class TodoCompleteService {
  constructor(
    readonly todo: Pick<Todo, "id">,
    readonly currentUser: AuthSession["user"],
  ) {}

  async call() {
    const { count } = await prisma.todo.updateMany({
      where: { id: this.todo.id, completedAt: null },
      data: { completedAt: new Date() },
    });
    const todo = await loadCompletedTodo(this.todo.id);

    if (count > 0) this.notify(todo);
    return todo;
  }

  private emailJobs(todo: CompletedTodo): EmailJob[] {
    if (!todo.completedAt) return [];
    const completedAt = todo.completedAt.toISOString();

    const jobs: EmailJob[] = [
      { type: "todo-completed", to: todo.user.email, title: todo.title, completedAt },
    ];
    if (this.notifiesAssigner(todo)) {
      jobs.push({
        type: "todo-completed-assigner",
        to: todo.assigner.email,
        ownerName: todo.user.name,
        title: todo.title,
        completedAt,
        completedByOwner: this.currentUser.id === todo.userId,
      });
    }
    return jobs;
  }

  private notifiesAssigner(
    todo: CompletedTodo,
  ): todo is CompletedTodo & { assigner: NonNullable<CompletedTodo["assigner"]> } {
    return (
      todo.assigner !== null &&
      todo.assigner.id !== todo.userId &&
      todo.assigner.id !== this.currentUser.id
    );
  }

  private notify(todo: CompletedTodo) {
    for (const job of this.emailJobs(todo)) {
      void enqueueEmail(job).catch((err) =>
        logger.error({ err, module: "todos" }, `could not enqueue the ${job.type} email`),
      );
    }
  }
}
