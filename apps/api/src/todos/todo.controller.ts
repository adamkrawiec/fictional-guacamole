import type { Request, Response } from "express";
import type { AuthSession } from "../auth/auth.middleware";
import { prisma } from "../db/prisma";
import { paginationMeta, parsePageParams } from "../http/pagination";
import { badRequest } from "../http/responses";
import { todoDtoInclude, toTodoDto, toTodoDtos } from "./todo.dto";
import { parseTodoFilters, todoQuery } from "./todo.query";
import type { CreateTodoBody } from "./todo.schemas";

const listTodos = async (req: Request, res: Response, ownerId?: string) => {
  const page = parsePageParams(req.query);
  if (!page.ok) return badRequest(res, page.error);
  const filters = parseTodoFilters(req.query);
  if (!filters.ok) return badRequest(res, filters.error);

  const { todos, totalCount } = await todoQuery({ ...filters.value, ownerId }).page(page.value);

  res.json({
    todos: await toTodoDtos(todos, res.locals.user),
    pagination: paginationMeta(page.value, totalCount),
  });
};

export const todosIndex = (req: Request, res: Response) => listTodos(req, res);

export const todosSummary = async (req: Request, res: Response) => {
  const filters = parseTodoFilters(req.query);
  if (!filters.ok) return badRequest(res, filters.error);

  res.json({ summary: await todoQuery(filters.value).summary() });
};

export const myTodos = (req: Request, res: Response) => {
  const user: AuthSession["user"] = res.locals.user;
  return listTodos(req, res, user.id);
};

export const todoShow = async (_req: Request, res: Response) => {
  res.json({ todo: await toTodoDto(res.locals.todo, res.locals.user) });
};

export const createTodo = async (req: Request<unknown, unknown, CreateTodoBody>, res: Response) => {
  const assigner: AuthSession["user"] = res.locals.user;
  const { title, deadline, ownerId } = req.body;

  if (ownerId && !(await prisma.user.findUnique({ where: { id: ownerId } }))) {
    return badRequest(res, "Owner not found");
  }

  const todo = await prisma.todo.create({
    data: {
      title,
      deadline,
      userId: ownerId || assigner.id,
      assignerId: assigner.id,
    },
    include: todoDtoInclude,
  });

  res.status(201).json({ todo: await toTodoDto(todo, assigner) });
};

export const completeTodo = async (_req: Request, res: Response) => {
  const todo = await prisma.todo.update({
    where: { id: res.locals.todo.id },
    data: { completedAt: new Date() },
    include: todoDtoInclude,
  });

  res.json({ todo: await toTodoDto(todo, res.locals.user) });
};

export const updateTodo = async (_req: Request, res: Response) => {
  res.json({ todo: await toTodoDto(res.locals.todo, res.locals.user) });
};

export const destroyTodo = async (_req: Request, res: Response) => {
  await prisma.todo.delete({ where: { id: res.locals.todo.id } });
  res.status(204).end();
};
