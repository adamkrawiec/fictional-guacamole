export type TeamManagerDto = {
  id: string;
  name: string;
  showPath?: string;
};

export type TeamDto = {
  id: number;
  name: string;
  manager: TeamManagerDto | null;
  url: string;
  editPath?: string;
  deletePath?: string;
};

export type TeamMemberDto = {
  id: string;
  name: string;
};
