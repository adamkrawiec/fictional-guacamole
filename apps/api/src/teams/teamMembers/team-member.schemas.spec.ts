import { describe, expect, it } from "vitest";
import { addTeamMemberSchema } from "./team-member.schemas";

describe("addTeamMemberSchema", () => {
  it("accepts a userId, and trims it", () => {
    const { value, error } = addTeamMemberSchema.validate({ userId: "  u1  " });

    expect(error).toBeUndefined();
    expect(value).toEqual({ userId: "u1" });
  });

  it.each([
    [{}, '"userId" is required'],
    [{ userId: "   " }, '"userId" is not allowed to be empty'],
    [{ userId: null }, '"userId" must be a string'],
    [{ userId: 7 }, '"userId" must be a string'],
    [{ userId: "u1", teamId: 1 }, '"teamId" is not allowed'],
  ])("rejects %j", (body, message) => {
    expect(addTeamMemberSchema.validate(body).error?.message).toBe(message);
  });
});
