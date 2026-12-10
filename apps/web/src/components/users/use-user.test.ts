import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import type { UserDto } from "../../api/user-dto";
import { getUser } from "../../api/users";
import { useUser } from "./use-user";

vi.mock("../../api/users", () => ({ getUser: vi.fn() }));

const ada: UserDto = { id: "u1", name: "Ada", email: "ada@example.com" };

describe("useUser", () => {
  it("loads the user with the given id", async () => {
    vi.mocked(getUser).mockResolvedValue(ada);

    const { result } = renderHook(() => useUser("u1"));

    expect(result.current).toEqual({ status: "loading" });
    await waitFor(() => expect(result.current).toEqual({ status: "success", user: ada }));
    expect(getUser).toHaveBeenCalledWith("u1", expect.any(AbortSignal));
  });

  it.each([
    [new ApiError(401), "Sign in to see this user"],
    [new ApiError(404), "User not found"],
    [new ApiError(500), "API responded with 500"],
    [new TypeError("Failed to fetch"), "Failed to fetch"],
  ])("explains a failed load (%s)", async (error, message) => {
    vi.mocked(getUser).mockRejectedValue(error);

    const { result } = renderHook(() => useUser("u1"));

    await waitFor(() => expect(result.current).toEqual({ status: "error", error: message }));
  });

  it("loads again when the id changes, cancelling the older request", async () => {
    vi.mocked(getUser).mockImplementation(async (id) => ({ ...ada, id }));
    const { result, rerender } = renderHook((id) => useUser(id), { initialProps: "u1" });
    await waitFor(() => expect(result.current).toMatchObject({ user: { id: "u1" } }));

    rerender("u2");

    expect(result.current).toEqual({ status: "loading" });
    expect(vi.mocked(getUser).mock.calls[0][1]?.aborted).toBe(true);
    await waitFor(() => expect(result.current).toMatchObject({ user: { id: "u2" } }));
  });
});
