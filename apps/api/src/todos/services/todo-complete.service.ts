import { prisma } from "../../db/prisma";
import TodoCompletedAssignerMailer from "../../emails/todos/todo-completed-assigner.mailer";
import TodoCompletedMailer from "../../emails/todos/todo-completed.mailer";
import type { Todo } from "../../generated/prisma/client";

import type {
  CompletedTodoWithAssigner,
  CompletedTodoWithOwnerAndAssigner,
} from "../../db/types/todo.type";


const include = { user: true, assigner: true } as const;

const loadCompletedTodo = async (id: number): Promise<CompletedTodoWithOwnerAndAssigner> => {
  const todo = await prisma.todo.findUniqueOrThrow({ where: { id }, include });
  const { completedAt } = todo;
  if (!completedAt) throw new Error(`Todo ${id} is not completed`);

  return { ...todo, completedAt };
};

export class TodoCompleteService {
  constructor(
    readonly todo: Todo,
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

  private notify(todo: CompletedTodoWithOwnerAndAssigner) {
    if (!todo.completedAt) return [];
    const todoCompletedMailer = new TodoCompletedMailer(todo)
    todoCompletedMailer.enqueue()

    if (this.notifiesAssigner(todo)) {
      const assignerMailer = new TodoCompletedAssignerMailer(todo)
      assignerMailer.enqueue();

    }
  }

  private notifiesAssigner(
    todo: CompletedTodoWithOwnerAndAssigner,
  ): todo is CompletedTodoWithAssigner {
    return (
      todo.assigner !== null &&
      todo.assigner.id !== todo.userId
    );
  }
}
