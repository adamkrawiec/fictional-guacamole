import { prisma } from "../../db/prisma";
import { Prisma } from "../../generated/prisma/client";
import { teamMemberDtoInclude } from "../team-member.dto";
import type { AddTeamMemberBody } from "../team-member.schemas";
import { FOREIGN_KEY_VIOLATION, UNIQUE_VIOLATION } from "./team-write-result";

type AddedMember = Prisma.TeamMemberGetPayload<{ include: typeof teamMemberDtoInclude }>;

export type TeamMemberAddFailure = { ok: false; reason: "alreadyMember" | "userNotFound" };

export type TeamMemberAddResult = { ok: true; member: AddedMember } | TeamMemberAddFailure;

export class TeamMemberAddService {
  constructor(
    readonly teamId: number,
    readonly attributes: AddTeamMemberBody,
  ) {}

  async call(): Promise<TeamMemberAddResult> {
    try {
      const member = await prisma.teamMember.create({
        data: { teamId: this.teamId, userId: this.attributes.userId },
        include: teamMemberDtoInclude,
      });
      return { ok: true, member };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === UNIQUE_VIOLATION) return { ok: false, reason: "alreadyMember" };
        if (err.code === FOREIGN_KEY_VIOLATION) return { ok: false, reason: "userNotFound" };
      }
      throw err;
    }
  }
}
