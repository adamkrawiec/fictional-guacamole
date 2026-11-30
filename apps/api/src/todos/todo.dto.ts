import type { Todo, User } from "../generated/prisma/client";

export type TodoPersonDto = {
  id: string;
  name: string;
};

export type TodoDto = {
  id: number;
  title: string;
  deadline: string | null;
  completedAt: string | null;
  createdAt: string;
  owner: TodoPersonDto;
  assigner: TodoPersonDto | null;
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

export const toTodoDto = (todo: TodoWithPeople): TodoDto => ({
  id: todo.id,
  title: todo.title,
  deadline: todo.deadline?.toISOString() ?? null,
  completedAt: todo.completedAt?.toISOString() ?? null,
  owner: toPersonDto(todo.user),
  assigner: todo.assigner ? toPersonDto(todo.assigner) : null,
  createdAt: todo.createdAt.toISOString(),
});

export const toTodoDtos = (todos: TodoWithPeople[]) => todos.map(toTodoDto);
