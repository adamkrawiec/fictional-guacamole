import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../../test/props";
import { SummaryTiles } from "./summary-tiles";
import { TodosSummary } from "./todos-summary";

vi.mock("./summary-tiles", () => ({ SummaryTiles: vi.fn(() => null) }));
vi.mock("../../alert/error-alert", () => ({
  ErrorAlert: vi.fn(({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  )),
}));

const summary = { completed: 2, overdue: 0, total: 4, percentage: 50 };

describe("TodosSummary", () => {
  it("shows the loading state, without tiles", () => {
    render(<TodosSummary state={{ status: "loading" }} />);

    expect(screen.getByTestId("todos-summary-loading")).toBeInTheDocument();
    expect(SummaryTiles).not.toHaveBeenCalled();
  });

  it("shows the error, without tiles", () => {
    render(<TodosSummary state={{ status: "error", error: "API responded with 403" }} />);

    expect(screen.getByTestId("error-alert")).toHaveTextContent(
      "Could not load the summary: API responded with 403",
    );
    expect(SummaryTiles).not.toHaveBeenCalled();
  });

  it("passes the summary, the selected state and onSelect to the tiles", () => {
    const onSelect = vi.fn();
    render(
      <TodosSummary
        state={{ status: "success", summary }}
        selectedStatus="overdue"
        onSelect={onSelect}
      />,
    );

    expect(lastProps(SummaryTiles)).toEqual({ summary, selectedStatus: "overdue", onSelect });
    expect(screen.queryByTestId("todos-summary-loading")).not.toBeInTheDocument();
  });

  it("is a region labelled Todos summary", () => {
    render(<TodosSummary state={{ status: "loading" }} />);

    expect(screen.getByTestId("todos-summary")).toHaveAttribute("aria-label", "Todos summary");
  });
});
