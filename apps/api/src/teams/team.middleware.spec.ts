import "../env";
import type { NextFunction, Request, Response } from "express";
import { afterAll, describe, expect, it, vi } from "vitest";
import { prisma } from "../db/prisma";
import { authorizeTeam, loadTeam } from "./team.middleware";

const run = Date.now();

afterAll(async () => {
  await prisma.team.deleteMany({ where: { name: { startsWith: `team-middleware-${run}` } } });
});

const response = (locals: Record<string, unknown> = {}) => {
  const res = { locals, status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res as unknown as Response & { status: ReturnType<typeof vi.fn> };
};

const request = (id: string) => ({ params: { id } }) as Request<{ id: string }>;

describe("loadTeam", () => {
  it("puts the team with its manager in res.locals.team", async () => {
    const team = await prisma.team.create({ data: { name: `team-middleware-${run}-a` } });
    const res = response();
    const next = vi.fn() as NextFunction;

    await loadTeam(request(String(team.id)), res, next);

    expect(next).toHaveBeenCalled();
    expect(res.locals.team).toMatchObject({ id: team.id, manager: null });
  });

  it.each(["999999999", "2147483648", "abc", "0", "-1"])("answers 404 for id %s", async (id) => {
    const res = response();
    const next = vi.fn() as NextFunction;

    await loadTeam(request(id), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe("authorizeTeam", () => {
  it("lets admins through", async () => {
    const res = response({ user: { id: "admin-1", role: "admin" } });
    const next = vi.fn() as NextFunction;

    await authorizeTeam("index")({} as Request, res, next);

    expect(next).toHaveBeenCalled();
  });

  it("answers 403 to other users", async () => {
    const res = response({ user: { id: "member-1", role: "user" }, team: { id: 1 } });
    const next = vi.fn() as NextFunction;

    await authorizeTeam("update")({} as Request, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
