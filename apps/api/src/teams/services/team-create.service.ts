import { prisma } from "../../db/prisma";
import { teamDtoInclude } from "../team.dto";
import type { CreateTeamBody } from "../team.schemas";
import { type TeamWriteResult, toTeamWriteFailure } from "./team-write-result";

export class TeamCreateService {
  constructor(readonly attributes: CreateTeamBody) {}

  async call(): Promise<TeamWriteResult> {
    const { name, managerId } = this.attributes;

    try {
      const team = await prisma.team.create({
        data: { name, managerId: managerId ?? null },
        include: teamDtoInclude,
      });
      return { ok: true, team };
    } catch (err) {
      return toTeamWriteFailure(err);
    }
  }
}
