import { prisma } from "../db/prisma";
import type { Prisma } from "../generated/prisma/client";
import { type PageParams, pageArgs } from "../http/pagination";
import { teamDtoInclude } from "./team.dto";

const oldestFirst = [
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.TeamOrderByWithRelationInput[];

export const teamQuery = () => ({
  page: async (params: PageParams) => {
    const [teams, totalCount] = await prisma.$transaction([
      prisma.team.findMany({
        orderBy: oldestFirst,
        include: teamDtoInclude,
        ...pageArgs(params),
      }),
      prisma.team.count(),
    ]);
    return { teams, totalCount };
  },
});
