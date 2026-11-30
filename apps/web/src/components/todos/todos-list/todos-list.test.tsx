import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
    deadline: "2026-12-01T00:00:00.000Z",
    createdAt: "2026-11-01T10:00:00.000Z",
    updatedAt: "2026-11-01T10:00:00.000Z",
  },
  {
    id: 2,
    title: "Walk the dog",
    done: true,
    deadline: "2026-12-01T00:00:00.000Z",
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
    ).toEqual(["Title", "Status", "Deadline"]);
    expect(within(rows[1]).getByRole("cell", { name: "Buy groceries" })).toBeInTheDocument();
    expect(within(rows[1]).getByText("To do")).toBeInTheDocument();
    expect(within(rows[2]).getByRole("cell", { name: "Walk the dog" })).toBeInTheDocument();
    expect(within(rows[2]).getByText("Done")).toBeInTheDocument();
    expect(rows[1].querySelector("time")).toHaveAttribute("datetime", "2026-12-01");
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

  it("shows the add form below the list", async () => {
    mockFetch(Response.json({ todos }));

    render(<TodosList />);

    const table = await screen.findByRole("table");
    const form = screen.getByRole("heading", { name: "Add a todo" }).closest("section");
    if (!form) throw new Error("expected the form section");
    expect(table.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the add form when there are no todos yet", async () => {
    mockFetch(Response.json({ todos: [] }));

    render(<TodosList />);

    expect(await screen.findByText("No todos yet.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add a todo" })).toBeInTheDocument();
  });

  it("hides the add form when canAdd is false", async () => {
    mockFetch(Response.json({ todos }));

    render(<TodosList canAdd={false} />);

    await screen.findByRole("table");
    expect(screen.queryByRole("heading", { name: "Add a todo" })).not.toBeInTheDocument();
  });

  it("reloads the list after a todo is added", async () => {
    const added = {
      id: 3,
      title: "Plan the trip",
      done: false,
      deadline: "2026-11-30T20:00:00.000Z",
      createdAt: "2026-11-30T20:00:00.000Z",
      updatedAt: "2026-11-30T20:00:00.000Z",
    };
    let current = [...todos];
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        current = [...current, added];
        return Response.json({ todo: added }, { status: 201 });
      }
      return Response.json({ todos: current });
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<TodosList />);

    await screen.findByRole("table");
    await user.type(screen.getByLabelText("Title"), "Plan the trip");
    fireEvent.change(screen.getByLabelText("Deadline"), { target: { value: "2026-12-24" } });
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    expect(await screen.findByRole("cell", { name: "Plan the trip" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
