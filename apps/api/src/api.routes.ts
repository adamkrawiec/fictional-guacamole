import { Router } from "express";
import * as controller from "./app.controller";
import { notFound } from "./http/responses";
import teamsRouter from "./teams/team.router";
import todosRouter from "./todos/todo.router";
import usersRouter from "./users/user.router";

export const api = Router();

api.get("/", controller.hello);
api.get("/test", controller.test);
api.use("/teams", teamsRouter);
api.use("/todos", todosRouter);
api.use("/users", usersRouter);

api.use((_req, res) => {
  notFound(res);
});
