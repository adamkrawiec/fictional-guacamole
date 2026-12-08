import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TodoDto } from "../todo-dto";
import { MyTodos } from "./my-todos";

const titleFilter = () =>
  within(screen.getByRole("form", { name: "Filter todos" })).getByLabelText("Title");

const todo = (id: number, title: string): TodoDto => ({
  id,
  title,
  status: "todo",
  availableActions: { completePath: `/api/todos/${id}/complete` },
  deadline: "2099-12-01T00:00:00.000Z",
  completedAt: null,
  createdAt: "2026-11-01T10:00:00.000Z",
  owner: { id: "u1", name: "Ada" },
  assigner: null,
});

const listBody = (items: TodoDto[], page: number, pageCount: number) => ({
  todos: items,
  pagination: { page, pageSize: 10, totalCount: items.length, pageCount },
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MyTodos", () => {
  it("lists the signed-in user's todos from /api/todos/my", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(Response.json(listBody([todo(1, "Mine")], 1, 1))),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<MyTodos />);

    expect(await screen.findByRole("cell", { name: "Mine" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/todos/my?page=1", expect.anything());
  });

  it("pages through the todos", async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        Response.json(
          url.endsWith("page=2")
            ? listBody([todo(2, "Second page")], 2, 2)
            : listBody([todo(1, "First page")], 1, 2),
        ),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(<MyTodos />);

    expect(await screen.findByRole("cell", { name: "First page" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByRole("cell", { name: "Second page" })).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/todos/my?page=2", expect.anything());
  });

  it("doesn't show the add form", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(listBody([], 1, 0)))),
    );

    render(<MyTodos />);

    expect(await screen.findByText("No todos yet.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Add a todo" })).toBeInTheDocument();
  });

  it("filters the user's own todos by title", async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        Response.json(
          url.includes("title=")
            ? listBody([todo(2, "Buy milk")], 1, 1)
            : listBody([todo(1, "Walk"), todo(2, "Buy milk")], 1, 1),
        ),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<MyTodos />);
    await screen.findByRole("cell", { name: "Walk" });

    await user.type(titleFilter(), "milk");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByRole("cell", { name: "Buy milk" })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "Walk" })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/todos/my?page=1&title=milk",
      expect.anything(),
    );
  });
});
