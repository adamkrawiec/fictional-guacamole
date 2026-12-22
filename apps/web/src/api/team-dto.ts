export type TeamManagerDto = {
  id: string;
  name: string;
};

export type TeamDto = {
  id: number;
  name: string;
  manager: TeamManagerDto | null;
  url: string;
};
