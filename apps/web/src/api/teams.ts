import { request } from "./client";
import type { TeamDto } from "./team-dto";

export type TeamsPage = {
  teams: TeamDto[];
  pagination: { page: number; pageSize: number; totalCount: number; pageCount: number };
};

export type TeamFormValues = {
  name: string;
  managerId: string | null;
};

export const listTeams = ({ page }: { page: number }, signal?: AbortSignal) =>
  request<TeamsPage>("/api/teams", { params: { page }, signal });

export const createTeam = async (values: TeamFormValues) =>
  (await request<{ team: TeamDto }>("/api/teams", { method: "POST", body: values })).team;

export const deleteTeam = async (id: number) => {
  await request(`/api/teams/${id}`, { method: "DELETE" });
};
