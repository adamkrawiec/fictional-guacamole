import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../api/client";
import type { TeamDto, TeamMemberDto } from "../../../api/team-dto";
import { lastProps } from "../../../test/props";
import { AddTeamMember } from "./add-team-member";
import { TeamMembers } from "./team-members";
import { TeamMembersTable } from "./team-members-table";
import { useTeamMembers } from "./tools/use-team-members";

vi.mock("./tools/use-team-members", () => ({ useTeamMembers: vi.fn() }));
vi.mock("./team-members-table", () => ({
  TeamMembersTable: vi.fn(() => <div data-testid="team-members-table" />),
}));
vi.mock("./add-team-member", () => ({ AddTeamMember: vi.fn(() => null) }));
vi.mock("../../alert/error-alert", () => ({
  ErrorAlert: ({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  ),
}));

const platform: TeamDto = {
  id: 7,
  name: "Platform",
  manager: null,
  url: "/teams/7",
  availableActions: { editPath: "/teams/7/edit" },
};
const readOnly: TeamDto = { ...platform, availableActions: {} };
const ada: TeamMemberDto = { id: "u1", name: "Ada" };
const remove = vi.fn();
const reload = vi.fn();

const hookReturns = (state: ReturnType<typeof useTeamMembers>["state"]) =>
  vi.mocked(useTeamMembers).mockReturnValue({ state, remove, reload });

const clickRemove = () =>
  act(async () => {
    lastProps(TeamMembersTable).onRemove?.(ada);
  });

beforeEach(() => {
  remove.mockReset();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  hookReturns({ status: "success", members: [ada] });
});

describe("TeamMembers", () => {
  it("loads the members of the team and shows the loading state", () => {
    hookReturns({ status: "loading" });

    render(<TeamMembers team={platform} />);

    expect(useTeamMembers).toHaveBeenCalledWith(7);
    expect(screen.getByTestId("team-members-loading")).toBeInTheDocument();
  });

  it("shows why loading failed", () => {
    hookReturns({ status: "error", error: "Team not found" });

    render(<TeamMembers team={platform} />);

    expect(screen.getByTestId("error-alert")).toHaveTextContent(
      "Could not load members: Team not found",
    );
  });

  it("shows the empty state, with no table", () => {
    hookReturns({ status: "success", members: [] });

    render(<TeamMembers team={platform} />);

    expect(screen.getByTestId("team-members-empty")).toHaveTextContent("No members yet");
    expect(TeamMembersTable).not.toHaveBeenCalled();
  });

  it("passes the members and the team name to the table", () => {
    render(<TeamMembers team={platform} />);

    expect(lastProps(TeamMembersTable)).toMatchObject({
      members: [ada],
      teamName: "Platform",
      removingIds: [],
    });
  });

  it("removes the clicked member, marking it as removing until the API answers", async () => {
    remove.mockReturnValue(new Promise(() => {}));
    render(<TeamMembers team={platform} />);

    await clickRemove();

    expect(window.confirm).toHaveBeenCalledWith("Remove Ada from Platform?");
    expect(remove).toHaveBeenCalledExactlyOnceWith("u1");
    expect(lastProps(TeamMembersTable).removingIds).toEqual(["u1"]);
  });

  it("does nothing when the confirmation is cancelled", async () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    render(<TeamMembers team={platform} />);

    await clickRemove();

    expect(remove).not.toHaveBeenCalled();
    expect(lastProps(TeamMembersTable).removingIds).toEqual([]);
  });

  it("clears the removing mark once the member is removed", async () => {
    remove.mockResolvedValue(undefined);
    render(<TeamMembers team={platform} />);

    await clickRemove();

    expect(lastProps(TeamMembersTable).removingIds).toEqual([]);
    expect(screen.queryByTestId("error-alert")).not.toBeInTheDocument();
  });

  it.each([
    [new ApiError(404, "User is not a member"), "Could not remove Ada: User is not a member"],
    [new TypeError("Failed to fetch"), "Could not remove Ada: the server can't be reached."],
  ])("shows an error and keeps the table when removing fails (%s)", async (error, message) => {
    remove.mockRejectedValue(error);
    render(<TeamMembers team={platform} />);

    await clickRemove();

    expect(screen.getByTestId("error-alert")).toHaveTextContent(message);
    expect(screen.getByTestId("team-members-table")).toBeInTheDocument();
  });

  it("shows why refreshing failed, keeping the table", () => {
    hookReturns({ status: "success", members: [ada], reloadError: "Failed to fetch" });

    render(<TeamMembers team={platform} />);

    expect(screen.getByTestId("error-alert")).toHaveTextContent(
      "Could not refresh members: Failed to fetch",
    );
    expect(screen.getByTestId("team-members-table")).toBeInTheDocument();
  });

  it("passes the team, the member ids and the reload to the add-member form", () => {
    render(<TeamMembers team={platform} />);

    expect(lastProps(AddTeamMember)).toEqual({ teamId: 7, memberIds: ["u1"], onAdded: reload });
  });

  it("offers adding a member when the team has none yet", () => {
    hookReturns({ status: "success", members: [] });

    render(<TeamMembers team={platform} />);

    expect(lastProps(AddTeamMember).memberIds).toEqual([]);
  });

  it("offers no member changes for a team the user may not edit", () => {
    render(<TeamMembers team={readOnly} />);

    expect(lastProps(TeamMembersTable).onRemove).toBeUndefined();
    expect(AddTeamMember).not.toHaveBeenCalled();
  });

  it("doesn't offer adding a member while the members load", () => {
    hookReturns({ status: "loading" });

    render(<TeamMembers team={platform} />);

    expect(AddTeamMember).not.toHaveBeenCalled();
  });
});
