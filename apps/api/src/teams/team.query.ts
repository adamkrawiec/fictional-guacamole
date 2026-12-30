import { prisma } from "../db/prisma";
import type { Prisma } from "../generated/prisma/client";
import { type PageParams, pageArgs } from "../http/pagination";
import { teamDtoInclude } from "./team.dto";

const oldestFirst = [
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.TeamOrderByWithRelationInput[];

export type TeamFilters = { managerId?: string };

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
  };
};
