import type { RouteObject } from "react-router";
import { UserEditPage } from "./UserEditPage";
import { UserProfilePage } from "./UserProfilePage";
import { UsersPage } from "./UsersPage";

export const userRoutes: RouteObject[] = [
  {
    path: "users",
    children: [
      { index: true, element: <UsersPage /> },
      { path: ":id", element: <UserProfilePage /> },
      { path: ":id/edit", element: <UserEditPage /> },
    ],
  },
];
