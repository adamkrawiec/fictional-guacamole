import type { AuthSession } from "../../auth/auth.middleware";
import type { User } from "../../generated/prisma/client";
import { type DisplayRole, displayRole } from "../../users/display-role";
import { userShowPath } from "../../users/user.dto";
import { userPolicy } from "../../users/user.policy";

export type TeamMemberDto = {
  id: string;
  name: string;
  showPath?: string;
  displayRole?: DisplayRole;
};

type Viewer = AuthSession["user"];

type TeamMemberWithUser = {
  user: Pick<User, "id" | "name" | "role" | "manager">;
};

export const teamMemberDtoInclude = {
  user: { select: { id: true, name: true, role: true, manager: true } },
} as const;

export const toTeamMemberDto = async (
  { user }: TeamMemberWithUser,
  viewer: Viewer,
): Promise<TeamMemberDto> => ({
  id: user.id,
  name: user.name,
  showPath: (await userPolicy.show(viewer, user)) ? userShowPath(user.id) : undefined,
  displayRole: displayRole(user),
});

export const toTeamMemberDtos = (members: TeamMemberWithUser[], viewer: Viewer) =>
  Promise.all(members.map((member) => toTeamMemberDto(member, viewer)));
