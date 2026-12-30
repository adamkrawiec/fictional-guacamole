import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { TeamDto } from "../../../api/team-dto";
import { lastProps } from "../../../test/props";
import { EditTeamLink } from "../edit-team-link";
import { TeamDetails } from "./team-details";

vi.mock("../edit-team-link", () => ({ EditTeamLink: vi.fn(() => null) }));

const platform: TeamDto = {
  id: 7,
  name: "Platform",
  manager: { id: "u1", name: "Ada", showPath: "/users/u1" },
  url: "/teams/7",
  editPath: "/teams/7/edit",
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

  it("links the manager to their profile", () => {
    renderDetails(platform);

    expect(screen.getByTestId("team-details-manager-link")).toHaveAttribute("href", "/users/u1");
  });

  it("shows the manager as plain text without a profile path", () => {
    renderDetails({ ...platform, manager: { id: "u1", name: "Ada" } });

    expect(screen.getByTestId("team-details-manager")).toHaveTextContent("Ada");
    expect(screen.queryByTestId("team-details-manager-link")).not.toBeInTheDocument();
  });

  it("passes the edit path and team name to the edit link", () => {
    renderDetails(platform);

    expect(lastProps(EditTeamLink)).toEqual({ to: "/teams/7/edit", teamName: "Platform" });
  });

  it("shows no edit link without an edit path", () => {
    renderDetails({ ...platform, editPath: undefined });

    expect(EditTeamLink).not.toHaveBeenCalled();
  });
});
