import { request } from "./client";
import type { UserDto } from "./user-dto";

export type UserFormValues = {
  name: string;
  email: string;
};

export type SavedUser = UserFormValues & { id: string };

export const listUsers = async ({ name }: { name?: string }, signal?: AbortSignal) =>
  (await request<{ users: UserDto[] }>("/api/users", { params: { name }, signal })).users;

export const getUser = async (id: string, signal?: AbortSignal) =>
  (await request<{ user: UserDto }>(`/api/users/${encodeURIComponent(id)}`, { signal })).user;

export const searchUsers = async (
  endpoint: string,
  name: string,
  signal?: AbortSignal,
  limit?: number,
) => (await request<{ users: UserDto[] }>(endpoint, { params: { name, limit }, signal })).users;

export const saveUser = async (
  endpoint: string,
  method: "POST" | "PATCH",
  values: UserFormValues,
) => (await request<{ user: SavedUser }>(endpoint, { method, body: values })).user;

export const deleteUser = async (deletePath: string) => {
  await request(deletePath, { method: "DELETE" });
};
