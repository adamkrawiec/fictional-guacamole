import { describe, expect, it } from "vitest";
import { toTeamMemberDto, toTeamMemberDtos } from "./team-member.dto";

describe("toTeamMemberDto", () => {
  it("returns only the user's id and name", () => {
    const member = {
      teamId: 7,
      userId: "u1",
      createdAt: new Date(),
      user: { id: "u1", name: "Ada", email: "ada@example.com" },
    };

    expect(toTeamMemberDto(member)).toEqual({ id: "u1", name: "Ada" });
  });

  it("maps a list in order", () => {
    const dtos = toTeamMemberDtos([
      { user: { id: "u2", name: "Bea" } },
      { user: { id: "u1", name: "Ada" } },
    ]);

    expect(dtos.map(({ id }) => id)).toEqual(["u2", "u1"]);
  });
});
