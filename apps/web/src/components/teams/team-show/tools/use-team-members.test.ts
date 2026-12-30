import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../../api/client";
import type { TeamMemberDto } from "../../../../api/team-dto";
import { listTeamMembers, removeTeamMember } from "../../../../api/teams";
import { useTeamMembers } from "./use-team-members";

vi.mock("../../../../api/teams", () => ({ listTeamMembers: vi.fn(), removeTeamMember: vi.fn() }));

const ada: TeamMemberDto = { id: "u1", name: "Ada" };
const grace: TeamMemberDto = { id: "u2", name: "Grace" };

async function loaded() {
  const hook = renderHook(() => useTeamMembers(7));
  await waitFor(() => expect(hook.result.current.state.status).toBe("success"));
  return hook;
}

beforeEach(() => {
  vi.mocked(listTeamMembers).mockReset().mockResolvedValue([ada, grace]);
  vi.mocked(removeTeamMember).mockReset();
});

describe("useTeamMembers", () => {
  it("loads the members of the team", async () => {
    const { result } = renderHook(() => useTeamMembers(7));

    expect(result.current.state).toEqual({ status: "loading" });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: "success", members: [ada, grace] }),
    );
    expect(listTeamMembers).toHaveBeenCalledWith(7, expect.any(AbortSignal));
  });

  it.each([
    [new ApiError(403), "You don't have access to this team"],
    [new ApiError(404), "Team not found"],
    [new TypeError("Failed to fetch"), "Failed to fetch"],
  ])("explains a failed load (%s)", async (error, message) => {
    vi.mocked(listTeamMembers).mockRejectedValue(error);

    const { result } = renderHook(() => useTeamMembers(7));

    await waitFor(() => expect(result.current.state).toEqual({ status: "error", error: message }));
  });

  it("removes the member and drops only that one from the list", async () => {
    vi.mocked(removeTeamMember).mockResolvedValue(undefined);
    const { result } = await loaded();

    await act(() => result.current.remove("u1"));

    expect(removeTeamMember).toHaveBeenCalledExactlyOnceWith(7, "u1");
    expect(result.current.state).toEqual({ status: "success", members: [grace] });
  });

  it("keeps both rows out when two removes overlap", async () => {
    vi.mocked(removeTeamMember).mockResolvedValue(undefined);
    const { result } = await loaded();

    await act(() => Promise.all([result.current.remove("u1"), result.current.remove("u2")]));

    expect(result.current.state).toEqual({ status: "success", members: [] });
  });

  it("rejects and keeps the member when removing fails", async () => {
    const error = new ApiError(500);
    vi.mocked(removeTeamMember).mockRejectedValue(error);
    const { result } = await loaded();

    await act(() => expect(result.current.remove("u1")).rejects.toBe(error));

    expect(result.current.state).toEqual({ status: "success", members: [ada, grace] });
    expect(listTeamMembers).toHaveBeenCalledTimes(1);
  });

  it("rejects and fetches the members again when the member is already gone", async () => {
    const error = new ApiError(404);
    vi.mocked(removeTeamMember).mockRejectedValue(error);
    const { result } = await loaded();
    vi.mocked(listTeamMembers).mockResolvedValue([grace]);

    await act(() => expect(result.current.remove("u1")).rejects.toBe(error));

    await waitFor(() =>
      expect(result.current.state).toEqual({ status: "success", members: [grace] }),
    );
  });

  it("restarts a reload in flight when a remove succeeds, so the removed row stays out", async () => {
    vi.mocked(removeTeamMember).mockResolvedValue(undefined);
    const { result } = await loaded();
    vi.mocked(listTeamMembers)
      .mockReturnValueOnce(new Promise(() => {}))
      .mockResolvedValueOnce([grace]);

    act(() => result.current.reload());
    await act(() => result.current.remove("u1"));

    expect(listTeamMembers).toHaveBeenCalledTimes(3);
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: "success", members: [grace] }),
    );
  });

  it("does not fetch again after a remove when no load is in flight", async () => {
    vi.mocked(removeTeamMember).mockResolvedValue(undefined);
    const { result } = await loaded();

    await act(() => result.current.remove("u1"));

    expect(listTeamMembers).toHaveBeenCalledTimes(1);
  });

  it("keeps the list and reports the error when a reload fails", async () => {
    const { result } = await loaded();
    vi.mocked(listTeamMembers).mockRejectedValue(new TypeError("Failed to fetch"));

    act(() => result.current.reload());

    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: "success",
        members: [ada, grace],
        reloadError: "Failed to fetch",
      }),
    );
  });

  it("fetches the members again on reload, keeping the list until they arrive", async () => {
    const { result } = await loaded();
    vi.mocked(listTeamMembers).mockResolvedValue([grace]);

    act(() => result.current.reload());

    expect(result.current.state).toEqual({ status: "success", members: [ada, grace] });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: "success", members: [grace] }),
    );
  });
});
