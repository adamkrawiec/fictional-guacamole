import type { RouteObject } from "react-router";
import { RequireSession } from "../../auth/require-session";
import { UserEditPage } from "./UserEditPage";
import { UserProfilePage } from "./UserProfilePage";
import { UsersPage } from "./UsersPage";

export const userRoutes: RouteObject[] = [
  {
    path: "users",
    element: <RequireSession />,
    children: [
      { index: true, element: <UsersPage /> },
      { path: ":id", element: <UserProfilePage /> },
      { path: ":id/edit", element: <UserEditPage /> },
    ],
  },
];
