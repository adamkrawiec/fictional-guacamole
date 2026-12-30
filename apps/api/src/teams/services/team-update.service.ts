import { prisma } from "../../db/prisma";
import type { Prisma, Team } from "../../generated/prisma/client";
import { teamDtoInclude } from "../team.dto";
import type { UpdateTeamBody } from "../team.schemas";
import { lockTeamManager, syncManagerFlags } from "./sync-manager-flags";
import { type TeamWriteResult, toTeamWriteFailure } from "./team-write-result";

export class TeamUpdateService {
  constructor(
    readonly teamId: Team["id"],
    readonly attributes: UpdateTeamBody,
  ) {}

  async call(): Promise<TeamWriteResult> {
    try {
      const team = await prisma.$transaction(async (tx) => {
        if (this.attributes.managerId === undefined) return this.update(tx);

        const previousManagerId = await lockTeamManager(tx, this.teamId);
        const updated = await this.update(tx);
        await syncManagerFlags(tx, [previousManagerId, updated.managerId]);
        return updated;
      });
      return { ok: true, team };
    } catch (err) {
      return toTeamWriteFailure(err);
    }
  }

  private update(tx: Prisma.TransactionClient) {
    const { name, managerId } = this.attributes;

    return tx.team.update({
      where: { id: this.teamId },
      data: { name, managerId },
      include: teamDtoInclude,
    });
  }
}
