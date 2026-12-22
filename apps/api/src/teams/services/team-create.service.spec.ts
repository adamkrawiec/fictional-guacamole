import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { createTeam } from "./team-create.service";

const run = Date.now();
const prefix = `team-create-${run}`;
const managerId = `${prefix}-manager`;

describe("createTeam", () => {
  beforeAll(async () => {
    await prisma.user.create({
      data: { id: managerId, name: "Manager", email: `${managerId}@example.com` },
    });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({ where: { id: managerId } });
  });

  it("creates a team with its manager", async () => {
    const result = await createTeam({ name: `${prefix}-managed`, managerId });

    expect(result).toMatchObject({
      ok: true,
      team: { name: `${prefix}-managed`, manager: { id: managerId, name: "Manager" } },
    });
  });

  it("creates a team without a manager", async () => {
    const result = await createTeam({ name: `${prefix}-unmanaged` });

    expect(result).toMatchObject({ ok: true, team: { manager: null } });
  });

  it("answers 409 for a taken name", async () => {
    await createTeam({ name: `${prefix}-taken` });

    expect(await createTeam({ name: `${prefix}-taken` })).toEqual({
      ok: false,
      status: 409,
      error: "A team with this name already exists",
    });
  });

  it("answers 400 for an unknown manager and creates nothing", async () => {
    const name = `${prefix}-orphan`;

    expect(await createTeam({ name, managerId: "no-such-user" })).toEqual({
      ok: false,
      status: 400,
      error: "Manager not found",
    });
    expect(await prisma.team.findUnique({ where: { name } })).toBeNull();
  });
});
