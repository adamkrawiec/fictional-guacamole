import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SessionData } from "./auth/session";
import { routes } from "./routes";

vi.mock("./Hello", () => ({ Hello: () => <div data-testid="hello" /> }));
vi.mock("./components/todos/todos-overview/todos-overview", () => ({
  TodosOverview: () => <div data-testid="todos-overview" />,
}));
vi.mock("./components/todos/my-todos/my-todos", () => ({
  MyTodos: () => <div data-testid="my-todos" />,
}));
vi.mock("./components/teams/teams-list", () => ({
  TeamsList: () => <div data-testid="teams-list" />,
}));
vi.mock("./components/teams/new-team", () => ({
  NewTeam: () => <div data-testid="new-team" />,
}));
vi.mock("./components/teams/edit-team", () => ({
  EditTeam: () => <div data-testid="edit-team" />,
}));
vi.mock("./components/teams/team-show/team-show", () => ({
  TeamShow: () => <div data-testid="team-show" />,
}));
vi.mock("./components/users/users-list", () => ({
  UsersList: () => <div data-testid="users-list" />,
}));
vi.mock("./components/users/user-form", () => ({
  UserForm: () => <div data-testid="user-form" />,
}));
vi.mock("./components/users/user-profile", () => ({
  UserProfile: () => <div data-testid="user-profile" />,
}));

const ada = { id: "1", name: "Ada Lovelace", email: "ada@example.com" };
const signedIn = { user: ada, availableActions: {} } as unknown as SessionData;
const admin = {
  user: ada,
  availableActions: { todosIndexPath: "/todos", usersIndexPath: "/users" },
} as unknown as SessionData;

function withSession(session: SessionData) {
  const fetchMock = vi.fn(async (url: string) =>
    url === "/api/users/me" ? Response.json(session) : new Response(null, { status: 404 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("routes", () => {
  it("renders the home page at / for signed-out visitors, without a Home nav link", async () => {
    withSession(null);

    renderAt("/");

    expect(await screen.findByTestId("hello")).toBeInTheDocument();
    expect(screen.queryByTestId("nav-home")).not.toBeInTheDocument();
  });

  it.each([
    ["a regular user", signedIn],
    ["an admin", admin],
  ])("sends %s from / to their todos", async (_who, session) => {
    withSession(session);

    const router = renderAt("/");

    expect(await screen.findByTestId("my-todos")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/my-todos");
    expect(screen.queryByTestId("nav-home")).not.toBeInTheDocument();
  });

  it("renders the users page at /users for an admin, linked from the nav", async () => {
    withSession(admin);

    renderAt("/users");

    expect(await screen.findByTestId("users-list")).toBeInTheDocument();
    expect(screen.getByTestId("nav-users")).toHaveAttribute("aria-current", "page");
  });

  it("hides the Users nav link from someone who may not list users", async () => {
    withSession(signedIn);

    renderAt("/");

    expect(await screen.findByTestId("nav-my-todos")).toBeInTheDocument();
    expect(screen.queryByTestId("nav-users")).not.toBeInTheDocument();
  });

  it("renders the todos overview at /todos for an admin, linked from the nav", async () => {
    withSession(admin);

    renderAt("/todos");

    expect(await screen.findByTestId("todos-overview")).toBeInTheDocument();
    expect(screen.getByTestId("nav-todos")).toHaveAttribute("aria-current", "page");
  });

  it("points someone who may not list every todo to their own, without a Todos nav link", async () => {
    withSession(signedIn);

    renderAt("/todos");

    expect(await screen.findByTestId("todos-no-access")).toBeInTheDocument();
    expect(screen.getByTestId("todos-my-todos-link")).toHaveAttribute("href", "/my-todos");
    expect(screen.queryByTestId("todos-overview")).not.toBeInTheDocument();
    expect(screen.queryByTestId("nav-todos")).not.toBeInTheDocument();
  });

  it("renders the signed-in user's todos at /my-todos, linked from the nav", async () => {
    withSession(signedIn);

    renderAt("/my-todos");

    expect(await screen.findByTestId("my-todos")).toBeInTheDocument();
    expect(screen.getByTestId("nav-my-todos")).toHaveAttribute("aria-current", "page");
  });

  it("asks signed-out visitors to log in at /my-todos, without a nav link", async () => {
    withSession(null);

    renderAt("/my-todos");

    expect(await screen.findByTestId("my-todos-log-in")).toBeInTheDocument();
    expect(screen.queryByTestId("my-todos")).not.toBeInTheDocument();
    expect(screen.queryByTestId("nav-my-todos")).not.toBeInTheDocument();
  });

  it("renders a user's profile at /users/:id", async () => {
    withSession(signedIn);

    renderAt("/users/u1");

    expect(await screen.findByTestId("user-profile")).toBeInTheDocument();
  });

  it("renders the teams page at /teams", async () => {
    withSession(admin);

    renderAt("/teams");

    expect(await screen.findByTestId("teams-list")).toBeInTheDocument();
  });

  it("renders the new team page at /teams/new", async () => {
    withSession(admin);

    renderAt("/teams/new");

    expect(await screen.findByTestId("new-team")).toBeInTheDocument();
    expect(screen.queryByTestId("teams-list")).not.toBeInTheDocument();
    expect(screen.queryByTestId("team-show")).not.toBeInTheDocument();
  });

  it("renders the team page at /teams/:id", async () => {
    withSession(admin);

    renderAt("/teams/7");

    expect(await screen.findByTestId("team-show")).toBeInTheDocument();
    expect(screen.queryByTestId("teams-list")).not.toBeInTheDocument();
  });

  it("renders the edit team page at /teams/:id/edit", async () => {
    withSession(admin);

    renderAt("/teams/7/edit");

    expect(await screen.findByTestId("edit-team")).toBeInTheDocument();
    expect(screen.queryByTestId("teams-list")).not.toBeInTheDocument();
  });

  it.each([
    ["/teams", "teams-list"],
    ["/teams/new", "new-team"],
    ["/teams/7", "team-show"],
    ["/teams/7/edit", "edit-team"],
    ["/users", "users-list"],
    ["/users/u1", "user-profile"],
    ["/users/u1/edit", "user-form"],
  ])("sends signed-out visitors from %s to the login page", async (path, contentTestId) => {
    withSession(null);

    const router = renderAt(path);

    expect(await screen.findByTestId("login-submit")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(screen.queryByTestId(contentTestId)).not.toBeInTheDocument();
  });

  it("only asks the API for the session", async () => {
    const fetchMock = withSession(admin);

    renderAt("/todos");

    await screen.findByTestId("todos-overview");
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["/api/users/me"]);
  });

  it.each(["/users/u1/edit/nope", "/does-not-exist"])(
    "renders the not-found page for %s, linking home",
    async (path) => {
      withSession(null);

      renderAt(path);

      expect(await screen.findByTestId("not-found-page")).toBeInTheDocument();
      expect(screen.getByTestId("not-found-home-link")).toHaveAttribute("href", "/");
    },
  );
});
