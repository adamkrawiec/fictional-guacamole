import { describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { toTeamDto, toTeamDtos } from "./team.dto";

const viewer = (id: string, role: "user" | "admin") => ({ id, role }) as AuthSession["user"];
const admin = viewer("admin-1", "admin");

describe("toTeamDto", () => {
  const team = {
    id: 7,
    name: "Platform",
    managerId: "u1",
    createdAt: new Date(),
    updatedAt: new Date(),
    manager: { id: "u1", name: "Ada", email: "ada@example.com", role: "user" as const },
  };

  it("returns only the id, name, manager, url and available actions", async () => {
    expect(await toTeamDto(team, admin)).toEqual({
      id: 7,
      name: "Platform",
      manager: { id: "u1", name: "Ada", showPath: "/users/u1", displayRole: "manager" },
      url: "/teams/7",
      availableActions: { editPath: "/teams/7/edit", destroyPath: "/api/teams/7" },
    });
  });

  it("labels a manager who is an admin as admin", async () => {
    const manager = { ...team.manager, role: "admin" as const };

    expect((await toTeamDto({ ...team, manager }, admin)).manager?.displayRole).toBe("admin");
  });

  it("offers the team's manager no actions", async () => {
    expect((await toTeamDto(team, viewer("u1", "user"))).availableActions).toEqual({});
  });

  it("returns a null manager for a team without one", async () => {
    const dto = await toTeamDto({ id: 8, name: "Design", managerId: null, manager: null }, admin);

    expect(dto.manager).toBeNull();
  });

  it("maps a list in order", async () => {
    const dtos = await toTeamDtos(
      [
        { id: 2, name: "B", managerId: null, manager: null },
        { id: 1, name: "A", managerId: null, manager: null },
      ],
      admin,
    );

    expect(dtos.map(({ url }) => url)).toEqual(["/teams/2", "/teams/1"]);
  });
});
