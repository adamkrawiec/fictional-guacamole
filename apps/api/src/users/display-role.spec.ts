import { describe, expect, it } from "vitest";
import { displayRole } from "./display-role";

describe("displayRole", () => {
  it.each([
    ["admin", false, "admin"],
    ["admin", true, "admin"],
    ["user", true, "manager"],
    ["user", false, undefined],
  ])("labels role %s with manager %s as %s", (role, manager, expected) => {
    expect(displayRole({ role, manager })).toBe(expected);
  });
});
