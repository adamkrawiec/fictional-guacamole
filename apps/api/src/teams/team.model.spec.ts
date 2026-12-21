import "../env";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../db/prisma";

const run = Date.now();
const managerId = `team-model-manager-${run}`;

afterAll(async () => {
  await prisma.team.deleteMany({ where: { name: { startsWith: `team-model-${run}` } } });
  await prisma.user.deleteMany({ where: { id: managerId } });
});

describe("Team", () => {
  it("keeps the team without a manager when the manager is deleted", async () => {
    await prisma.user.create({
      data: { id: managerId, name: "Manager", email: `${managerId}@example.com` },
    });
    const team = await prisma.team.create({ data: { name: `team-model-${run}-a`, managerId } });

    await prisma.user.delete({ where: { id: managerId } });

    const after = await prisma.team.findUnique({ where: { id: team.id } });
    expect(after?.managerId).toBeNull();
  });

  it("rejects a second team with the same name", async () => {
    const name = `team-model-${run}-b`;
    await prisma.team.create({ data: { name } });

    await expect(prisma.team.create({ data: { name } })).rejects.toThrow();
  });
});
