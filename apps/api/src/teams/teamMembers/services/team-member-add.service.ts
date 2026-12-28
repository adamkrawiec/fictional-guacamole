import { prisma } from "../../../db/prisma";
import { Prisma, type Team, type User } from "../../../generated/prisma/client";
import { FOREIGN_KEY_VIOLATION, UNIQUE_VIOLATION } from "../../services/team-write-result";
import { teamMemberDtoInclude } from "../team-member.dto";

type AddedMember = Prisma.TeamMemberGetPayload<{ include: typeof teamMemberDtoInclude }>;

export type TeamMemberAddFailure = { ok: false; reason: "alreadyMember" | "userNotFound" };

export type TeamMemberAddResult = { ok: true; member: AddedMember } | TeamMemberAddFailure;

export class TeamMemberAddService {
  constructor(
    readonly teamId: Team["id"],
    readonly userId: User["id"],
  ) {}

  async call(): Promise<TeamMemberAddResult> {
    try {
      const member = await prisma.teamMember.create({
        data: { teamId: this.teamId, userId: this.userId },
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
