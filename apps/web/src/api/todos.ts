import { request } from "./client";
import type { TodoDto, TodoStatusFilter } from "./todo-dto";
import { type TodoSummary, toTodoSummary } from "./todo-summary-dto";

export type TodosQuery = {
  page: number;
  title?: string;
  status?: TodoStatusFilter;
  ownerId?: string | null;
};

export type TodosPage = {
  todos: TodoDto[];
  pagination: { page: number; pageSize: number; totalCount: number; pageCount: number };
};

export type TodoSummaryFilters = { title?: string; ownerId?: string | null };

export type TodoFormValues = {
  title: string;
  startsAt: string;
  deadline: string;
  ownerId: string | null;
};

export type CreatedTodo = {
  id: number;
  title: string;
  startsAt: string | null;
  deadline: string | null;
  completedAt: string | null;
  createdAt: string;
  owner: { id: string; name: string };
  assigner: { id: string; name: string } | null;
};

export const listTodos = (
  endpoint: string,
  { page, title, status, ownerId }: TodosQuery,
  signal?: AbortSignal,
) => request<TodosPage>(endpoint, { params: { page, title, status, ownerId }, signal });

export const getTodoSummary = async (
  endpoint: string,
  { title, ownerId }: TodoSummaryFilters,
  signal?: AbortSignal,
): Promise<TodoSummary> =>
  toTodoSummary(await request<unknown>(endpoint, { params: { title, ownerId }, signal }));

export const createTodo = async (endpoint: string, { startsAt, ...values }: TodoFormValues) =>
  (
    await request<{ todo: CreatedTodo }>(endpoint, {
      method: "POST",
      body: startsAt ? { ...values, startsAt } : values,
    })
  ).todo;

export const completeTodo = async (completePath: string) => {
  await request(completePath, { method: "PUT" });
};
