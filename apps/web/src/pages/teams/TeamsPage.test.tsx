import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { type SessionActions, useSession } from "../../auth/session";
import { TeamsPage } from "./TeamsPage";

vi.mock("../../auth/session", () => ({ useSession: vi.fn() }));
vi.mock("../../components/teams/teams-list", () => ({ TeamsList: () => null }));

function renderPage(availableActions: SessionActions) {
  vi.mocked(useSession).mockReturnValue({
    user: { id: "u1", name: "Ada", email: "ada@example.com" },
    availableActions,
  });
  render(
    <MemoryRouter>
      <TeamsPage />
    </MemoryRouter>,
  );
}

describe("TeamsPage", () => {
  it("links to the new team page when the user may create teams", () => {
    renderPage({ teamsNewPath: "/teams/new" });

    expect(screen.getByTestId("teams-new-link")).toHaveAttribute("href", "/teams/new");
  });

  it("offers no new team link otherwise", () => {
    renderPage({});

    expect(screen.queryByTestId("teams-new-link")).not.toBeInTheDocument();
  });
});
