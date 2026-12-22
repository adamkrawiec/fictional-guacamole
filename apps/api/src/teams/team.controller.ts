import type { Request, Response } from "express";
import { prisma } from "../db/prisma";
import { paginationMeta, parsePageParams } from "../http/pagination";
import { badRequest } from "../http/responses";
import { toTeamDtos } from "./team.dto";
import { teamQuery } from "./team.query";

export const index = async (req: Request, res: Response) => {
  const page = parsePageParams(req.query);
  if (!page.ok) return badRequest(res, page.error);

  const { teams, totalCount } = await teamQuery().page(page.value);

  res.json({ teams: toTeamDtos(teams), pagination: paginationMeta(page.value, totalCount) });
};

export const destroy = async (_req: Request, res: Response) => {
  await prisma.team.delete({ where: { id: res.locals.team.id } });
  res.status(204).end();
};
