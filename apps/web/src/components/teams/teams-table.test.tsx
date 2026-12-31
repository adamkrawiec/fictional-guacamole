import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { TeamDto, TeamManagerDto } from "../../api/team-dto";
import { lastProps } from "../../test/props";
import { UserCell } from "../users/user-cell";
import { EditTeamLink } from "./edit-team-link";
import { TeamsTable } from "./teams-table";

vi.mock("../users/user-cell", () => ({
  UserCell: vi.fn(({ user }: { user: TeamManagerDto }) => user.name),
}));
vi.mock("./edit-team-link", () => ({ EditTeamLink: vi.fn(() => null) }));

const platform: TeamDto = {
  id: 1,
  name: "Platform",
  manager: { id: "u1", name: "Ada" },
  url: "/teams/1",
  availableActions: { destroyPath: "/api/teams/1" },
};
const design: TeamDto = {
  id: 2,
  name: "Design",
  manager: null,
  url: "/teams/2",
  availableActions: { destroyPath: "/api/teams/2" },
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

const texts = (testId: string) => screen.getAllByTestId(testId).map((el) => el.textContent);

describe("TeamsTable", () => {
  it("shows each team's title and manager, with a dash for no manager", () => {
    setup();

    expect(texts("teams-table-title")).toEqual(["Platform", "Design"]);
    expect(texts("teams-table-manager")).toEqual(["Ada", "—"]);
  });

  it("passes the manager to the user cell", () => {
    setup();

    expect(lastProps(UserCell)).toEqual({ user: platform.manager });
  });

  it("labels the delete button with the team's name", () => {
    setup();

    expect(screen.getAllByTestId("teams-table-delete")[0]).toHaveAttribute(
      "aria-label",
      "Delete Platform",
    );
  });

  it("offers no delete button for a team that may not be deleted", () => {
    setup(null, [{ ...platform, availableActions: {} }]);

    expect(screen.queryByTestId("teams-table-delete")).not.toBeInTheDocument();
  });

  it("links each team's name to its page", () => {
    setup();

    expect(screen.getAllByTestId("teams-table-show-link")[0]).toHaveAttribute("href", "/teams/1");
  });

  it("passes the row's team to the edit link", () => {
    setup();

    expect(lastProps(EditTeamLink)).toEqual({ team: design });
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
