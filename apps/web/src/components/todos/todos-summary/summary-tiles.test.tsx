import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SummaryTiles } from "./summary-tiles";

const summary = { completed: 3, overdue: 1, total: 8, percentage: 37 };

const tile = (label: string) => screen.getByText(label).parentElement as HTMLElement;

describe("SummaryTiles", () => {
  it("shows total, completed, overdue and the completion percentage", () => {
    render(<SummaryTiles summary={summary} />);

    expect(within(tile("Total")).getByText("8")).toBeInTheDocument();
    expect(within(tile("Completed")).getByText("3")).toBeInTheDocument();
    expect(within(tile("Overdue")).getByText("1")).toBeInTheDocument();
    expect(within(tile("Completion")).getByText("37%")).toBeInTheDocument();
  });

  it("inverts the total tile: dark background, light text; the rest stay light", () => {
    render(<SummaryTiles summary={summary} />);

    expect(tile("Total")).toHaveClass("bg-slate-900", "text-white");
    for (const label of ["Completed", "Overdue", "Completion"]) {
      expect(tile(label)).toHaveClass("bg-white");
      expect(tile(label)).not.toHaveClass("bg-slate-900");
    }
  });

  it("groups the tiles as a filter, with Total, Completed and Overdue as toggle buttons", () => {
    render(<SummaryTiles summary={summary} onSelect={() => {}} />);

    const group = screen.getByRole("group", { name: "Filter todos by state" });
    expect(within(group).getByRole("button", { name: /Total/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(group).getByRole("button", { name: /Completed/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(within(group).getByRole("button", { name: /Overdue/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(within(group).queryByRole("button", { name: /Completion/ })).not.toBeInTheDocument();
  });

  it("marks the selected state's tile", () => {
    render(<SummaryTiles summary={summary} selectedStatus="overdue" onSelect={() => {}} />);

    expect(screen.getByRole("button", { name: /Overdue/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Total/ })).toHaveAttribute("aria-pressed", "false");
    expect(tile("Overdue")).toHaveClass("outline-sky-500");
  });

  it("emits the state of the clicked tile, and undefined for Total", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<SummaryTiles summary={summary} selectedStatus="completed" onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: /Overdue/ }));
    await user.click(screen.getByRole("button", { name: /Completed/ }));
    await user.click(screen.getByRole("button", { name: /Total/ }));

    expect(onSelect.mock.calls).toEqual([["overdue"], ["completed"], [undefined]]);
  });

  it("isn't clickable without onSelect", () => {
    render(<SummaryTiles summary={summary} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
