import Joi from "joi";
import { escapeLikePattern } from "../db/like-pattern";
import { prisma } from "../db/prisma";
import type { Prisma } from "../generated/prisma/client";
import { type PageParams, pageArgs } from "../http/pagination";
import { todoDtoInclude } from "./todo.dto";

export type TodoFilters = {
  ownerId?: string;
  title?: string;
};

const filtersSchema = Joi.object<Pick<TodoFilters, "title">>({
  title: Joi.string().trim().allow(""),
}).unknown(true);

export type ParsedTodoFilters =
  | { ok: true; value: Pick<TodoFilters, "title"> }
  | { ok: false; error: string };

export function parseTodoFilters(query: unknown): ParsedTodoFilters {
  const { value, error } = filtersSchema.validate(query ?? {});
  if (error) return { ok: false, error: error.message };
  return { ok: true, value: { title: value.title || undefined } };
}

const oldestFirst = [
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.TodoOrderByWithRelationInput[];

export const todoWhere = ({ ownerId, title }: TodoFilters): Prisma.TodoWhereInput => ({
  ...(ownerId ? { userId: ownerId } : {}),
  ...(title ? { title: { contains: escapeLikePattern(title), mode: "insensitive" } } : {}),
});

export const todoQuery = (filters: TodoFilters) => {
  const where = todoWhere(filters);

  return {
    where,
    page: async (params: PageParams) => {
      const [todos, totalCount] = await prisma.$transaction([
        prisma.todo.findMany({
          where,
          orderBy: oldestFirst,
          include: todoDtoInclude,
          ...pageArgs(params),
        }),
        prisma.todo.count({ where }),
      ]);
      return { todos, totalCount };
    },
  };
};
