import type { RouteObject } from "react-router";
import { TeamEditPage } from "./TeamEditPage";
import { TeamNewPage } from "./TeamNewPage";
import { TeamShowPage } from "./TeamShowPage";
import { TeamsPage } from "./TeamsPage";

export const teamRoutes: RouteObject[] = [
  {
    path: "teams",
    children: [
      { index: true, element: <TeamsPage /> },
      { path: "new", element: <TeamNewPage /> },
      { path: ":id", element: <TeamShowPage /> },
      { path: ":id/edit", element: <TeamEditPage /> },
    ],
  },
];
