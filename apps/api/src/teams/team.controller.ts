import type { Request, Response } from "express";
import { paginationMeta, parsePageParams } from "../http/pagination";
import { badRequest, conflict } from "../http/responses";
import { TeamCreateService } from "./services/team-create.service";
import { toTeamDto, toTeamDtos } from "./team.dto";
import { teamQuery } from "./team.query";
import type { CreateTeamBody } from "./team.schemas";

export const index = async (req: Request, res: Response) => {
  const page = parsePageParams(req.query);
  if (!page.ok) return badRequest(res, page.error);

  const { teams, totalCount } = await teamQuery().page(page.value);

  res.json({ teams: toTeamDtos(teams), pagination: paginationMeta(page.value, totalCount) });
};

export const create = async (req: Request<unknown, unknown, CreateTeamBody>, res: Response) => {
  const result = await new TeamCreateService(req.body).call();

  if (!result.ok) {
    return result.reason === "nameTaken"
      ? conflict(res, "A team with this name already exists")
      : badRequest(res, "Manager not found");
  }

  res.status(201).json({ team: toTeamDto(result.team) });
};
