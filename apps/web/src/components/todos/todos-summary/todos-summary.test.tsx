import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TodosSummary } from "./todos-summary";

describe("TodosSummary", () => {
  it("shows the loading state", () => {
    render(<TodosSummary state={{ status: "loading" }} />);

    expect(screen.getByText("Loading summary…")).toBeInTheDocument();
  });

  it("shows the error", () => {
    render(<TodosSummary state={{ status: "error", error: "API responded with 403" }} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not load the summary: API responded with 403",
    );
  });

  it("shows the tiles in a labelled region", () => {
    render(
      <TodosSummary
        state={{
          status: "success",
          summary: { completed: 2, overdue: 0, total: 4, percentage: 50 },
        }}
      />,
    );

    expect(screen.getByRole("region", { name: "Todos summary" })).toHaveTextContent("50%");
  });
});
