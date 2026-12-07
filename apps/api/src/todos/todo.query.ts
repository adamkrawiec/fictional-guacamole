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

export type TodoSummary = {
  completed: number;
  overdue: number;
  total: number;
  percentage: number;
};

export const completionPercentage = (completed: number, total: number) =>
  total === 0 ? 0 : Math.round((completed / total) * 100);

export const todoQuery = ({ ownerId, title }: TodoFilters) => {
  const where: Prisma.TodoWhereInput = {
    ...(ownerId ? { userId: ownerId } : {}),
    ...(title ? { title: { contains: escapeLikePattern(title), mode: "insensitive" } } : {}),
  };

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
    summary: async (now = new Date()): Promise<TodoSummary> => {
      const [total, completed, overdue] = await Promise.all([
        prisma.todo.count({ where }),
        prisma.todo.count({ where: { AND: [where, { completedAt: { not: null } }] } }),
        prisma.todo.count({
          where: { AND: [where, { completedAt: null, deadline: { lt: now } }] },
        }),
      ]);
      return { completed, overdue, total, percentage: completionPercentage(completed, total) };
    },
  };
};
