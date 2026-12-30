import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { TeamDto } from "../../api/team-dto";
import { lastProps } from "../../test/props";
import { EditTeamLink } from "./edit-team-link";
import { TeamsTable } from "./teams-table";

vi.mock("./edit-team-link", () => ({ EditTeamLink: vi.fn(() => null) }));

const platform: TeamDto = {
  id: 1,
  name: "Platform",
  manager: { id: "u1", name: "Ada" },
  url: "/teams/1",
  editPath: "/teams/1/edit",
  deletePath: "/api/teams/1",
};
const design: TeamDto = {
  id: 2,
  name: "Design",
  manager: null,
  url: "/teams/2",
  editPath: "/teams/2/edit",
  deletePath: "/api/teams/2",
};

function setup(deletingId: number | null = null, teams = [platform, design]) {
  const onDelete = vi.fn();
  render(
    <MemoryRouter>
      <TeamsTable teams={teams} deletingId={deletingId} onDelete={onDelete} />
    </MemoryRouter>,
  );
  return { onDelete };
}

const readOnly: TeamDto = { id: 3, name: "Support", manager: null, url: "/teams/3" };

const texts = (testId: string) => screen.getAllByTestId(testId).map((el) => el.textContent);

describe("TeamsTable", () => {
  it("shows each team's title and manager, with a dash for no manager", () => {
    setup();

    expect(texts("teams-table-title")).toEqual(["Platform", "Design"]);
    expect(texts("teams-table-manager")).toEqual(["Ada", "—"]);
  });

  it("labels the delete button with the team's name", () => {
    setup();

    expect(screen.getAllByTestId("teams-table-delete")[0]).toHaveAttribute(
      "aria-label",
      "Delete Platform",
    );
  });

  it("links each team's name to its page", () => {
    setup();

    expect(screen.getAllByTestId("teams-table-show-link")[0]).toHaveAttribute("href", "/teams/1");
  });

  it("passes the row's edit path and team name to the edit link", () => {
    setup();

    expect(lastProps(EditTeamLink)).toEqual({ to: "/teams/2/edit", teamName: "Design" });
  });

  it("shows no edit link or delete button for a team without those paths", () => {
    setup(null, [readOnly]);

    expect(EditTeamLink).not.toHaveBeenCalled();
    expect(screen.queryByTestId("teams-table-delete")).not.toBeInTheDocument();
  });

  it("emits the team whose delete button is clicked", async () => {
    const { onDelete } = setup();

    await userEvent.click(screen.getAllByTestId("teams-table-delete")[1]);

    expect(onDelete).toHaveBeenCalledExactlyOnceWith(design);
  });

  it("disables only the delete button of the team being deleted", () => {
    setup(platform.id);

    const [first, second] = screen.getAllByTestId("teams-table-delete");
    expect(first).toBeDisabled();
    expect(second).toBeEnabled();
  });
});
