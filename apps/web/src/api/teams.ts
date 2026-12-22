import { request } from "./client";
import type { TeamDto } from "./team-dto";

export type TeamsPage = {
  teams: TeamDto[];
  pagination: { page: number; pageSize: number; totalCount: number; pageCount: number };
};

export const listTeams = ({ page }: { page: number }, signal?: AbortSignal) =>
  request<TeamsPage>("/api/teams", { params: { page }, signal });

export const deleteTeam = async (id: number) => {
  await request(`/api/teams/${id}`, { method: "DELETE" });
};
