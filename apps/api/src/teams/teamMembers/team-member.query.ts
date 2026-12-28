import { prisma } from "../../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { teamMemberDtoInclude } from "./team-member.dto";

const byName = [
  { user: { name: "asc" } },
  { userId: "asc" },
] satisfies Prisma.TeamMemberOrderByWithRelationInput[];

export const teamMemberQuery = (teamId: number) => ({
  all: () =>
    prisma.teamMember.findMany({
      where: { teamId },
      orderBy: byName,
      include: teamMemberDtoInclude,
    }),
});
