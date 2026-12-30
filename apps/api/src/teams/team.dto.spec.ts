import "../env";
import { describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { toTeamDto, toTeamDtos } from "./team.dto";

const viewer = (id: string, role: "user" | "admin") => ({ id, role }) as AuthSession["user"];
const admin = viewer("admin-1", "admin");
const manager = viewer("u1", "user");

const platform = {
  id: 7,
  name: "Platform",
  managerId: "u1",
  createdAt: new Date(),
  updatedAt: new Date(),
  manager: { id: "u1", name: "Ada", email: "ada@example.com" },
};

describe("toTeamDto", () => {
  it("returns only the id, name, manager, url and the paths an admin may use", async () => {
    expect(await toTeamDto(platform, admin)).toEqual({
      id: 7,
      name: "Platform",
      manager: { id: "u1", name: "Ada", showPath: "/users/u1" },
      url: "/teams/7",
      editPath: "/teams/7/edit",
      deletePath: "/api/teams/7",
    });
  });

  it("leaves out the edit and delete paths for the team's manager", async () => {
    const dto = await toTeamDto(platform, manager);

    expect(dto).not.toHaveProperty("editPath");
    expect(dto).not.toHaveProperty("deletePath");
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
