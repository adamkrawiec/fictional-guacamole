import { Prisma } from "../../generated/prisma/client";
import { FOREIGN_KEY_VIOLATION, UNIQUE_VIOLATION } from "../../prisma/error-codes";
import type { teamDtoInclude } from "../team.dto";

type WrittenTeam = Prisma.TeamGetPayload<{ include: typeof teamDtoInclude }>;

export type TeamWriteFailure = { ok: false; reason: "nameTaken" | "managerNotFound" };

export type TeamWriteResult = { ok: true; team: WrittenTeam } | TeamWriteFailure;

export const toTeamWriteFailure = (err: unknown): TeamWriteFailure => {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === UNIQUE_VIOLATION) return { ok: false, reason: "nameTaken" };
    if (err.code === FOREIGN_KEY_VIOLATION) return { ok: false, reason: "managerNotFound" };
  }
  throw err;
};
