import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { SessionActions, SessionData } from "./auth/session";
import { Navbar } from "./Navbar";

vi.mock("./components/Navbar/SessionButton", () => ({
  SessionButton: () => <div data-testid="session-button" />,
}));

const ada = { id: "1", name: "Ada Lovelace", email: "ada@example.com" };

function renderNavbar(availableActions: SessionActions) {
  const session: SessionData = { user: ada, availableActions };
  const router = createMemoryRouter([{ path: "/", loader: () => session, element: <Navbar /> }]);
  render(<RouterProvider router={router} />);
}

describe("Navbar", () => {
  it("links to the teams list for someone who may list teams", async () => {
    renderNavbar({ teamsIndexPath: "/teams" });

    expect(await screen.findByTestId("nav-teams")).toHaveAttribute("href", "/teams");
  });

  it("hides the Teams link from someone who may not list teams", async () => {
    renderNavbar({});

    expect(await screen.findByTestId("nav-my-todos")).toBeInTheDocument();
    expect(screen.queryByTestId("nav-teams")).not.toBeInTheDocument();
  });
});
