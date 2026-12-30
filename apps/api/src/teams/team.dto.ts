import type { AuthSession } from "../auth/auth.middleware";
import type { Team, User } from "../generated/prisma/client";
import { userShowPath } from "../users/user.dto";
import { teamPolicy } from "./team.policy";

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
  editPath?: string;
  deletePath?: string;
};

type Viewer = AuthSession["user"];

type TeamWithManager = Pick<Team, "id" | "name" | "managerId"> & {
  manager: Pick<User, "id" | "name"> | null;
};

export const teamDtoInclude = {
  manager: { select: { id: true, name: true } },
} as const;

export const teamPath = (id: number) => `/teams/${id}`;

export const teamEditPath = (id: number) => `${teamPath(id)}/edit`;
export const teamDeletePath = (id: number) => `/api${teamPath(id)}`;

export async function toTeamDto(team: TeamWithManager, viewer: Viewer): Promise<TeamDto> {
  const { id, name, manager } = team;
  const [canEdit, canDelete] = await Promise.all([
    teamPolicy.update(viewer, team),
    teamPolicy.destroy(viewer, team),
  ]);
  return {
    id,
    name,
    manager: manager
      ? { id: manager.id, name: manager.name, showPath: userShowPath(manager.id) }
      : null,
    url: teamPath(id),
    ...(canEdit && { editPath: teamEditPath(id) }),
    ...(canDelete && { deletePath: teamDeletePath(id) }),
  };
}

export const toTeamDtos = (teams: TeamWithManager[], viewer: Viewer) =>
  Promise.all(teams.map((team) => toTeamDto(team, viewer)));
