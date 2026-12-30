import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { EditTeamLink } from "./edit-team-link";

describe("EditTeamLink", () => {
  it("links to the given edit page, labelled with the team's name", () => {
    render(
      <MemoryRouter>
        <EditTeamLink to="/teams/7/edit" teamName="Platform" />
      </MemoryRouter>,
    );

    const link = screen.getByTestId("edit-team-link");
    expect(link).toHaveAttribute("href", "/teams/7/edit");
    expect(link).toHaveAttribute("aria-label", "Edit Platform");
  });
});
