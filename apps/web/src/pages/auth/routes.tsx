import type { RouteObject } from "react-router";
import { logoutAction } from "../../auth/session";
import { LoginPage, loginAction } from "./LoginPage";
import { RegisterPage, registerAction } from "./RegisterPage";

export const authRoutes: RouteObject[] = [
  { path: "login", element: <LoginPage />, action: loginAction },
  { path: "register", element: <RegisterPage />, action: registerAction },
  { path: "logout", action: logoutAction },
];
