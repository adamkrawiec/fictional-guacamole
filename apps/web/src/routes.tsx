import type { RouteObject } from "react-router";
import { App } from "./App";
import { logoutAction, sessionLoader } from "./auth/session";
import { LoginPage, loginAction } from "./pages/auth/LoginPage";
import { RegisterPage, registerAction } from "./pages/auth/RegisterPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { MyTodosPage } from "./pages/todos/MyTodosPage";
import { TodosPage } from "./pages/todos/TodosPage";
import { UserEditPage } from "./pages/users/UserEditPage";
import { UserProfilePage } from "./pages/users/UserProfilePage";
import { UsersPage } from "./pages/users/UsersPage";

// All app routes in one place. main.tsx wraps them in a browser router; tests use a memory router.
// Add a page: create it in src/pages/ (in a feature folder such as auth/, todos/ or users/) and add a child here, e.g. { path: "login", element: <LoginPage /> }.
export const routes: RouteObject[] = [
  {
    id: "root", // lets pages read the session: useSession() in auth/session.ts
    path: "/",
    element: <App />,
    loader: sessionLoader, // the current user, for the nav
    // Shown for the moment before the first session check answers
    hydrateFallbackElement: <main className="min-h-screen bg-slate-50 dark:bg-slate-950" />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "login", element: <LoginPage />, action: loginAction },
      { path: "register", element: <RegisterPage />, action: registerAction },
      { path: "todos", element: <TodosPage /> },
      { path: "my-todos", element: <MyTodosPage /> },
      { path: "users", element: <UsersPage /> },
      { path: "users/:id", element: <UserProfilePage /> },
      { path: "users/:id/edit", element: <UserEditPage /> },
      { path: "logout", action: logoutAction },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
