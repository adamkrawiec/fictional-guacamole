import Joi from "joi";
import { escapeLikePattern } from "../db/like-pattern";
import { prisma } from "../db/prisma";
import type { Prisma } from "../generated/prisma/client";
import { type PageParams, pageArgs } from "../http/pagination";
import { todoDtoInclude } from "./todo.dto";

export const TODO_STATUS_FILTERS = ["completed", "overdue"] as const;
export type TodoStatusFilter = (typeof TODO_STATUS_FILTERS)[number];

export type TodoFilters = {
  ownerId?: string;
  title?: string;
  status?: TodoStatusFilter;
};

type QueryFilters = Pick<TodoFilters, "title" | "status" | "ownerId">;

const filtersSchema = Joi.object<QueryFilters>({
  title: Joi.string().trim().allow(""),
  status: Joi.string()
    .trim()
    .valid(...TODO_STATUS_FILTERS)
    .allow(""),
  ownerId: Joi.string().allow(""),
}).unknown(true);

export type ParsedTodoFilters = { ok: true; value: QueryFilters } | { ok: false; error: string };

export function parseTodoFilters(query: unknown): ParsedTodoFilters {
  const { value, error } = filtersSchema.validate(query ?? {});
  if (error) return { ok: false, error: error.message };

  return {
    ok: true,
    value: {
      title: value.title || undefined,
      status: value.status || undefined,
      ownerId: value.ownerId,
    },
  };
}

const statusWhere = (status: TodoStatusFilter, now: Date): Prisma.TodoWhereInput =>
  status === "completed"
    ? { completedAt: { not: null } }
    : { completedAt: null, deadline: { lt: now } };

const oldestFirst = [
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.TodoOrderByWithRelationInput[];

export const todoWhere = (
  { ownerId, title, status }: TodoFilters,
  now = new Date(),
): Prisma.TodoWhereInput => ({
  ...(ownerId ? { userId: ownerId } : {}),
  ...(title ? { title: { contains: escapeLikePattern(title), mode: "insensitive" } } : {}),
  ...(status ? statusWhere(status, now) : {}),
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
