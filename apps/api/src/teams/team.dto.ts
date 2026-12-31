import type { AuthSession } from "../auth/auth.middleware";
import type { Team, User } from "../generated/prisma/client";
import { type DisplayRole, displayRole } from "../users/display-role";
import { userShowPath } from "../users/user.dto";
import { teamPolicy } from "./team.policy";

export type TeamManagerDto = {
  id: string;
  name: string;
  showPath: string;
  displayRole?: DisplayRole;
};

export type TeamAvailableActions = {
  editPath?: string;
  destroyPath?: string;
};

export type TeamDto = {
  id: number;
  name: string;
  manager: TeamManagerDto | null;
  url: string;
  availableActions: TeamAvailableActions;
};

type Viewer = AuthSession["user"];

type TeamWithManager = Pick<Team, "id" | "name" | "managerId"> & {
  manager: Pick<User, "id" | "name" | "role"> | null;
};

export const teamDtoInclude = {
  manager: { select: { id: true, name: true, role: true } },
} as const;

export const teamPath = (id: number) => `/teams/${id}`;

async function availableActions(
  team: TeamWithManager,
  viewer: Viewer,
): Promise<TeamAvailableActions> {
  const [canEdit, canDestroy] = await Promise.all([
    teamPolicy.update(viewer, team),
    teamPolicy.destroy(viewer, team),
  ]);
  const actions: TeamAvailableActions = {};
  if (canEdit) actions.editPath = `${teamPath(team.id)}/edit`;
  if (canDestroy) actions.destroyPath = `/api${teamPath(team.id)}`;
  return actions;
}

export const toTeamDto = async (team: TeamWithManager, viewer: Viewer): Promise<TeamDto> => ({
  id: team.id,
  name: team.name,
  manager: team.manager
    ? {
        id: team.manager.id,
        name: team.manager.name,
        showPath: userShowPath(team.manager.id),
        displayRole: displayRole({ role: team.manager.role, manager: true }),
      }
    : null,
  url: teamPath(team.id),
  availableActions: await availableActions(team, viewer),
});

export const toTeamDtos = (teams: TeamWithManager[], viewer: Viewer) =>
  Promise.all(teams.map((team) => toTeamDto(team, viewer)));
