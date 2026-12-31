import { request } from "./client";
import type { TeamDto, TeamMemberDto } from "./team-dto";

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

export const getTeam = async (id: string, signal?: AbortSignal) =>
  (await request<{ team: TeamDto }>(`/api/teams/${encodeURIComponent(id)}`, { signal })).team;

export const createTeam = async (values: TeamFormValues) =>
  (await request<{ team: TeamDto }>("/api/teams", { method: "POST", body: values })).team;

export const updateTeam = async (id: number, values: TeamFormValues) =>
  (await request<{ team: TeamDto }>(`/api/teams/${id}`, { method: "PATCH", body: values })).team;

export const deleteTeam = async (id: number) => {
  await request(`/api/teams/${id}`, { method: "DELETE" });
};

export const listTeamMembers = async (teamId: number, signal?: AbortSignal) =>
  (await request<{ members: TeamMemberDto[] }>(`/api/teams/${teamId}/members`, { signal })).members;

export const removeTeamMember = async (teamId: number, userId: string) => {
  await request(`/api/teams/${teamId}/members/${encodeURIComponent(userId)}`, { method: "DELETE" });
};

export const addTeamMember = async (teamId: number, userId: string) =>
  (
    await request<{ member: TeamMemberDto }>(`/api/teams/${teamId}/members`, {
      method: "POST",
      body: { userId },
    })
  ).member;
