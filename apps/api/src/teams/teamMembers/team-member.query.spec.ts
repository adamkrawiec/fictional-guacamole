import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { teamMemberQuery } from "./team-member.query";

const prefix = `team-member-query-${Date.now()}`;
const userIds = { zoe: `${prefix}-zoe`, ada: `${prefix}-ada`, bea: `${prefix}-bea` };

describe("teamMemberQuery", () => {
  let teamId: number;
  let otherTeamId: number;
  let emptyTeamId: number;

  beforeAll(async () => {
    await prisma.user.createMany({
      data: [
        { id: userIds.zoe, name: "Zoe", email: `${userIds.zoe}@example.com` },
        { id: userIds.ada, name: "Ada", email: `${userIds.ada}@example.com` },
        { id: userIds.bea, name: "Bea", email: `${userIds.bea}@example.com` },
      ],
    });
    const [team, other, empty] = await Promise.all(
      ["team", "other", "empty"].map((name) =>
        prisma.team.create({ data: { name: `${prefix}-${name}` } }),
      ),
    );
    teamId = team.id;
    otherTeamId = other.id;
    emptyTeamId = empty.id;
    await prisma.teamMember.createMany({
      data: [
        { teamId, userId: userIds.zoe },
        { teamId, userId: userIds.ada },
        { teamId: otherTeamId, userId: userIds.bea },
      ],
    });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({ where: { id: { startsWith: prefix } } });
  });

  it("returns only the team's members, sorted by name, with their user", async () => {
    const members = await teamMemberQuery(teamId).all();

    expect(members.map(({ user }) => user)).toEqual([
      { id: userIds.ada, name: "Ada", role: "user", manager: false },
      { id: userIds.zoe, name: "Zoe", role: "user", manager: false },
    ]);
  });

  it("returns an empty list for a team without members", async () => {
    expect(await teamMemberQuery(emptyTeamId).all()).toEqual([]);
  });
});
