import { prisma } from "../../db/prisma";
import type { Team } from "../../generated/prisma/client";
import { lockTeamManager, syncManagerFlags } from "./sync-manager-flags";

export class TeamDestroyService {
  constructor(readonly teamId: Team["id"]) {}

  async call() {
    await prisma.$transaction(async (tx) => {
      const managerId = await lockTeamManager(tx, this.teamId);
      await tx.team.delete({ where: { id: this.teamId } });
      await syncManagerFlags(tx, [managerId]);
    });
  }
}
