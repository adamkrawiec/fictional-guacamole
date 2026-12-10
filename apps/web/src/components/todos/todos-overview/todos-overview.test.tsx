import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../../test/props";
import { TodosList } from "../todos-list/todos-list";
import { TodosSummary } from "../todos-summary/todos-summary";
import { useTodosSummary } from "../todos-summary/use-todos-summary";
import { TodosOverview } from "./todos-overview";

vi.mock("../todos-summary/use-todos-summary", () => ({ useTodosSummary: vi.fn() }));
vi.mock("../todos-summary/todos-summary", () => ({ TodosSummary: vi.fn(() => null) }));
vi.mock("../todos-list/todos-list", () => ({ TodosList: vi.fn(() => null) }));

const summaryState = {
  status: "success" as const,
  summary: { completed: 1, overdue: 0, total: 2, percentage: 50 },
};

function setup() {
  const reload = vi.fn();
  vi.mocked(useTodosSummary).mockReturnValue({ state: summaryState, reload });
  render(<TodosOverview />);
  return { reload };
}

describe("TodosOverview", () => {
  it("shows the summary state, with no state picked", () => {
    setup();

    expect(lastProps(TodosSummary)).toMatchObject({
      state: summaryState,
      selectedStatus: undefined,
    });
  });

  it("shows the list with the add form, the title and owner filters, and no state", () => {
    setup();

    expect(lastProps(TodosList)).toMatchObject({
      canAdd: true,
      status: undefined,
      filters: ["title", "owner"],
    });
  });

  it("refreshes the summary when the list's todos change", () => {
    const { reload } = setup();

    expect(lastProps(TodosList).onTodosChanged).toBe(reload);
  });

  it("starts the summary without filters", () => {
    setup();

    expect(useTodosSummary).toHaveBeenLastCalledWith({ title: "", ownerId: "" });
  });

  it("filters the summary by the search the list emits", () => {
    setup();

    act(() => lastProps(TodosList).onSearch?.("dog", "u1"));

    expect(useTodosSummary).toHaveBeenLastCalledWith({ title: "dog", ownerId: "u1" });
  });

  it("passes the state picked in the summary to the list and back to the summary", () => {
    setup();

    act(() => lastProps(TodosSummary).onSelect?.("overdue"));

    expect(lastProps(TodosList).status).toBe("overdue");
    expect(lastProps(TodosSummary).selectedStatus).toBe("overdue");
  });

  it("clears the state when Total is picked", () => {
    setup();
    act(() => lastProps(TodosSummary).onSelect?.("completed"));

    act(() => lastProps(TodosSummary).onSelect?.(undefined));

    expect(lastProps(TodosList).status).toBeUndefined();
    expect(lastProps(TodosSummary).selectedStatus).toBeUndefined();
  });

  it("doesn't filter the summary by the picked state", () => {
    setup();

    act(() => lastProps(TodosSummary).onSelect?.("overdue"));

    expect(useTodosSummary).toHaveBeenLastCalledWith({ title: "", ownerId: "" });
  });
});
