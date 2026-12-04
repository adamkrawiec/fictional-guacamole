import type { NextFunction, Request, Response } from "express";
import type { AuthSession } from "../auth/auth.middleware";
import { prisma } from "../db/prisma";
import { forbidden, notFound } from "../http/responses";
import { todoDtoInclude } from "./todo.dto";
import { type TodoAction, todoPolicy } from "./todo.policy";
import type { CreateTodoBody } from "./todo.schemas";

export const loadTodo = async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
  const id = Number(req.params.id);
  const todo = Number.isInteger(id)
    ? await prisma.todo.findUnique({ where: { id }, include: todoDtoInclude })
    : null;
  if (!todo) {
    notFound(res, "Todo not found");
    return;
  }

  res.locals.todo = todo;
  next();
};

export const newTodo = (
  req: Request<unknown, unknown, CreateTodoBody>,
  res: Response,
  next: NextFunction,
) => {
  const user: AuthSession["user"] = res.locals.user;
  res.locals.todo = { userId: req.body.ownerId || user.id };
  next();
};

export const authorizeTodo =
  (action: TodoAction) => async (_req: Request, res: Response, next: NextFunction) => {
    if (await todoPolicy[action](res.locals.user, res.locals.todo)) {
      next();
      return;
    }
    forbidden(res);
  };
