import type { Request, Response } from "express";
import type { AuthSession } from "../auth/auth.middleware";
import { prisma } from "../db/prisma";
import { pageArgs, paginationMeta, parsePageParams } from "../http/pagination";
import { badRequest } from "../http/responses";
import { todoDtoInclude, toTodoDto, toTodoDtos } from "./todo.dto";
import type { CreateTodoBody } from "./todo.schemas";

export const todosIndex = async (req: Request, res: Response) => {
  const parsed = parsePageParams(req.query);
  if (!parsed.ok) return badRequest(res, parsed.error);
  const params = parsed.value;

  const [todos, totalCount] = await prisma.$transaction([
    prisma.todo.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: todoDtoInclude,
      ...pageArgs(params),
    }),
    prisma.todo.count(),
  ]);

  res.json({
    todos: await toTodoDtos(todos, res.locals.user),
    pagination: paginationMeta(params, totalCount),
  });
};

export const myTodos = async (req: Request, res: Response) => {
  const parsed = parsePageParams(req.query);
  if (!parsed.ok) return badRequest(res, parsed.error);
  const params = parsed.value;

  const user: AuthSession["user"] = res.locals.user;
  const where = { userId: user.id };

  const [todos, totalCount] = await prisma.$transaction([
    prisma.todo.findMany({
      where,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: todoDtoInclude,
      ...pageArgs(params),
    }),
    prisma.todo.count({ where }),
  ]);

  res.json({
    todos: await toTodoDtos(todos, res.locals.user),
    pagination: paginationMeta(params, totalCount),
  });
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
