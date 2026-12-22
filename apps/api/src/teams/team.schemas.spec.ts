import { describe, expect, it } from "vitest";
import { createTeamSchema } from "./team.schemas";

describe("createTeamSchema", () => {
  it("accepts a name alone and trims it", () => {
    const { value, error } = createTeamSchema.validate({ name: "  Platform  " });

    expect(error).toBeUndefined();
    expect(value).toEqual({ name: "Platform" });
  });

  it.each(["user-1", null])("accepts managerId %s", (managerId) => {
    expect(createTeamSchema.validate({ name: "Platform", managerId }).error).toBeUndefined();
  });

  it.each([
    [{}, "name"],
    [{ name: "   " }, "name"],
    [{ name: "a".repeat(101) }, "name"],
    [{ name: 5 }, "name"],
    [{ name: "Platform", managerId: "" }, "managerId"],
    [{ name: "Platform", managerId: 5 }, "managerId"],
    [{ name: "Platform", id: 1 }, "id"],
  ])("rejects %o", (body, path) => {
    expect(createTeamSchema.validate(body).error?.details[0]?.path).toEqual([path]);
  });
});
