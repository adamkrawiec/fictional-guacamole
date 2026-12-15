import type { AuthSession } from "../auth/auth.middleware";
import type { Todo, User } from "../generated/prisma/client";
import { todoPolicy } from "./todo.policy";

export type TodoPersonDto = {
  id: string;
  name: string;
};

export type TodoStatus = "todo" | "scheduled" | "overdue" | "completed";

export type TodoAvailableActions = {
  editPath?: string;
  completePath?: string;
  destroyPath?: string;
};

export type TodoDto = {
  id: number;
  title: string;
  status: TodoStatus;
  startsAt: string | null;
  deadline: string;
  completedAt: string | null;
  createdAt: string;
  owner: TodoPersonDto;
  assigner: TodoPersonDto | null;
  availableActions: TodoAvailableActions;
};

type Person = Pick<User, "id" | "name">;

type Viewer = AuthSession["user"] | undefined;

type TodoWithPeople = Pick<
  Todo,
  "id" | "title" | "startsAt" | "deadline" | "completedAt" | "createdAt" | "userId"
> & {
  user: Person;
  assigner: Person | null;
};

const personSelect = { select: { id: true, name: true } } as const;

export const todoDtoInclude = {
  user: personSelect,
  assigner: personSelect,
} as const;

const toPersonDto = (person: Person): TodoPersonDto => ({ id: person.id, name: person.name });

export const todoStatus = (
  todo: Pick<Todo, "startsAt" | "deadline" | "completedAt">,
  now = new Date(),
): TodoStatus => {
  if (todo.completedAt) return "completed";
  if (todo.deadline < now) return "overdue";
  if (todo.startsAt && todo.startsAt > now) return "scheduled";
  return "todo";
};

export const todoPath = (id: number) => `/api/todos/${id}`;
export const completeTodoPath = (id: number) => `${todoPath(id)}/complete`;

async function availableActions(
  todo: TodoWithPeople,
  viewer: Viewer,
): Promise<TodoAvailableActions> {
  if (!viewer) return {};

  const [canEdit, canComplete, canDestroy] = await Promise.all([
    todoPolicy.update(viewer, todo),
    todoPolicy.complete(viewer, todo),
    todoPolicy.destroy(viewer, todo),
  ]);
  const actions: TodoAvailableActions = {};
  if (canEdit) actions.editPath = todoPath(todo.id);
  if (canComplete) actions.completePath = completeTodoPath(todo.id);
  if (canDestroy) actions.destroyPath = todoPath(todo.id);
  return actions;
}

export const toTodoDto = async (
  todo: TodoWithPeople,
  viewer: Viewer,
  now = new Date(),
): Promise<TodoDto> => ({
  id: todo.id,
  title: todo.title,
  status: todoStatus(todo, now),
  startsAt: todo.startsAt?.toISOString() ?? null,
  deadline: todo.deadline.toISOString(),
  completedAt: todo.completedAt?.toISOString() ?? null,
  owner: toPersonDto(todo.user),
  assigner: todo.assigner ? toPersonDto(todo.assigner) : null,
  createdAt: todo.createdAt.toISOString(),
  availableActions: await availableActions(todo, viewer),
});

export const toTodoDtos = (todos: TodoWithPeople[], viewer: Viewer, now = new Date()) =>
  Promise.all(todos.map((todo) => toTodoDto(todo, viewer, now)));
