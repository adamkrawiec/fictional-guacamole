import { describe, expect, it } from "vitest";
import type { AuthSession } from "../../auth/auth.middleware";
import { toTeamMemberDto, toTeamMemberDtos } from "./team-member.dto";

const viewer = (id: string, role: "user" | "admin") => ({ id, role }) as AuthSession["user"];
const admin = viewer("admin-1", "admin");
const member = (id: string, manager = false) => ({
  user: { id, name: "Ada", role: "user" as const, manager },
});

describe("toTeamMemberDto", () => {
  it("returns the user's id, name, role label and profile path", async () => {
    const row = {
      teamId: 7,
      userId: "u1",
      createdAt: new Date(),
      user: { ...member("u1", true).user, email: "ada@example.com" },
    };

    expect(await toTeamMemberDto(row, admin)).toEqual({
      id: "u1",
      name: "Ada",
      showPath: "/users/u1",
      displayRole: "manager",
    });
  });

  it("leaves out the profile path the viewer may not use", async () => {
    const dto = await toTeamMemberDto(member("u1"), viewer("u2", "user"));

    expect(dto.showPath).toBeUndefined();
  });

  it("maps a list in order", async () => {
    const dtos = await toTeamMemberDtos([member("u2"), member("u1")], admin);

    expect(dtos.map(({ id }) => id)).toEqual(["u2", "u1"]);
  });
});
