import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { TeamsPage } from "./TeamsPage";

vi.mock("../../components/teams/teams-list", () => ({ TeamsList: () => null }));

describe("TeamsPage", () => {
  it("links to the new team page", () => {
    render(
      <MemoryRouter>
        <TeamsPage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("teams-new-link")).toHaveAttribute("href", "/teams/new");
  });
});
