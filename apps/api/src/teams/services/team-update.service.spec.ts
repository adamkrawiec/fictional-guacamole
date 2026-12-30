import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import { TeamUpdateService } from "./team-update.service";

const prefix = `team-update-${Date.now()}`;
const managerId = `${prefix}-manager`;

const createTeam = (name: string) =>
  prisma.team.create({ data: { name: `${prefix}-${name}`, managerId } });
const findTeam = (id: number) => prisma.team.findUniqueOrThrow({ where: { id } });

const successorId = `${prefix}-successor`;

const createUser = (id: string) =>
  prisma.user.create({ data: { id, name: "User", email: `${id}@example.com` } });
const isManager = async (id: string) =>
  (await prisma.user.findUniqueOrThrow({ where: { id } })).manager;

describe("TeamUpdateService", () => {
  beforeAll(async () => {
    await prisma.user.create({
      data: { id: managerId, name: "Manager", email: `${managerId}@example.com` },
    });
  });

  afterAll(async () => {
    await prisma.team.deleteMany({ where: { name: { startsWith: prefix } } });
    await prisma.user.deleteMany({ where: { id: { startsWith: prefix } } });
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

  describe("manager flag", () => {
    const assign = (teamId: number, id: string | null) =>
      new TeamUpdateService(teamId, { managerId: id }).call();
    const createUnmanaged = (name: string) =>
      prisma.team.create({ data: { name: `${prefix}-${name}` } });

    const managerOfTwo = async (name: string) => {
      const id = `${prefix}-${name}`;
      await createUser(id);
      const first = await createUnmanaged(`${name}-first`);
      const second = await createUnmanaged(`${name}-second`);
      await assign(first.id, id);
      await assign(second.id, id);
      return { id, first, second };
    };

    beforeAll(async () => {
      await createUser(successorId);
    });

    it("stays set until the last team is unassigned", async () => {
      const { id, first, second } = await managerOfTwo("last-team");

      await assign(first.id, null);
      expect(await isManager(id)).toBe(true);

      await assign(second.id, null);
      expect(await isManager(id)).toBe(false);
    });

    it("moves to the new manager on reassignment", async () => {
      const id = `${prefix}-replaced`;
      await createUser(id);
      const team = await createUnmanaged("reassigned");
      await assign(team.id, id);

      await assign(team.id, successorId);

      expect(await isManager(id)).toBe(false);
      expect(await isManager(successorId)).toBe(true);
    });

    it("is left alone by a name-only update", async () => {
      const { id, first } = await managerOfTwo("renaming");

      await new TeamUpdateService(first.id, { name: `${prefix}-renaming-done` }).call();

      expect(await isManager(id)).toBe(true);
    });

    it("is left alone by a failed update", async () => {
      const id = `${prefix}-failed`;
      await createUser(id);
      const team = await createUnmanaged("failed");
      const other = await createUnmanaged("failed-other");

      await new TeamUpdateService(team.id, { name: other.name, managerId: id }).call();

      expect(await isManager(id)).toBe(false);
    });

    it("is cleared when both of a user's teams are unassigned at once", async () => {
      const { id, first, second } = await managerOfTwo("at-once");

      await Promise.all([assign(first.id, null), assign(second.id, null)]);

      expect(await isManager(id)).toBe(false);
    });
  });
});
