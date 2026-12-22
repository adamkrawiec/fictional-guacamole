import { prisma } from "../../db/prisma";
import { Prisma } from "../../generated/prisma/client";
import { teamDtoInclude } from "../team.dto";
import type { CreateTeamBody } from "../team.schemas";

const UNIQUE_VIOLATION = "P2002";
const FOREIGN_KEY_VIOLATION = "P2003";

type CreatedTeam = Prisma.TeamGetPayload<{ include: typeof teamDtoInclude }>;

export type TeamCreateResult =
  | { ok: true; team: CreatedTeam }
  | { ok: false; reason: "nameTaken" | "managerNotFound" };

export class TeamCreateService {
  constructor(readonly attributes: CreateTeamBody) {}

  async call(): Promise<TeamCreateResult> {
    const { name, managerId } = this.attributes;

    try {
      const team = await prisma.team.create({
        data: { name, managerId: managerId ?? null },
        include: teamDtoInclude,
      });
      return { ok: true, team };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === UNIQUE_VIOLATION) return { ok: false, reason: "nameTaken" };
        if (err.code === FOREIGN_KEY_VIOLATION) return { ok: false, reason: "managerNotFound" };
      }
      throw err;
    }
  }
}
