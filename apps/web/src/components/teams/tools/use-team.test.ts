import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../api/client";
import type { TeamDto } from "../../../api/team-dto";
import { getTeam } from "../../../api/teams";
import { useTeam } from "./use-team";

vi.mock("../../../api/teams", () => ({ getTeam: vi.fn() }));

const platform: TeamDto = {
  id: 1,
  name: "Platform",
  manager: null,
  url: "/teams/1",
  availableActions: {},
};

describe("useTeam", () => {
  it("loads the team with the given id", async () => {
    vi.mocked(getTeam).mockResolvedValue(platform);

    const { result } = renderHook(() => useTeam("1"));

    expect(result.current).toEqual({ status: "loading" });
    await waitFor(() => expect(result.current).toEqual({ status: "success", team: platform }));
    expect(getTeam).toHaveBeenCalledWith("1", expect.any(AbortSignal));
  });

  it.each([
    [new ApiError(401), "Sign in to see this team"],
    [new ApiError(403), "You don't have access to this team"],
    [new ApiError(404), "Team not found"],
    [new ApiError(500), "API responded with 500"],
    [new TypeError("Failed to fetch"), "Failed to fetch"],
  ])("explains a failed load (%s)", async (error, message) => {
    vi.mocked(getTeam).mockRejectedValue(error);

    const { result } = renderHook(() => useTeam("1"));

    await waitFor(() => expect(result.current).toEqual({ status: "error", error: message }));
  });

  it("loads again when the id changes, cancelling the older request", async () => {
    vi.mocked(getTeam)
      .mockReset()
      .mockImplementation(async (id) => ({ ...platform, id: Number(id) }));
    const { result, rerender } = renderHook((id) => useTeam(id), { initialProps: "1" });
    await waitFor(() => expect(result.current).toMatchObject({ team: { id: 1 } }));

    rerender("2");

    expect(result.current).toEqual({ status: "loading" });
    expect(vi.mocked(getTeam).mock.calls[0][1]?.aborted).toBe(true);
    await waitFor(() => expect(result.current).toMatchObject({ team: { id: 2 } }));
  });
});
