import type { Prisma, Todo, User } from "../../generated/prisma/client";

export type TodoWithOwner = Prisma.TodoGetPayload<{
  include: { user: true };
}>;

export type TodoWithAssigner = Prisma.TodoGetPayload<{
  include: { assigner: true };
}>;

export type TodoWithOwnerAndAssigner = TodoWithOwner & TodoWithAssigner;

export type CompletedTodo<T extends Todo = Todo> = T & { completedAt: Date };

export type CompletedtodoWithOwner = CompletedTodo & TodoWithOwner;

export type CompletedTodoWithOwnerAndAssigner = CompletedTodo & TodoWithOwnerAndAssigner;

export type CompletedTodoWithAssigner = CompletedTodoWithOwnerAndAssigner & { assigner: User };
