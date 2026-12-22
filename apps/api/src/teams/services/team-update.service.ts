import { prisma } from "../../db/prisma";
import type { Team } from "../../generated/prisma/client";
import { teamDtoInclude } from "../team.dto";
import type { UpdateTeamBody } from "../team.schemas";
import { type TeamWriteResult, toTeamWriteFailure } from "./team-write-result";

export class TeamUpdateService {
  constructor(
    readonly teamId: Team["id"],
    readonly attributes: UpdateTeamBody,
  ) {}

  async call(): Promise<TeamWriteResult> {
    const { name, managerId } = this.attributes;

    try {
      const team = await prisma.team.update({
        where: { id: this.teamId },
        data: { name, managerId },
        include: teamDtoInclude,
      });
      return { ok: true, team };
    } catch (err) {
      return toTeamWriteFailure(err);
    }
  }
}
