import type { User } from "../../generated/prisma/client";

export type TeamMemberDto = {
  id: string;
  name: string;
};

type TeamMemberWithUser = {
  user: Pick<User, "id" | "name">;
};

export const teamMemberDtoInclude = {
  user: { select: { id: true, name: true } },
} as const;

export const toTeamMemberDto = ({ user }: TeamMemberWithUser): TeamMemberDto => ({
  id: user.id,
  name: user.name,
});

export const toTeamMemberDtos = (members: TeamMemberWithUser[]) => members.map(toTeamMemberDto);
