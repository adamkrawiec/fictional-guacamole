import type { RouteObject } from "react-router";
import { TeamsPage } from "./TeamsPage";

export const teamRoutes: RouteObject[] = [{ path: "teams", element: <TeamsPage /> }];
