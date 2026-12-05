import type { RouteObject } from "react-router";
import { MyTodosPage } from "./MyTodosPage";
import { TodosPage } from "./TodosPage";

export const todoRoutes: RouteObject[] = [
  { path: "todos", element: <TodosPage /> },
  { path: "my-todos", element: <MyTodosPage /> },
];
