import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { TeamUpdateService } from "./team-update.service";

const prefix = `team-update-${Date.now()}`;
const managerId = `${prefix}-manager`;

const createTeam = (name: string) =>
  prisma.team.create({ data: { name: `${prefix}-${name}`, managerId } });
const findTeam = (id: number) => prisma.team.findUniqueOrThrow({ where: { id } });

describe("TeamUpdateService", () => {
  beforeAll(async () => {
    await prisma.user.create({
      data: { id: managerId, name: "Manager", email: `${managerId}@example.com` },
    });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({ where: { id: managerId } });
  });

  it("updates the name and keeps the omitted manager", async () => {
    const team = await createTeam("rename");
    const name = `${prefix}-renamed`;

    const result = await new TeamUpdateService(team.id, { name }).call();

    expect(result).toMatchObject({
      ok: true,
      team: { id: team.id, name, manager: { id: managerId, name: "Manager" } },
    });
    expect(await findTeam(team.id)).toMatchObject({ name, managerId });
  });

  it("clears the manager with null and keeps the omitted name", async () => {
    const team = await createTeam("clear-manager");

    const result = await new TeamUpdateService(team.id, { managerId: null }).call();

    expect(result).toMatchObject({ ok: true, team: { name: team.name, manager: null } });
    expect(await findTeam(team.id)).toMatchObject({ name: team.name, managerId: null });
  });

  it("reports an unknown manager and changes nothing", async () => {
    const team = await createTeam("unknown-manager");

    const result = await new TeamUpdateService(team.id, {
      name: `${prefix}-not-saved`,
      managerId: `${prefix}-nobody`,
    }).call();

    expect(result).toEqual({ ok: false, reason: "managerNotFound" });
    expect(await findTeam(team.id)).toEqual(team);
  });

  it("reports a name another team has and changes nothing", async () => {
    const other = await createTeam("taken");
    const team = await createTeam("wants-taken");

    const result = await new TeamUpdateService(team.id, { name: other.name }).call();

    expect(result).toEqual({ ok: false, reason: "nameTaken" });
    expect(await findTeam(team.id)).toEqual(team);
  });

  it("rethrows other errors", async () => {
    await expect(
      new TeamUpdateService(999999999, { name: `${prefix}-missing` }).call(),
    ).rejects.toMatchObject({ code: "P2025" });
  });
});
