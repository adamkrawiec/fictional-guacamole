import { describe, expect, it } from "vitest";
import { toTeamDto, toTeamDtos } from "./team.dto";

describe("toTeamDto", () => {
  it("returns only the id, name, manager and url", () => {
    const team = {
      id: 7,
      name: "Platform",
      managerId: "u1",
      createdAt: new Date(),
      updatedAt: new Date(),
      manager: { id: "u1", name: "Ada", email: "ada@example.com" },
    };

    expect(toTeamDto(team)).toEqual({
      id: 7,
      name: "Platform",
      manager: { id: "u1", name: "Ada", showPath: "/users/u1" },
      url: "/teams/7",
    });
  });

  it("returns a null manager for a team without one", () => {
    expect(toTeamDto({ id: 8, name: "Design", manager: null }).manager).toBeNull();
  });

  it("maps a list in order", () => {
    const dtos = toTeamDtos([
      { id: 2, name: "B", manager: null },
      { id: 1, name: "A", manager: null },
    ]);

    expect(dtos.map(({ url }) => url)).toEqual(["/teams/2", "/teams/1"]);
  });
});
