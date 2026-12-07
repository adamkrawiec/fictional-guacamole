import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TodosSummary } from "./todos-summary";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TodosSummary", () => {
  it("loads the summary from /api/todos/summary and shows the tiles", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ summary: { completed: 2, overdue: 0, total: 4, percentage: 50 } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<TodosSummary />);

    expect(screen.getByText("Loading summary…")).toBeInTheDocument();
    expect(await screen.findByText("50%")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/todos/summary", expect.anything());
  });

  it("shows an error when the API fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 403 })),
    );

    render(<TodosSummary />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load the summary: API responded with 403",
    );
  });

  it.each([
    ["an empty summary", { summary: {} }],
    ["no summary at all", { todos: [] }],
    ["an empty body", null],
  ])("shows 0 for every count on %s", async (_case, body) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(body)),
    );

    render(<TodosSummary />);

    expect(await screen.findByText("0%")).toBeInTheDocument();
    expect(screen.getAllByText("0")).toHaveLength(3);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows 0 only for the counts that are missing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ summary: { total: 5 } })),
    );

    render(<TodosSummary />);

    expect(await screen.findByText("5")).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.getAllByText("0")).toHaveLength(2);
  });
});
