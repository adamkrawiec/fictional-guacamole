import type { AuthSession } from "../auth/auth.middleware";
import { prisma } from "../db/prisma";
import type { Prisma } from "../generated/prisma/client";
import { type PageParams, pageArgs } from "../http/pagination";
import { teamDtoInclude } from "./team.dto";
import { teamPolicy } from "./team.policy";

const oldestFirst = [
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.TeamOrderByWithRelationInput[];

type TeamFilters = {
  managerId?: string;
};

export const visibleTeamFilters = async (viewer: AuthSession["user"]): Promise<TeamFilters> =>
  (await teamPolicy.indexAll(viewer)) ? {} : { managerId: viewer.id };

export const teamQuery = ({ managerId }: TeamFilters = {}) => {
  const where: Prisma.TeamWhereInput = managerId === undefined ? {} : { managerId };

  return {
    page: async (params: PageParams) => {
      const [teams, totalCount] = await prisma.$transaction([
        prisma.team.findMany({
          where,
          orderBy: oldestFirst,
          include: teamDtoInclude,
          ...pageArgs(params),
        }),
        prisma.team.count({ where }),
      ]);
      return { teams, totalCount };
    },
    any: async () => (await prisma.team.findFirst({ where, select: { id: true } })) !== null,
  };
};
