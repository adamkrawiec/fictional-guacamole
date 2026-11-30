import type { Todo, User } from "../generated/prisma/client";

export type TodoPersonDto = {
  id: string;
  name: string;
};

export type TodoStatus = "todo" | "overdue" | "completed";

export type TodoRefs = {
  markAsCompleted?: string;
};

export type TodoDto = {
  id: number;
  title: string;
  status: TodoStatus;
  deadline: string;
  completedAt: string | null;
  createdAt: string;
  owner: TodoPersonDto;
  assigner: TodoPersonDto | null;
  refs: TodoRefs;
};

type Person = Pick<User, "id" | "name">;

type TodoWithPeople = Pick<Todo, "id" | "title" | "deadline" | "completedAt" | "createdAt"> & {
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
  todo: Pick<Todo, "deadline" | "completedAt">,
  now = new Date(),
): TodoStatus => {
  if (todo.completedAt) return "completed";
  if (todo.deadline < now) return "overdue";
  return "todo";
};

export const todoPath = (id: number) => `/api/todos/${id}`;
export const markAsCompletedPath = (id: number) => `${todoPath(id)}/complete`;

const todoRefs = (todo: Pick<Todo, "id" | "completedAt">): TodoRefs =>
  todo.completedAt ? {} : { markAsCompleted: markAsCompletedPath(todo.id) };

export const toTodoDto = (todo: TodoWithPeople, now = new Date()): TodoDto => ({
  id: todo.id,
  title: todo.title,
  status: todoStatus(todo, now),
  deadline: todo.deadline.toISOString(),
  completedAt: todo.completedAt?.toISOString() ?? null,
  owner: toPersonDto(todo.user),
  assigner: todo.assigner ? toPersonDto(todo.assigner) : null,
  createdAt: todo.createdAt.toISOString(),
  refs: todoRefs(todo),
});

export const toTodoDtos = (todos: TodoWithPeople[], now = new Date()) =>
  todos.map((todo) => toTodoDto(todo, now));
