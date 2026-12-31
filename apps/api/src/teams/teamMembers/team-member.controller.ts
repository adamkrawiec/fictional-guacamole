import type { Request, Response } from "express";
import { prisma } from "../../db/prisma";
import { badRequest, conflict, notFound } from "../../http/responses";
import { TeamMemberAddService } from "./services/team-member-add.service";
import { toTeamMemberDto, toTeamMemberDtos } from "./team-member.dto";
import { teamMemberQuery } from "./team-member.query";
import type { AddTeamMemberBody } from "./team-member.schemas";

export const index = async (_req: Request, res: Response) => {
  const members = await teamMemberQuery(res.locals.team.id).all();

  res.json({ members: await toTeamMemberDtos(members, res.locals.user) });
};

export const create = async (
  req: Request<{ id: string }, unknown, AddTeamMemberBody>,
  res: Response,
) => {
  const result = await new TeamMemberAddService(res.locals.team.id, req.body.userId).call();

  if (!result.ok) {
    return result.reason === "alreadyMember"
      ? conflict(res, "User is already a member of this team")
      : badRequest(res, "User not found");
  }

  res.status(201).json({ member: await toTeamMemberDto(result.member, res.locals.user) });
};

export const destroy = async (req: Request<{ id: string; userId: string }>, res: Response) => {
  const { count } = await prisma.teamMember.deleteMany({
    where: { teamId: res.locals.team.id, userId: req.params.userId },
  });
  if (count === 0) return notFound(res, "User is not a member of this team");

  res.status(204).end();
};
