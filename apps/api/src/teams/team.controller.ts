import type { Request, Response } from "express";
import { paginationMeta, parsePageParams } from "../http/pagination";
import { badRequest, conflict } from "../http/responses";
import { TeamCreateService } from "./services/team-create.service";
import { TeamDestroyService } from "./services/team-destroy.service";
import { TeamUpdateService } from "./services/team-update.service";
import type { TeamWriteFailure } from "./services/team-write-result";
import { toTeamDto, toTeamDtos } from "./team.dto";
import { teamQuery, visibleTeamFilters } from "./team.query";
import type { CreateTeamBody, UpdateTeamBody } from "./team.schemas";

const respondWithFailure = (res: Response, { reason }: TeamWriteFailure) =>
  reason === "nameTaken"
    ? conflict(res, "A team with this name already exists")
    : badRequest(res, "Manager not found");

export const index = async (req: Request, res: Response) => {
  const page = parsePageParams(req.query);
  if (!page.ok) return badRequest(res, page.error);

  const filters = await visibleTeamFilters(res.locals.user);
  const { teams, totalCount } = await teamQuery(filters).page(page.value);

  res.json({
    teams: await toTeamDtos(teams, res.locals.user),
    pagination: paginationMeta(page.value, totalCount),
  });
};

export const show = async (_req: Request, res: Response) => {
  res.json({ team: await toTeamDto(res.locals.team, res.locals.user) });
};

export const create = async (req: Request<unknown, unknown, CreateTeamBody>, res: Response) => {
  const result = await new TeamCreateService(req.body).call();

  if (!result.ok) return respondWithFailure(res, result);

  res.status(201).json({ team: await toTeamDto(result.team, res.locals.user) });
};

export const update = async (
  req: Request<{ id: string }, unknown, UpdateTeamBody>,
  res: Response,
) => {
  const result = await new TeamUpdateService(res.locals.team.id, req.body).call();
  if (!result.ok) return respondWithFailure(res, result);

  res.json({ team: await toTeamDto(result.team, res.locals.user) });
};

export const destroy = async (_req: Request, res: Response) => {
  await new TeamDestroyService(res.locals.team.id).call();
  res.status(204).end();
};
