import { prisma } from "../../db/prisma";
import { teamDtoInclude } from "../team.dto";
import type { CreateTeamBody } from "../team.schemas";
import { syncManagerFlags } from "./sync-manager-flags";
import { type TeamWriteResult, toTeamWriteFailure } from "./team-write-result";

export class TeamCreateService {
  constructor(readonly attributes: CreateTeamBody) {}

  async call(): Promise<TeamWriteResult> {
    const { name, managerId } = this.attributes;

    try {
      const team = await prisma.$transaction(async (tx) => {
        const created = await tx.team.create({
          data: { name, managerId: managerId ?? null },
          include: teamDtoInclude,
        });
        await syncManagerFlags(tx, [created.managerId]);
        return created;
      });
      return { ok: true, team };
    } catch (err) {
      return toTeamWriteFailure(err);
    }
  }
}
