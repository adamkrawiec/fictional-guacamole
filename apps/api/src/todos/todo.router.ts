import { Router } from "express";
import { loadSession, requireAuth } from "../auth/auth.middleware";
import { validateBody } from "../validation/validate-body";
import { todoSummaryRouter } from "./summary/todo.summary.router";
import {
  completeTodo,
  createTodo,
  destroyTodo,
  myTodos,
  todoShow,
  todosIndex,
  updateTodo,
} from "./todo.controller";
import { authorizeTodo, loadTodo, newTodo } from "./todo.middleware";
import { createTodoSchema } from "./todo.schemas";

const todosRouter = Router();

todosRouter.get("/", requireAuth, authorizeTodo("index"), todosIndex);
todosRouter.post(
  "/",
  requireAuth,
  validateBody(createTodoSchema),
  newTodo,
  authorizeTodo("create"),
  createTodo,
);
todosRouter.get("/my", requireAuth, authorizeTodo("myTodos"), myTodos);
todosRouter.use("/summary", todoSummaryRouter);
todosRouter.get("/:id", loadSession, loadTodo, todoShow);
todosRouter.put("/:id/complete", requireAuth, loadTodo, authorizeTodo("complete"), completeTodo);
todosRouter.put("/:id", requireAuth, loadTodo, authorizeTodo("update"), updateTodo);
todosRouter.delete("/:id", requireAuth, loadTodo, authorizeTodo("destroy"), destroyTodo);

export default todosRouter;
