import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UserDto } from "../../../api/user-dto";
import { searchUsers } from "../../../api/users";
import { useUserSearch } from "./use-user-search";

vi.mock("../../../api/users", () => ({ searchUsers: vi.fn() }));

const ada: UserDto = { id: "u1", name: "Ada Lovelace", email: "ada@example.com" };
const alan: UserDto = { id: "u2", name: "Alan Turing", email: "alan@example.com" };

const settle = () => act(async () => {});
const wait = (ms: number) =>
  act(async () => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useUserSearch", () => {
  it("stays idle, without a request, below the minimum length", async () => {
    const { result } = renderHook(() => useUserSearch("/api/users", " a ", { minQueryLength: 2 }));

    await wait(1000);

    expect(result.current).toEqual({ status: "idle", users: [] });
    expect(searchUsers).not.toHaveBeenCalled();
  });

  it("waits for the debounce, then searches the endpoint with the trimmed name", async () => {
    vi.mocked(searchUsers).mockResolvedValue([ada]);
    const { result } = renderHook(() =>
      useUserSearch("/api/people?role=user", "  ad  ", { debounceMs: 300 }),
    );

    expect(result.current.status).toBe("loading");
    await wait(299);
    expect(searchUsers).not.toHaveBeenCalled();
    await wait(1);
    await settle();

    expect(searchUsers).toHaveBeenCalledWith(
      "/api/people?role=user",
      "ad",
      expect.any(AbortSignal),
      undefined,
    );
    expect(result.current).toEqual({ status: "success", users: [ada] });
  });

  it("loads users up to the limit at once when enabled with an empty query", async () => {
    vi.mocked(searchUsers).mockResolvedValue([ada]);
    const { result } = renderHook(() =>
      useUserSearch("/api/users", "", { enabled: true, limit: 10 }),
    );

    await wait(0);
    await settle();

    expect(searchUsers).toHaveBeenCalledWith("/api/users", "", expect.any(AbortSignal), 10);
    expect(result.current).toEqual({ status: "success", users: [ada] });
  });

  it("cancels that load and goes idle when disabled", async () => {
    vi.mocked(searchUsers).mockImplementation(() => new Promise<UserDto[]>(() => {}));
    const { result, rerender } = renderHook(
      (enabled) => useUserSearch("/api/users", "", { enabled }),
      { initialProps: true },
    );
    await wait(0);

    rerender(false);

    expect(vi.mocked(searchUsers).mock.calls[0][2]?.aborted).toBe(true);
    expect(result.current).toEqual({ status: "idle", users: [] });
  });

  it("turns quick typing into one request", async () => {
    vi.mocked(searchUsers).mockResolvedValue([alan]);
    const { rerender } = renderHook((query) => useUserSearch("/api/users", query), {
      initialProps: "al",
    });

    await wait(100);
    rerender("ala");
    await wait(100);
    rerender("alan");
    await wait(300);
    await settle();

    expect(searchUsers).toHaveBeenCalledTimes(1);
    expect(vi.mocked(searchUsers).mock.calls[0][1]).toBe("alan");
  });

  it("reports an error when the search fails", async () => {
    vi.mocked(searchUsers).mockRejectedValue(new Error("API responded with 500"));
    const { result } = renderHook(() => useUserSearch("/api/users", "ad", { debounceMs: 0 }));

    await wait(0);
    await settle();

    expect(result.current).toEqual({ status: "error", users: [] });
  });

  it("cancels the previous search, so its late answer can't replace newer results", async () => {
    const answers: Array<(users: UserDto[]) => void> = [];
    vi.mocked(searchUsers).mockImplementation(
      () => new Promise<UserDto[]>((resolve) => answers.push(resolve)),
    );
    const { result, rerender } = renderHook(
      (query) => useUserSearch("/api/users", query, { debounceMs: 0 }),
      { initialProps: "ad" },
    );
    await wait(0);

    rerender("al");
    await wait(0);

    expect(vi.mocked(searchUsers).mock.calls[0][2]?.aborted).toBe(true);
    answers[1]([alan]);
    await settle();
    answers[0]([ada]);
    await settle();
    expect(result.current).toEqual({ status: "success", users: [alan] });
  });
});
