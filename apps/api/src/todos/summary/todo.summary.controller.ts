import type { Request, Response } from "express";
import { badRequest } from "../../http/responses";
import { parseTodoFilters } from "../todo.query";
import { todoSummaryQuery } from "./todo.summary.query";

export const todosSummary = async (req: Request, res: Response) => {
  const filters = parseTodoFilters(req.query);
  if (!filters.ok) return badRequest(res, filters.error);

  res.json({ summary: await todoSummaryQuery(filters.value).summary() });
};
