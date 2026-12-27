import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { TeamMemberAddService } from "./team-member-add.service";

const prefix = `team-member-add-${Date.now()}`;
const userId = `${prefix}-user`;

const createTeam = (name: string) => prisma.team.create({ data: { name: `${prefix}-${name}` } });

describe("TeamMemberAddService", () => {
  beforeAll(async () => {
    await prisma.user.create({ data: { id: userId, name: "Ada", email: `${userId}@example.com` } });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  it("adds the user to the team and returns them", async () => {
    const team = await createTeam("adds");

    const result = await new TeamMemberAddService(team.id, { userId }).call();

    expect(result).toMatchObject({
      ok: true,
      member: { teamId: team.id, userId, user: { id: userId, name: "Ada" } },
    });
    expect(await prisma.teamMember.count({ where: { teamId: team.id, userId } })).toBe(1);
  });

  it("reports an unknown user and adds nothing", async () => {
    const team = await createTeam("unknown-user");

    const result = await new TeamMemberAddService(team.id, { userId: `${prefix}-nobody` }).call();

    expect(result).toEqual({ ok: false, reason: "userNotFound" });
    expect(await prisma.teamMember.count({ where: { teamId: team.id } })).toBe(0);
  });

  it("reports a user who is already a member", async () => {
    const team = await createTeam("already");
    await prisma.teamMember.create({ data: { teamId: team.id, userId } });

    const result = await new TeamMemberAddService(team.id, { userId }).call();

    expect(result).toEqual({ ok: false, reason: "alreadyMember" });
  });

  it("adds only one of two identical requests sent at once", async () => {
    const team = await createTeam("twice");

    const results = await Promise.all([
      new TeamMemberAddService(team.id, { userId }).call(),
      new TeamMemberAddService(team.id, { userId }).call(),
    ]);

    expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    expect(results).toContainEqual({ ok: false, reason: "alreadyMember" });
    expect(await prisma.teamMember.count({ where: { teamId: team.id } })).toBe(1);
  });

  it("rethrows other errors", async () => {
    await expect(new TeamMemberAddService(2 ** 31, { userId }).call()).rejects.toThrow();
  });
});
