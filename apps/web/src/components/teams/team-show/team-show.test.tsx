import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TeamDto } from "../../../api/team-dto";
import { lastProps } from "../../../test/props";
import { useTeam } from "../tools/use-team";
import { TeamDetails } from "./team-details";
import { TeamLoadStatus } from "./team-load-status";
import { TeamMembers } from "./team-members";
import { TeamShow } from "./team-show";

vi.mock("../tools/use-team", () => ({ useTeam: vi.fn() }));
vi.mock("./team-load-status", () => ({ TeamLoadStatus: vi.fn(() => null) }));
vi.mock("./team-details", () => ({ TeamDetails: vi.fn(() => null) }));
vi.mock("./team-members", () => ({ TeamMembers: vi.fn(() => null) }));

const platform: TeamDto = {
  id: 7,
  name: "Platform",
  manager: null,
  url: "/teams/7",
  availableActions: {},
};

beforeEach(() => {
  vi.mocked(useTeam).mockReturnValue({ status: "success", team: platform });
});

describe("TeamShow", () => {
  it.each([
    [{ status: "loading" } as const],
    [{ status: "error", error: "Team not found" } as const],
  ])("leaves the %o state to TeamLoadStatus", (state) => {
    vi.mocked(useTeam).mockReturnValue(state);

    render(<TeamShow id="7" />);

    expect(useTeam).toHaveBeenCalledWith("7");
    expect(lastProps(TeamLoadStatus)).toEqual({ state });
    expect(TeamDetails).not.toHaveBeenCalled();
  });

  it("shows the details and the members of the loaded team", () => {
    render(<TeamShow id="7" />);

    expect(lastProps(TeamDetails)).toEqual({ team: platform });
    expect(lastProps(TeamMembers)).toEqual({ team: platform });
  });
});
