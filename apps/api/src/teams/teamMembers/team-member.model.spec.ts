import "../../env";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";

const prefix = `team-member-model-${Date.now()}`;

const createUser = (suffix: string) => {
  const id = `${prefix}-${suffix}`;
  return prisma.user.create({ data: { id, name: suffix, email: `${id}@example.com` } });
};
const createTeam = (suffix: string) =>
  prisma.team.create({ data: { name: `${prefix}-${suffix}` } });

afterAll(async () => {
  await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
  await prisma.user.deleteMany({ where: { id: { startsWith: prefix } } });
});

describe("TeamMember", () => {
  it("is removed with its team, and the user stays", async () => {
    const user = await createUser("team-deleted");
    const team = await createTeam("deleted");
    await prisma.teamMember.create({ data: { teamId: team.id, userId: user.id } });

    await prisma.team.delete({ where: { id: team.id } });

    expect(await prisma.teamMember.count({ where: { userId: user.id } })).toBe(0);
    expect(await prisma.user.findUnique({ where: { id: user.id } })).not.toBeNull();
  });

  it("is removed with its user, and the team stays", async () => {
    const user = await createUser("user-deleted");
    const team = await createTeam("keeps");
    await prisma.teamMember.create({ data: { teamId: team.id, userId: user.id } });

    await prisma.user.delete({ where: { id: user.id } });

    expect(await prisma.teamMember.count({ where: { teamId: team.id } })).toBe(0);
    expect(await prisma.team.findUnique({ where: { id: team.id } })).not.toBeNull();
  });

  it("lets a user belong to several teams", async () => {
    const user = await createUser("several");
    const [a, b] = await Promise.all([createTeam("several-a"), createTeam("several-b")]);

    await prisma.teamMember.createMany({
      data: [
        { teamId: a.id, userId: user.id },
        { teamId: b.id, userId: user.id },
      ],
    });

    expect(await prisma.teamMember.count({ where: { userId: user.id } })).toBe(2);
  });

  it("rejects the same user twice in a team", async () => {
    const user = await createUser("twice");
    const team = await createTeam("twice");
    const data = { teamId: team.id, userId: user.id };
    await prisma.teamMember.create({ data });

    await expect(prisma.teamMember.create({ data })).rejects.toThrow();
  });
});
