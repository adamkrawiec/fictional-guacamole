import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { TeamCreateService } from "./team-create.service";

const prefix = `team-create-${Date.now()}`;
const managerId = `${prefix}-manager`;

describe("TeamCreateService", () => {
  beforeAll(async () => {
    await prisma.user.create({
      data: { id: managerId, name: "Manager", email: `${managerId}@example.com` },
    });
  });

  const isManager = async () =>
    (await prisma.user.findUniqueOrThrow({ where: { id: managerId } })).manager;

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({ where: { id: managerId } });
  });

  it("creates a team with its manager", async () => {
    const result = await new TeamCreateService({ name: `${prefix}-managed`, managerId }).call();

    expect(result).toMatchObject({
      ok: true,
      team: { name: `${prefix}-managed`, manager: { id: managerId, name: "Manager" } },
    });
  });

  it("marks the assigned user as a manager", async () => {
    await new TeamCreateService({ name: `${prefix}-flag`, managerId }).call();

    expect(await isManager()).toBe(true);
  });

  it("creates a team without a manager", async () => {
    const result = await new TeamCreateService({ name: `${prefix}-unmanaged` }).call();

    expect(result).toMatchObject({ ok: true, team: { managerId: null, manager: null } });
  });

  it("reports an unknown manager and creates nothing", async () => {
    const name = `${prefix}-unknown-manager`;

    const result = await new TeamCreateService({ name, managerId: `${prefix}-nobody` }).call();

    expect(result).toEqual({ ok: false, reason: "managerNotFound" });
    expect(await prisma.team.count({ where: { name } })).toBe(0);
  });

  it("creates only one of two teams with the same name sent at once", async () => {
    const name = `${prefix}-twice`;

    const results = await Promise.all([
      new TeamCreateService({ name }).call(),
      new TeamCreateService({ name }).call(),
    ]);

    expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    expect(results).toContainEqual({ ok: false, reason: "nameTaken" });
    expect(await prisma.team.count({ where: { name } })).toBe(1);
  });
});
