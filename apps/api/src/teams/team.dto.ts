import type { Team, User } from "../generated/prisma/client";
import { userShowPath } from "../users/user.dto";

export type TeamManagerDto = {
  id: string;
  name: string;
  showPath: string;
};

export type TeamDto = {
  id: number;
  name: string;
  manager: TeamManagerDto | null;
  url: string;
};

type TeamWithManager = Pick<Team, "id" | "name"> & {
  manager: Pick<User, "id" | "name"> | null;
};

export const teamDtoInclude = {
  manager: { select: { id: true, name: true } },
} as const;

export const teamPath = (id: number) => `/teams/${id}`;

export const toTeamDto = ({ id, name, manager }: TeamWithManager): TeamDto => ({
  id,
  name,
  manager: manager
    ? { id: manager.id, name: manager.name, showPath: userShowPath(manager.id) }
    : null,
  url: teamPath(id),
});

export const toTeamDtos = (teams: TeamWithManager[]) => teams.map(toTeamDto);
