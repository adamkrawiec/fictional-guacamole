import { prisma } from "../../db/prisma";
import { type TodoFilters, todoWhere } from "../todo.query";

export type TodoSummary = {
  completed: number;
  overdue: number;
  total: number;
  percentage: number;
};

export const completionPercentage = (completed: number, total: number) =>
  total === 0 ? 0 : Math.floor((completed / total) * 100);

export const todoSummaryQuery = (filters: TodoFilters) => {
  const where = todoWhere(filters);

  return {
    where,
    summary: async (now = new Date()): Promise<TodoSummary> => {
      const scoped = todoWhere(filters, now);
      const [total, completed, overdue] = await Promise.all([
        prisma.todo.count({ where: scoped }),
        prisma.todo.count({ where: { AND: [scoped, { completedAt: { not: null } }] } }),
        prisma.todo.count({
          where: { AND: [scoped, { completedAt: null, deadline: { lt: now } }] },
        }),
      ]);
      return { completed, overdue, total, percentage: completionPercentage(completed, total) };
    },
  };
};
