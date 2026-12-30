import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { SessionData } from "../../auth/session";
import { lastProps } from "../../test/props";
import { UserAvatar } from "../users/user-avatar";
import { SessionButton } from "./SessionButton";

vi.mock("../users/user-avatar", () => ({
  UserAvatar: vi.fn(() => <span data-testid="user-avatar" />),
}));

function renderButton(session: SessionData) {
  const router = createMemoryRouter([{ path: "/", element: <SessionButton session={session} /> }]);
  render(<RouterProvider router={router} />);
}

describe("SessionButton", () => {
  it("shows the signed-in user's avatar", () => {
    renderButton({
      user: { id: "u1", name: "Ada", email: "ada@example.com", avatarUrl: "/avatars/a.webp" },
      availableActions: {},
    });

    expect(screen.getByTestId("user-avatar")).toBeInTheDocument();
    expect(lastProps(UserAvatar)).toEqual({ userId: "u1", avatarUrl: "/avatars/a.webp", size: 28 });
  });

  it("shows no avatar when signed out", () => {
    renderButton(null);

    expect(screen.queryByTestId("user-avatar")).not.toBeInTheDocument();
    expect(UserAvatar).not.toHaveBeenCalled();
  });
});
