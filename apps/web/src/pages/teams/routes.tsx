import type { RouteObject } from "react-router";
import { RequireSession } from "../../auth/require-session";
import { TeamEditPage } from "./TeamEditPage";
import { TeamNewPage } from "./TeamNewPage";
import { TeamShowPage } from "./TeamShowPage";
import { TeamsPage } from "./TeamsPage";

export const teamRoutes: RouteObject[] = [
  {
    path: "teams",
    children: [
      { index: true, element: <TeamsPage /> },
      {
        element: <RequireSession />,
        children: [{ path: "new", element: <TeamNewPage /> }],
      },
      { path: ":id", element: <TeamShowPage /> },
      { path: ":id/edit", element: <TeamEditPage /> },
    ],
  },
];
