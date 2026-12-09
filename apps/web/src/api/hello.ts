import { request } from "./client";

export const getHello = async (signal?: AbortSignal) =>
  (await request<{ message: string }>("/api", { signal })).message;
