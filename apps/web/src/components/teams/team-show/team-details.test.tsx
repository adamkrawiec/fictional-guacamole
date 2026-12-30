import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { TeamDto } from "../../../api/team-dto";
import { TeamDetails } from "./team-details";

const platform: TeamDto = {
  id: 7,
  name: "Platform",
  manager: { id: "u1", name: "Ada" },
  url: "/teams/7",
};

const renderDetails = (team: TeamDto) =>
  render(
    <MemoryRouter>
      <TeamDetails team={team} />
    </MemoryRouter>,
  );

describe("TeamDetails", () => {
  it("shows the team's name and manager", () => {
    renderDetails(platform);

    expect(screen.getByTestId("team-details-name")).toHaveTextContent("Platform");
    expect(screen.getByTestId("team-details-manager")).toHaveTextContent("Ada");
  });

  it.each([
    [null, "No manager"],
    [{ id: "u2", name: "" }, "(no name)"],
  ])("shows a placeholder for the manager %o", (manager, text) => {
    renderDetails({ ...platform, manager });

    expect(screen.getByTestId("team-details-manager")).toHaveTextContent(text);
  });

  it("links to the team's edit page", () => {
    renderDetails(platform);

    expect(screen.getByTestId("team-details-edit-link")).toHaveAttribute("href", "/teams/7/edit");
  });
});
