import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TodoDto } from "../todo-dto";
import { TodosList } from "./todos-list";

vi.mock("../../users/user-picker/user-select", () => ({
  UserSelect: ({ label, onChange }: { label: string; onChange?: (id: string | null) => void }) => (
    <label>
      {label}
      <select onChange={(event) => onChange?.(event.target.value || null)}>
        <option value="">Anyone</option>
        <option value="u1">Ada</option>
        <option value="u2">Alan</option>
      </select>
    </label>
  ),
}));

function mockFetch(result: Response | Error) {
  const fetchMock = vi.fn(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const todos: TodoDto[] = [
  {
    id: 1,
    title: "Buy groceries",
    status: "todo",
    availableActions: { completePath: "/api/todos/1/complete" },
    deadline: "2026-12-01T00:00:00.000Z",
    completedAt: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    owner: { id: "u1", name: "Ada" },
    assigner: null,
  },
  {
    id: 2,
    title: "Walk the dog",
    status: "completed",
    availableActions: {},
    deadline: "2026-12-01T00:00:00.000Z",
    completedAt: "2026-11-03T10:00:00.000Z",
    createdAt: "2026-11-02T10:00:00.000Z",
    owner: { id: "u1", name: "Ada" },
    assigner: null,
  },
  {
    id: 3,
    title: "File taxes",
    status: "overdue",
    availableActions: { completePath: "/api/todos/3/complete" },
    deadline: "2026-11-15T00:00:00.000Z",
    completedAt: null,
    createdAt: "2026-11-03T10:00:00.000Z",
    owner: { id: "u1", name: "Ada" },
    assigner: { id: "u2", name: "Alan" },
  },
];

const listBody = (items: unknown[], page = 1, pageCount = 1) => ({
  todos: items,
  pagination: { page, pageSize: 10, totalCount: items.length, pageCount },
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TodosList", () => {
  it("strikes through only completed todos", async () => {
    mockFetch(Response.json(listBody(todos)));

    render(<TodosList />);

    expect(await screen.findByRole("cell", { name: "Walk the dog" })).toHaveClass("line-through");
    expect(screen.getByRole("cell", { name: "Buy groceries" })).not.toHaveClass("line-through");
    expect(screen.getByRole("cell", { name: "File taxes" })).not.toHaveClass("line-through");
  });

  it("shows a loading state, then a row per todo with title, status and date", async () => {
    const fetchMock = mockFetch(Response.json(listBody(todos)));

    render(<TodosList />);

    expect(screen.getByText("Loading todos…")).toBeInTheDocument();
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");

    expect(rows).toHaveLength(4);
    expect(
      within(rows[0])
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Title", "Owner", "Status", "Deadline"]);
    expect(within(rows[1]).getByRole("cell", { name: "Buy groceries" })).toBeInTheDocument();
    expect(within(rows[1]).getByText("To do")).toBeInTheDocument();
    expect(within(rows[2]).getByRole("cell", { name: "Walk the dog" })).toBeInTheDocument();
    expect(within(rows[2]).getByText("Completed")).toBeInTheDocument();
    expect(within(rows[3]).getByRole("cell", { name: "File taxes" })).toBeInTheDocument();
    expect(within(rows[3]).getByText("Overdue")).toBeInTheDocument();
    expect(rows[1].querySelector("time")).toHaveAttribute("datetime", "2026-12-01");
    expect(fetchMock).toHaveBeenCalledWith("/api/todos?page=1", expect.anything());
  });

  it("shows a message when there are no todos", async () => {
    mockFetch(Response.json(listBody([], 1, 0)));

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
    mockFetch(Response.json(listBody(todos)));

    render(<TodosList />);

    const table = await screen.findByRole("table");
    const form = screen.getByRole("heading", { name: "Add a todo" }).closest("section");
    if (!form) throw new Error("expected the form section");
    expect(table.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the add form when there are no todos yet", async () => {
    mockFetch(Response.json(listBody([], 1, 0)));

    render(<TodosList />);

    expect(await screen.findByText("No todos yet.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add a todo" })).toBeInTheDocument();
  });

  it("hides the add form when canAdd is false", async () => {
    mockFetch(Response.json(listBody(todos)));

    render(<TodosList canAdd={false} />);

    await screen.findByRole("table");
    expect(screen.queryByRole("heading", { name: "Add a todo" })).not.toBeInTheDocument();
  });

  it("reloads the list after a todo is added", async () => {
    const added: TodoDto = {
      id: 4,
      title: "Plan the trip",
      status: "todo",
      availableActions: { completePath: "/api/todos/4/complete" },
      deadline: "2026-12-24T00:00:00.000Z",
      completedAt: null,
      createdAt: "2026-11-30T20:00:00.000Z",
      owner: { id: "u1", name: "Ada" },
      assigner: null,
    };
    let current = [...todos];
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        current = [...current, added];
        return Response.json({ todo: added }, { status: 201 });
      }
      return Response.json(listBody(current));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<TodosList />);

    await screen.findByRole("table");
    await user.type(screen.getByTestId("form-title-input"), "Plan the trip");
    fireEvent.change(screen.getByLabelText("Deadline"), { target: { value: "2026-12-24" } });
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    expect(await screen.findByRole("cell", { name: "Plan the trip" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("doesn't show page controls when everything fits on one page", async () => {
    mockFetch(Response.json(listBody(todos)));

    render(<TodosList />);

    await screen.findByRole("table");
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  });

  it("moves between pages with Next and Previous", async () => {
    const [first, second] = todos;
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith("page=2")
        ? Response.json(listBody([second], 2, 2))
        : Response.json(listBody([first], 1, 2)),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<TodosList />);

    expect(await screen.findByRole("cell", { name: first.title })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Pagination" })).toHaveTextContent("Page 1 of 2");
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByRole("cell", { name: second.title })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: first.title })).not.toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Pagination" })).toHaveTextContent("Page 2 of 2");
    expect(fetchMock).toHaveBeenLastCalledWith("/api/todos?page=2", expect.anything());

    await user.click(screen.getByRole("button", { name: "Previous" }));

    expect(await screen.findByRole("cell", { name: first.title })).toBeInTheDocument();
  });

  it("completes a todo when its status badge is clicked, then reloads the page", async () => {
    let current = [...todos];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "PUT") {
        current = current.map(
          (todo): TodoDto =>
            url === todo.availableActions.completePath
              ? { ...todo, status: "completed", availableActions: {} }
              : todo,
        );
        return Response.json({ todo: {} });
      }
      return Response.json(listBody(current));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<TodosList />);

    await user.click(
      await screen.findByRole("button", { name: 'Mark "Buy groceries" as completed' }),
    );

    expect(fetchMock).toHaveBeenCalledWith("/api/todos/1/complete", { method: "PUT" });
    expect(await screen.findByRole("cell", { name: "Buy groceries" })).toHaveClass("line-through");
    expect(
      screen.queryByRole("button", { name: 'Mark "Buy groceries" as completed' }),
    ).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/todos?page=1", expect.anything());
  });

  it("calls the completePath link the API sent", async () => {
    const custom = { ...todos[0], availableActions: { completePath: "/somewhere/else" } };
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === "PUT" ? Response.json({}) : Response.json(listBody([custom])),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<TodosList />);

    await user.click(
      await screen.findByRole("button", { name: 'Mark "Buy groceries" as completed' }),
    );

    expect(fetchMock).toHaveBeenCalledWith("/somewhere/else", { method: "PUT" });
  });

  it("only makes a badge clickable when the API sends a completePath link", async () => {
    const withoutLink = { ...todos[0], availableActions: {} };
    mockFetch(Response.json(listBody([withoutLink])));

    render(<TodosList />);

    expect(await screen.findByText("To do")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mark/ })).not.toBeInTheDocument();
  });

  it("doesn't make completed todos clickable", async () => {
    mockFetch(Response.json(listBody(todos)));

    render(<TodosList />);

    await screen.findByRole("table");
    expect(screen.getByRole("button", { name: 'Mark "File taxes" as completed' })).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: 'Mark "Walk the dog" as completed' }),
    ).not.toBeInTheDocument();
  });

  it("shows an error and keeps the list when completing fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) =>
        init?.method === "PUT"
          ? Response.json({ error: "Not found" }, { status: 404 })
          : Response.json(listBody(todos)),
      ),
    );
    const user = userEvent.setup();
    render(<TodosList />);

    await user.click(await screen.findByRole("button", { name: 'Mark "File taxes" as completed' }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      'Could not complete "File taxes": Not found',
    );
    expect(screen.getByRole("cell", { name: "File taxes" })).not.toHaveClass("line-through");
  });

  describe("title filter", () => {
    function mockSearchableApi() {
      const fetchMock = vi.fn(async (url: string) => {
        const title = new URL(url, "http://localhost").searchParams.get("title");
        const page = Number(new URL(url, "http://localhost").searchParams.get("page"));
        if (!title) return Response.json(listBody(todos, page, 2));
        const matches = todos.filter((todo) =>
          todo.title.toLowerCase().includes(title.toLowerCase()),
        );
        return Response.json(listBody(matches));
      });
      vi.stubGlobal("fetch", fetchMock);
      return fetchMock;
    }

    it("shows the filter above the list", async () => {
      mockSearchableApi();

      render(<TodosList />);

      expect(await screen.findByRole("table")).toBeInTheDocument();
      expect(screen.getByTestId("text-search-input")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    });

    it("shows the loading state while searching, then only the matching todos", async () => {
      let answerSearch: (response: Response) => void = () => {};
      const fetchMock = vi.fn((url: string) =>
        url.includes("title=")
          ? new Promise<Response>((resolve) => {
              answerSearch = resolve;
            })
          : Promise.resolve(Response.json(listBody(todos))),
      );
      vi.stubGlobal("fetch", fetchMock);
      const user = userEvent.setup();
      render(<TodosList />);
      await screen.findByRole("table");

      await user.type(screen.getByTestId("text-search-input"), "DOG");
      await user.click(screen.getByRole("button", { name: "Search" }));

      expect(screen.getByText("Loading todos…")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Searching…" })).toBeDisabled();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();

      answerSearch(Response.json(listBody([todos[1]])));

      expect(await screen.findByRole("cell", { name: "Walk the dog" })).toBeInTheDocument();
      expect(screen.queryByRole("cell", { name: "Buy groceries" })).not.toBeInTheDocument();
      expect(screen.queryByRole("cell", { name: "File taxes" })).not.toBeInTheDocument();
      expect(fetchMock).toHaveBeenLastCalledWith("/api/todos?page=1&title=DOG", expect.anything());
    });

    it("starts a new search from page 1", async () => {
      const fetchMock = mockSearchableApi();
      const user = userEvent.setup();
      render(<TodosList />);
      await screen.findByRole("table");
      await user.click(screen.getByRole("button", { name: "Next" }));
      await waitFor(() =>
        expect(fetchMock).toHaveBeenLastCalledWith("/api/todos?page=2", expect.anything()),
      );

      await user.type(screen.getByTestId("text-search-input"), "taxes");
      await user.click(screen.getByRole("button", { name: "Search" }));

      await screen.findByRole("cell", { name: "File taxes" });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "/api/todos?page=1&title=taxes",
        expect.anything(),
      );
    });

    it("says when nothing matches", async () => {
      mockSearchableApi();
      const user = userEvent.setup();
      render(<TodosList />);
      await screen.findByRole("table");

      await user.type(screen.getByTestId("text-search-input"), "zebra");
      await user.click(screen.getByRole("button", { name: "Search" }));

      expect(await screen.findByText('No todos match "zebra".')).toBeInTheDocument();
    });

    it("searches again when the same phrase is submitted twice", async () => {
      const fetchMock = mockSearchableApi();
      const user = userEvent.setup();
      render(<TodosList />);
      await screen.findByRole("table");
      await user.type(screen.getByTestId("text-search-input"), "dog");

      await user.click(screen.getByRole("button", { name: "Search" }));
      await screen.findByRole("cell", { name: "Walk the dog" });
      await user.click(screen.getByRole("button", { name: "Search" }));
      await screen.findByRole("cell", { name: "Walk the dog" });

      const searches = fetchMock.mock.calls.filter(([url]) => url.includes("title=dog"));
      expect(searches).toHaveLength(2);
    });

    it("clears the filter with an empty search", async () => {
      const fetchMock = mockSearchableApi();
      const user = userEvent.setup();
      render(<TodosList />);
      await screen.findByRole("table");
      await user.type(screen.getByTestId("text-search-input"), "dog");
      await user.click(screen.getByRole("button", { name: "Search" }));
      await screen.findByRole("cell", { name: "Walk the dog" });

      await user.clear(screen.getByTestId("text-search-input"));
      await user.click(screen.getByRole("button", { name: "Search" }));

      expect(await screen.findByRole("cell", { name: "Buy groceries" })).toBeInTheDocument();
      expect(fetchMock).toHaveBeenLastCalledWith("/api/todos?page=1", expect.anything());
    });
  });

  describe("owner filter", () => {
    function mockSearchableApi() {
      const fetchMock = vi.fn(async (url: string) => {
        const ownerId = new URL(url, "http://localhost").searchParams.get("ownerId");
        const page = Number(new URL(url, "http://localhost").searchParams.get("page"));

        const matches = todos.filter((todo) =>
          todo.owner.id.toLowerCase() === ownerId,
        );
        return Response.json(listBody(matches));
      });
      vi.stubGlobal("fetch", fetchMock);
      return fetchMock;
    }; 

    it("shows the filter above the list", async () => {
      render(<TodosList />);

      const filter = () => within(screen.getByTestId("todo-search-form"));
  
      expect(filter().getByLabelText("Owner")).toBeInTheDocument();
    });
    
    it("filters todos by owner", async() => {
      const user = userEvent.setup();
      const fetchMock = mockFetch(Response.json(listBody(todos)));
      
      render(<TodosList />);
      await screen.findByRole("table");

      const filter = () => within(screen.getByTestId("todo-search-form"));
      await user.selectOptions(filter().getByLabelText("Owner"), "u1");
      await user.click(filter().getByRole("button", { name: "Search" }));

      await waitFor(() =>
        expect(fetchMock).toHaveBeenLastCalledWith("/api/todos?page=1&ownerId=u1", expect.anything())
      )
    });
  })

  it("emits the applied title when searching, and not when paging", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const page = Number(new URL(url, "http://localhost").searchParams.get("page") ?? "1");
      return Response.json(listBody(todos, page, 2));
    });
    vi.stubGlobal("fetch", fetchMock);
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<TodosList onSearch={onSearch} />);
    await screen.findByRole("table");

    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Page 2 of 2");
    expect(onSearch).not.toHaveBeenCalled();

    await user.type(screen.getByTestId("text-search-input"), "  dog  ");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.clear(screen.getByTestId("text-search-input"));
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(onSearch.mock.calls).toEqual([
      ["dog", ""],
      ["", ""],
    ]);
  });
});
