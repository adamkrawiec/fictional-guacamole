import { Router } from "express";
import { loadSession, requireAuth } from "../auth/auth.middleware";
import { validateBody } from "../validation/validate-body";
import {
  completeTodo,
  createTodo,
  myTodos,
  todoShow,
  todosIndex,
  updateTodo,
} from "./todo.controller";
import { authorizeTodo, loadTodo, newTodo } from "./todo.middleware";
import { createTodoSchema } from "./todo.schemas";

const todosRouter = Router();

todosRouter.get("/", loadSession, todosIndex);
todosRouter.post(
  "/",
  requireAuth,
  validateBody(createTodoSchema),
  newTodo,
  authorizeTodo("create"),
  createTodo,
);
todosRouter.get("/my", requireAuth, authorizeTodo("myTodos"), myTodos);
todosRouter.get("/:id", loadSession, loadTodo, todoShow);
todosRouter.put("/:id/complete", requireAuth, loadTodo, authorizeTodo("complete"), completeTodo);
todosRouter.put("/:id", requireAuth, loadTodo, authorizeTodo("update"), updateTodo);

export default todosRouter;
