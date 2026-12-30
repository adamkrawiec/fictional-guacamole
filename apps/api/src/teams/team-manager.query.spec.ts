import "../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db/prisma";
import { managesAnyTeam } from "./team-manager.query";

const prefix = `team-manager-query-${Date.now()}`;
const managerId = `${prefix}-manager`;
const memberId = `${prefix}-member`;

describe("managesAnyTeam", () => {
  beforeAll(async () => {
    await prisma.user.createMany({
      data: [managerId, memberId].map((id) => ({ id, name: id, email: `${id}@example.com` })),
    });
    await prisma.team.create({
      data: { name: prefix, managerId, members: { create: { userId: memberId } } },
    });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: prefix } });
    await prisma.user.deleteMany({ where: { id: { startsWith: prefix } } });
  });

  it("is true for a team's manager", async () => {
    expect(await managesAnyTeam(managerId)).toBe(true);
  });

  it("is false for someone who is only a member", async () => {
    expect(await managesAnyTeam(memberId)).toBe(false);
  });
});
