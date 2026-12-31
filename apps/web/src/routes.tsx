import type { RouteObject } from "react-router";
import { App } from "./App";
import { sessionLoader } from "./auth/session";
import { authRoutes } from "./pages/auth/routes";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { teamRoutes } from "./pages/teams/routes";
import { todoRoutes } from "./pages/todos/routes";
import { userRoutes } from "./pages/users/routes";

// The root route. main.tsx wraps it in a browser router; tests use a memory router.
// Each feature folder in src/pages/ owns its routes in a routes.tsx (authRoutes, todoRoutes,
// userRoutes): add a page there. A new feature gets its own routes.tsx, spread into children below.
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
      ...authRoutes,
      ...teamRoutes,
      ...todoRoutes,
      ...userRoutes,
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
