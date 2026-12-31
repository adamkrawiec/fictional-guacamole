import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../test/props";
import { UserAvatar } from "./user-avatar";
import { UserCell } from "./user-cell";

vi.mock("./user-avatar", () => ({ UserAvatar: vi.fn(() => null) }));

const ada = { id: "u1", name: "Ada" };

const setup = (user: Parameters<typeof UserCell>[0]["user"]) =>
  render(
    <MemoryRouter>
      <UserCell user={user} />
    </MemoryRouter>,
  );

describe("UserCell", () => {
  it("passes the user's id and picture to the avatar", () => {
    setup({ ...ada, avatarUrl: "/avatars/a.webp" });

    expect(lastProps(UserAvatar)).toEqual({ userId: "u1", avatarUrl: "/avatars/a.webp" });
  });

  it("links the name to the showPath", () => {
    setup({ ...ada, showPath: "/users/u1" });

    expect(screen.getByTestId("user-cell-link")).toHaveAttribute("href", "/users/u1");
  });

  it("shows the name as plain text without showPath", () => {
    setup(ada);

    expect(screen.getByTestId("user-cell-name")).toHaveTextContent("Ada");
    expect(screen.queryByTestId("user-cell-link")).not.toBeInTheDocument();
  });

  it("shows (no name) for an empty name", () => {
    setup({ ...ada, name: "" });

    expect(screen.getByTestId("user-cell-name")).toHaveTextContent("(no name)");
  });

  it.each([
    ["admin", "Admin"],
    ["manager", "Manager"],
  ] as const)("labels a %s as %s", (displayRole, label) => {
    setup({ ...ada, displayRole });

    expect(screen.getByTestId("user-cell-role")).toHaveTextContent(label);
  });

  it("has no role line for a regular user", () => {
    setup(ada);

    expect(screen.queryByTestId("user-cell-role")).not.toBeInTheDocument();
  });
});
