import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma";
import { forbidden, notFound } from "../http/responses";
import { type TeamAction, teamPolicy } from "./team.policy";

export const loadTeam = async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
  const id = Number(req.params.id);
  const team =
    Number.isSafeInteger(id) && id > 0 ? await prisma.team.findUnique({ where: { id } }) : null;
  if (!team) {
    notFound(res, "Team not found");
    return;
  }

  res.locals.team = team;
  next();
};

export const authorizeTeam =
  (action: TeamAction) => async (_req: Request, res: Response, next: NextFunction) => {
    if (await teamPolicy[action](res.locals.user, res.locals.team)) {
      next();
      return;
    }
    forbidden(res);
  };
