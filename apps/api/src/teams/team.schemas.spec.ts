import { describe, expect, it } from "vitest";
import { createTeamSchema } from "./team.schemas";

describe("createTeamSchema", () => {
  it("accepts a name alone, and trims it", () => {
    const { value, error } = createTeamSchema.validate({ name: "  Platform  " });

    expect(error).toBeUndefined();
    expect(value).toEqual({ name: "Platform" });
  });

  it.each(["u1", null])("accepts %s as the managerId", (managerId) => {
    const { value, error } = createTeamSchema.validate({ name: "Platform", managerId });

    expect(error).toBeUndefined();
    expect(value).toEqual({ name: "Platform", managerId });
  });

  it("accepts a name of 100 characters", () => {
    expect(createTeamSchema.validate({ name: "x".repeat(100) }).error).toBeUndefined();
  });

  it.each([
    [{}, '"name" is required'],
    [{ name: "   " }, '"name" is not allowed to be empty'],
    [{ name: null }, '"name" must be a string'],
    [{ name: 7 }, '"name" must be a string'],
    [{ name: "x".repeat(101) }, '"name" length must be less than or equal to 100 characters long'],
    [{ name: "x", managerId: "" }, '"managerId" is not allowed to be empty'],
    [{ name: "x", managerId: 7 }, '"managerId" must be a string'],
    [{ name: "x", id: 1 }, '"id" is not allowed'],
  ])("rejects %j", (body, message) => {
    expect(createTeamSchema.validate(body).error?.message).toBe(message);
  });
});
