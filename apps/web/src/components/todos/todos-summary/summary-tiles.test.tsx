import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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

  it("labels every value, as a definition list", () => {
    const { container } = render(<SummaryTiles summary={summary} />);

    expect(container.querySelector("dl")).not.toBeNull();
    expect(container.querySelectorAll("dt")).toHaveLength(4);
    expect(container.querySelectorAll("dd")).toHaveLength(4);
  });
});
