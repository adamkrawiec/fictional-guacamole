import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../routes";

// A small fake API: the signed-in user, the users list, and POST /api/users
function mockApi({ signedIn = true } = {}) {
  const users = [
    { id: "u1", name: "Ada", email: "ada@example.com" },
    { id: "u2", name: "Alan", email: "alan@example.com" },
  ];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/users/me") {
      return Response.json(signedIn ? { session: {}, user: users[0] } : null);
    }
    if (url === "/api/users" && init?.method === "POST") {
      const created = { id: `u${users.length + 1}`, ...JSON.parse(String(init.body)) };
      users.push(created);
      return Response.json({ user: created }, { status: 201 });
    }
    if (url === "/api/users") {
      return Response.json({ users });
    }
    if (url.startsWith("/api/users?name=")) {
      const name = new URL(url, "http://localhost").searchParams.get("name") ?? "";
      return Response.json({
        users: users.filter((user) => user.name.toLowerCase().includes(name.toLowerCase())),
      });
    }
    return Response.json({ message: "hello world" });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderUsersPage() {
  const router = createMemoryRouter(routes, { initialEntries: ["/users"] });
  render(<RouterProvider router={router} />);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("UsersPage", () => {
  it("shows a blank form under the list", async () => {
    mockApi();
    renderUsersPage();

    const table = await screen.findByRole("table");
    const form = screen.getByRole("heading", { name: "Add a user" }).closest("section");
    if (!form) throw new Error("expected the form section");

    expect(within(table).getByRole("cell", { name: "Alan" })).toBeInTheDocument();
    expect(table.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(form).getByLabelText("Name")).toHaveValue("");
    expect(within(form).getByLabelText("Email")).toHaveValue("");
  });

  it("POSTs to /api/users and reloads the list after saving", async () => {
    const fetchMock = mockApi();
    const user = userEvent.setup();
    renderUsersPage();

    await user.type(await screen.getByTestId("user-form-name-input"), "Grace");
    await user.type(screen.getByLabelText("Email"), "grace@example.com");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Saved.");
    expect(await screen.findByRole("cell", { name: "Grace" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("doesn't show the form when signed out", async () => {
    mockApi({ signedIn: false });
    renderUsersPage();

    expect(await screen.findByRole("heading", { name: "Users" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Add a user" })).not.toBeInTheDocument();
  });

  it("has a name filter that shows only users with a matching name", async () => {
    mockApi();
    const user = userEvent.setup();
    renderUsersPage();
    await screen.findByText("Alan");

    await user.type(screen.getByTestId("user-form-name-input"), "ala");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("Alan")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Ada")).not.toBeInTheDocument());
  });
});
