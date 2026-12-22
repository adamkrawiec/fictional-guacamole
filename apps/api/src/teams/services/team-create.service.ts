import { prisma } from "../../db/prisma";
import { Prisma } from "../../generated/prisma/client";
import { teamDtoInclude } from "../team.dto";
import type { CreateTeamBody } from "../team.schemas";

const failures: Partial<Record<string, { status: 400 | 409; error: string }>> = {
  P2002: { status: 409, error: "A team with this name already exists" },
  P2003: { status: 400, error: "Manager not found" },
};

export const createTeam = async ({ name, managerId }: CreateTeamBody) => {
  try {
    const team = await prisma.team.create({
      data: { name, managerId: managerId ?? null },
      include: teamDtoInclude,
    });
    return { ok: true as const, team };
  } catch (err) {
    const failure =
      err instanceof Prisma.PrismaClientKnownRequestError ? failures[err.code] : undefined;
    if (!failure) throw err;
    return { ok: false as const, ...failure };
  }
};
