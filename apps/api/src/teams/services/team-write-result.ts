import { Prisma } from "../../generated/prisma/client";
import type { teamDtoInclude } from "../team.dto";

export const UNIQUE_VIOLATION = "P2002";
export const FOREIGN_KEY_VIOLATION = "P2003";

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
