import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import type { TeamDto } from "../../api/team-dto";
import { updateTeam } from "../../api/teams";
import { lastProps } from "../../test/props";
import { EditTeam } from "./edit-team";
import { TeamForm } from "./team-form";
import { TeamLoadStatus } from "./team-show/team-load-status";
import { useTeam } from "./tools/use-team";

vi.mock("react-router", () => ({ useNavigate: vi.fn() }));
vi.mock("../../api/teams", () => ({ updateTeam: vi.fn() }));
vi.mock("./tools/use-team", () => ({ useTeam: vi.fn() }));
vi.mock("../alert/error-alert", () => ({
  ErrorAlert: ({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  ),
}));
vi.mock("./team-form", () => ({ TeamForm: vi.fn(() => null) }));
vi.mock("./team-show/team-load-status", () => ({ TeamLoadStatus: vi.fn(() => null) }));

const platform: TeamDto = {
  id: 7,
  name: "Platform",
  manager: { id: "u1", name: "Ada" },
  url: "/teams/7",
  editPath: "/teams/7/edit",
};
const navigate = vi.fn();
const values = { name: "Design", managerId: null };

const submit = () =>
  act(async () => {
    lastProps(TeamForm).onSubmit(values);
  });

beforeEach(() => {
  vi.mocked(useNavigate).mockReturnValue(navigate);
  vi.mocked(useTeam).mockReturnValue({ status: "success", team: platform });
});

describe("EditTeam", () => {
  it.each([
    [{ status: "loading" } as const],
    [{ status: "error", error: "Team not found" } as const],
  ])("leaves the %o state to TeamLoadStatus, with no form", (state) => {
    vi.mocked(useTeam).mockReturnValue(state);

    render(<EditTeam id="7" />);

    expect(useTeam).toHaveBeenCalledWith("7");
    expect(lastProps(TeamLoadStatus)).toEqual({ state });
    expect(TeamForm).not.toHaveBeenCalled();
  });

  it("fills the form with the loaded team", () => {
    render(<EditTeam id="7" />);

    expect(lastProps(TeamForm)).toMatchObject({
      initialTeam: platform,
      saving: false,
      error: null,
    });
  });

  it("shows a message instead of the form for a team that can't be edited", () => {
    vi.mocked(useTeam).mockReturnValue({
      status: "success",
      team: { ...platform, editPath: undefined },
    });

    render(<EditTeam id="7" />);

    expect(screen.getByTestId("error-alert")).toHaveTextContent("You can't edit this team");
    expect(TeamForm).not.toHaveBeenCalled();
  });

  it("updates the team and goes to the teams page", async () => {
    vi.mocked(updateTeam).mockResolvedValue({ ...platform, name: "Design", manager: null });
    render(<EditTeam id="7" />);

    await submit();

    expect(updateTeam).toHaveBeenCalledExactlyOnceWith(7, values);
    expect(navigate).toHaveBeenCalledExactlyOnceWith("/teams");
  });

  it("marks the form as saving until the API answers", async () => {
    vi.mocked(updateTeam).mockReturnValue(new Promise(() => {}));
    render(<EditTeam id="7" />);

    await submit();

    expect(lastProps(TeamForm)).toMatchObject({ saving: true, error: null });
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each([
    [new ApiError(401, "Unauthorized"), "Sign in to edit a team"],
    [new ApiError(404, "Team not found"), "Team not found"],
  ])(
    "passes an error to the form and stays on the page when saving fails (%s)",
    async (error, message) => {
      vi.mocked(updateTeam).mockRejectedValue(error);
      render(<EditTeam id="7" />);

      await submit();

      expect(lastProps(TeamForm)).toMatchObject({ saving: false, error: message });
      expect(navigate).not.toHaveBeenCalled();
    },
  );
});
