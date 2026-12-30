import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { type SessionActions, useSession } from "../../auth/session";
import { TeamsPage } from "./TeamsPage";

vi.mock("../../auth/session", () => ({ useSession: vi.fn() }));
vi.mock("../../components/teams/teams-list", () => ({ TeamsList: () => null }));

function setup(availableActions: SessionActions) {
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
    setup({ teamsNewPath: "/teams/new" });

    expect(screen.getByTestId("teams-new-link")).toHaveAttribute("href", "/teams/new");
  });

  it("has no new team link when the user may not create teams", () => {
    setup({ teamsIndexPath: "/teams" });

    expect(screen.queryByTestId("teams-new-link")).not.toBeInTheDocument();
  });
});
