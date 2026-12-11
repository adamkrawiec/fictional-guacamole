import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../api/client";
import type { TodoSummary } from "../../../api/todo-summary-dto";
import { getTodoSummary } from "../../../api/todos";
import { useTodosSummary } from "./use-todos-summary";

vi.mock("../../../api/todos", () => ({ getTodoSummary: vi.fn() }));

const summary = (total: number): TodoSummary => ({
  completed: 0,
  overdue: 0,
  total,
  percentage: 0,
});

function held() {
  const answers: Array<(value: TodoSummary) => void> = [];
  vi.mocked(getTodoSummary).mockImplementation(
    () => new Promise<TodoSummary>((resolve) => answers.push(resolve)),
  );
  return answers;
}

const signalOfCall = (index: number) => vi.mocked(getTodoSummary).mock.calls[index][2];

describe("useTodosSummary", () => {
  it("loads the summary for the filters", async () => {
    vi.mocked(getTodoSummary).mockResolvedValue(summary(3));

    const { result } = renderHook(() => useTodosSummary({ title: "dog", ownerId: "u1" }));

    expect(result.current.state).toEqual({ status: "loading" });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: "success", summary: summary(3) }),
    );
    expect(getTodoSummary).toHaveBeenCalledWith(
      "/api/todos/summary",
      { title: "dog", ownerId: "u1" },
      expect.any(AbortSignal),
    );
  });

  it("uses the endpoint it is given", async () => {
    vi.mocked(getTodoSummary).mockResolvedValue(summary(1));

    renderHook(() => useTodosSummary({ endpoint: "/api/todos/my/summary" }));

    await waitFor(() => expect(getTodoSummary).toHaveBeenCalled());
    expect(vi.mocked(getTodoSummary).mock.calls[0][0]).toBe("/api/todos/my/summary");
  });

  it("loads again when a filter changes, and not on a re-render with the same filters", async () => {
    vi.mocked(getTodoSummary).mockResolvedValue(summary(1));
    const { rerender } = renderHook((filters) => useTodosSummary(filters), {
      initialProps: { title: "", ownerId: null as string | null },
    });
    await waitFor(() => expect(getTodoSummary).toHaveBeenCalledTimes(1));

    rerender({ title: "", ownerId: null });
    rerender({ title: "dog", ownerId: null });
    rerender({ title: "dog", ownerId: "u1" });

    await waitFor(() => expect(getTodoSummary).toHaveBeenCalledTimes(3));
    expect(vi.mocked(getTodoSummary).mock.calls.map((call) => call[1])).toEqual([
      { title: "", ownerId: null },
      { title: "dog", ownerId: null },
      { title: "dog", ownerId: "u1" },
    ]);
  });

  it("reloads with the current filters, keeping the old summary meanwhile", async () => {
    const answers = held();
    const { result, rerender } = renderHook((filters) => useTodosSummary(filters), {
      initialProps: { title: "" },
    });
    act(() => answers[0](summary(9)));
    rerender({ title: "dog" });
    act(() => answers[1](summary(1)));
    await waitFor(() => expect(result.current.state).toMatchObject({ summary: summary(1) }));

    act(() => {
      result.current.reload();
    });

    expect(result.current.state).toEqual({ status: "success", summary: summary(1) });
    expect(vi.mocked(getTodoSummary).mock.calls[2][1]).toEqual({
      title: "dog",
      ownerId: undefined,
    });
    act(() => answers[2](summary(2)));
    await waitFor(() => expect(result.current.state).toMatchObject({ summary: summary(2) }));
  });

  it("keeps reload the same function across filter changes", () => {
    held();
    const { result, rerender } = renderHook((filters) => useTodosSummary(filters), {
      initialProps: { title: "" },
    });
    const reload = result.current.reload;

    rerender({ title: "dog" });

    expect(result.current.reload).toBe(reload);
  });

  it("shows the error message when the request fails", async () => {
    vi.mocked(getTodoSummary).mockRejectedValue(new ApiError(403));

    const { result } = renderHook(() => useTodosSummary());

    await waitFor(() =>
      expect(result.current.state).toEqual({ status: "error", error: "API responded with 403" }),
    );
  });

  it("cancels the older request when the filters change, and ignores its late answer", async () => {
    const answers = held();
    const { result, rerender } = renderHook((filters) => useTodosSummary(filters), {
      initialProps: { title: "dog" },
    });

    rerender({ title: "cat" });

    expect(signalOfCall(0)?.aborted).toBe(true);
    expect(signalOfCall(1)?.aborted).toBe(false);
    act(() => answers[1](summary(2)));
    act(() => answers[0](summary(7)));
    await waitFor(() => expect(result.current.state).toMatchObject({ summary: summary(2) }));
  });

  it("cancels the request on unmount", () => {
    held();
    const { unmount } = renderHook(() => useTodosSummary());

    unmount();

    expect(signalOfCall(0)?.aborted).toBe(true);
  });
});
