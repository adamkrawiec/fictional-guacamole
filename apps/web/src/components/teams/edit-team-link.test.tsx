import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { TeamDto } from "../../api/team-dto";
import { EditTeamLink } from "./edit-team-link";

const renderLink = (availableActions: TeamDto["availableActions"]) =>
  render(
    <MemoryRouter>
      <EditTeamLink
        team={{ id: 7, name: "Platform", manager: null, url: "/teams/7", availableActions }}
      />
    </MemoryRouter>,
  );

describe("EditTeamLink", () => {
  it("links to the team's edit page, labelled with the team's name", () => {
    renderLink({ editPath: "/teams/7/edit" });

    const link = screen.getByTestId("edit-team-link");
    expect(link).toHaveAttribute("href", "/teams/7/edit");
    expect(link).toHaveAttribute("aria-label", "Edit Platform");
  });

  it("renders nothing when the team may not be edited", () => {
    renderLink({});

    expect(screen.queryByTestId("edit-team-link")).not.toBeInTheDocument();
  });
});
