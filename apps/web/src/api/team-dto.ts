export type TeamManagerDto = {
  id: string;
  name: string;
  showPath?: string;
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

export type TeamMemberDto = {
  id: string;
  name: string;
};
