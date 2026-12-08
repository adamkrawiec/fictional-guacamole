import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "./routes";

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  // The home page calls the API; answer it so the test needs no server
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(Response.json({ message: "hello world" }))),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("routes", () => {
  it("renders the home page at /", async () => {
    renderAt("/");

    expect(await screen.findByRole("heading", { name: "Hello world" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(await screen.findByText("API says: hello world")).toBeInTheDocument();
  });

  it("renders the users page at /users", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        const ada = { id: "1", name: "Ada Lovelace", email: "ada@example.com" };
        const body = url === "/api/users/me" ? { session: {}, user: ada } : { users: [] };
        return Promise.resolve(Response.json(body));
      }),
    );

    renderAt("/users");

    expect(await screen.findByRole("heading", { name: "Users" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute("aria-current", "page");
  });

  it("renders the todos page at /todos for an admin, linked from the nav", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        const ada = { id: "1", name: "Ada Lovelace", email: "ada@example.com" };
        const body =
          url === "/api/users/me"
            ? { user: ada, availableActions: { todosIndexPath: "/todos" } }
            : url === "/api/todos/summary"
              ? { summary: { completed: 3, overdue: 1, total: 8, percentage: 37 } }
              : { todos: [], pagination: { page: 1, pageSize: 10, totalCount: 0, pageCount: 0 } };
        return Promise.resolve(Response.json(body));
      }),
    );

    renderAt("/todos");

    expect(await screen.findByRole("heading", { name: "Todos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Todos" })).toHaveAttribute("aria-current", "page");
    expect(await screen.findByText("No todos yet.")).toBeInTheDocument();

    const summary = await screen.findByRole("region", { name: "Todos summary" });
    expect(await within(summary).findByText("37%")).toBeInTheDocument();
    const list = screen.getByRole("form", { name: "Filter todos" });
    expect(summary.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("hides every todo from someone who may not list them, and the nav link too", async () => {
    const fetchMock = vi.fn((url: string) => {
      const ada = { id: "1", name: "Ada Lovelace", email: "ada@example.com" };
      return Promise.resolve(
        Response.json(url === "/api/users/me" ? { user: ada, availableActions: {} } : null),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    renderAt("/todos");

    expect(await screen.findByText(/You don't have access to every todo/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "your todos" })).toHaveAttribute("href", "/my-todos");
    expect(screen.queryByRole("link", { name: "Todos" })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringMatching(/^\/api\/todos/),
      expect.anything(),
    );
  });

  it("renders the signed-in user's todos at /my-todos, linked from the nav", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        const ada = { id: "1", name: "Ada Lovelace", email: "ada@example.com" };
        const body =
          url === "/api/users/me"
            ? { session: {}, user: ada }
            : { todos: [], pagination: { page: 1, pageSize: 10, totalCount: 0, pageCount: 0 } };
        return Promise.resolve(Response.json(body));
      }),
    );

    renderAt("/my-todos");

    expect(await screen.findByRole("heading", { name: "My todos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My todos" })).toHaveAttribute("aria-current", "page");
    expect(await screen.findByText("No todos yet.")).toBeInTheDocument();
  });

  it("asks signed-out visitors to log in at /my-todos, without a nav link", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(null))),
    );

    renderAt("/my-todos");

    expect(await screen.findByRole("heading", { name: "My todos" })).toBeInTheDocument();
    expect(screen.getByText(/to see your todos/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "My todos" })).not.toBeInTheDocument();
  });

  it("renders a user's profile at /users/:id", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        const body =
          url === "/api/users/u1"
            ? { user: { id: "u1", name: "Ada Lovelace", email: "ada@example.com" } }
            : null;
        return Promise.resolve(Response.json(body));
      }),
    );

    renderAt("/users/u1");

    expect(await screen.findByRole("heading", { name: "Profile" })).toBeInTheDocument();
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
  });

  it("renders the not-found page for unknown paths under /users", async () => {
    renderAt("/users/u1/edit/nope");

    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });

  it("renders the not-found page for unknown paths", async () => {
    renderAt("/does-not-exist");

    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");
  });
});
