import type { RouteObject } from "react-router";
import { TeamNewPage } from "./TeamNewPage";
import { TeamsPage } from "./TeamsPage";

export const teamRoutes: RouteObject[] = [
  {
    path: "teams",
    children: [
      { index: true, element: <TeamsPage /> },
      { path: "new", element: <TeamNewPage /> },
    ],
  },
];
