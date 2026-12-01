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

  res.json({ todos: toTodoDtos(todos), pagination: paginationMeta(params, totalCount) });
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

  res.json({ todos: toTodoDtos(todos), pagination: paginationMeta(params, totalCount) });
};

export const todoShow = async (req: Request<{ id: string }>, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const todo = await prisma.todo.findFirstOrThrow({ where: { id }, include: todoDtoInclude });
  res.json({ todo: toTodoDto(todo) });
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

  res.status(201).json({ todo: toTodoDto(todo) });
};

export const completeTodo = async (req: Request<{ id: string }>, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const todo = await prisma.todo.findFirstOrThrow({ where: { id }, include: todoDtoInclude });
  // todo.completedAt = new Date();
  const updated = await prisma.todo.update({
    where: { id: todo.id },
    data: { completedAt: new Date() },
  });

  res.json({ todo: toTodoDto(todo) });
};

export const updateTodo = async (req: Request<{ id: string }>, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const todo = await prisma.todo.findFirstOrThrow({ where: { id }, include: todoDtoInclude });
  res.json({ todo: toTodoDto(todo) });
};
