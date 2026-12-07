import { Router } from "express";
import { requireAuth } from "../../auth/auth.middleware";
import { authorizeTodo } from "../todo.middleware";
import { todosSummary } from "./todo.summary.controller";

export const todoSummaryRouter = Router();

todoSummaryRouter.get("/", requireAuth, authorizeTodo("summary"), todosSummary);
