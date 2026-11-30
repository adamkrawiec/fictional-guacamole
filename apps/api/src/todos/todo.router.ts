import { Router } from "express";
import { requireAuth, requirePermission } from "../auth/auth.middleware";
import { validateBody } from "../validation/validate-body";
import {
  createTodo,
  todoShow,
  todosIndex,
  completeTodo,
  updateTodo,
  myTodos,
} from "./todo.controller";
import { createTodoSchema } from "./todo.schemas";

const todosRouter = Router();

todosRouter.get("/", todosIndex);
todosRouter.post(
  "/",
  requireAuth,
  requirePermission({ todo: ["create"] }),
  validateBody(createTodoSchema),
  createTodo,
);
todosRouter.get("/my", requireAuth, myTodos);
todosRouter.get("/:id", todoShow);
todosRouter.put("/:id/complete", completeTodo);
todosRouter.put("/:id", updateTodo);

export default todosRouter;
