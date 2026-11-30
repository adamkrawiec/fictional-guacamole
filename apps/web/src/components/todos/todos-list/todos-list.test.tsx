import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TodosList } from "./todos-list";

function mockFetch(result: Response | Error) {
  const fetchMock = vi.fn(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const todos = [
  {
    id: 1,
    title: "Buy groceries",
    done: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    updatedAt: "2026-11-01T10:00:00.000Z",
  },
  {
    id: 2,
    title: "Walk the dog",
    done: true,
    createdAt: "2026-11-02T10:00:00.000Z",
    updatedAt: "2026-11-03T10:00:00.000Z",
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TodosList", () => {
  it("shows a loading state, then a row per todo with title, status and date", async () => {
    const fetchMock = mockFetch(Response.json({ todos }));

    render(<TodosList />);

    expect(screen.getByText("Loading todos…")).toBeInTheDocument();
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");

    expect(rows).toHaveLength(3);
    expect(
      within(rows[0])
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Title", "Status", "Created"]);
    expect(within(rows[1]).getByRole("cell", { name: "Buy groceries" })).toBeInTheDocument();
    expect(within(rows[1]).getByText("To do")).toBeInTheDocument();
    expect(within(rows[2]).getByRole("cell", { name: "Walk the dog" })).toBeInTheDocument();
    expect(within(rows[2]).getByText("Done")).toBeInTheDocument();
    expect(rows[1].querySelector("time")).toHaveAttribute("datetime", todos[0].createdAt);
    expect(fetchMock).toHaveBeenCalledWith("/api/todos", expect.anything());
  });

  it("shows a message when there are no todos", async () => {
    mockFetch(Response.json({ todos: [] }));

    render(<TodosList />);

    expect(await screen.findByText("No todos yet.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows an error when the API responds with an error status", async () => {
    mockFetch(Response.json({ error: "Boom" }, { status: 500 }));

    render(<TodosList />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load todos: API responded with 500",
    );
  });

  it("shows an error when the request fails", async () => {
    mockFetch(new TypeError("Failed to fetch"));

    render(<TodosList />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load todos: Failed to fetch",
    );
  });
});
