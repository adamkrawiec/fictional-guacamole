import "../../env";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { TeamDestroyService } from "./team-destroy.service";

const prefix = `team-destroy-${Date.now()}`;

describe("TeamDestroyService", () => {
  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
  });

  it("deletes a team without a manager", async () => {
    const team = await prisma.team.create({ data: { name: `${prefix}-unmanaged` } });

    await new TeamDestroyService(team.id).call();

    expect(await prisma.team.findUnique({ where: { id: team.id } })).toBeNull();
  });
});
