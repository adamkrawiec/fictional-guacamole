import { act, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../api/client";
import type { TodoDto } from "../../../api/todo-dto";
import { completeTodo, listTodos, type TodosPage } from "../../../api/todos";
import { lastProps } from "../../../test/props";
import { Pagination } from "../../pagination/pagination";
import { TodoSearchForm } from "../todos-filter/todo-search-form";
import { allTodoFormFields, TodosForm } from "../todos-form/todos-form";
import { TodoRow } from "./components/todo-row";
import { TodosList } from "./todos-list";

vi.mock("../../../api/todos", () => ({ listTodos: vi.fn(), completeTodo: vi.fn() }));
vi.mock("../todos-filter/todo-search-form", () => ({ TodoSearchForm: vi.fn(() => null) }));
vi.mock("../todos-form/todos-form", () => ({
  TodosForm: vi.fn(() => null),
  allTodoFormFields: ["title", "owner", "startsAt", "deadline"],
}));
vi.mock("../../pagination/pagination", () => ({ Pagination: vi.fn(() => null) }));
vi.mock("./components/todo-row", () => ({
  TodoRow: vi.fn(({ todo }: { todo: TodoDto }) => (
    <tr data-testid="todo-row">
      <td>{todo.title}</td>
    </tr>
  )),
}));
vi.mock("../../alert/error-alert", () => ({
  ErrorAlert: vi.fn(({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  )),
}));

const groceries: TodoDto = {
  id: 1,
  title: "Buy groceries",
  status: "todo",
  availableActions: { completePath: "/api/todos/1/complete" },
  startsAt: null,
  deadline: "2099-12-01T00:00:00.000Z",
  completedAt: null,
  createdAt: "2026-11-01T10:00:00.000Z",
  owner: { id: "u1", name: "Ada" },
  assigner: null,
};
const dog: TodoDto = { ...groceries, id: 2, title: "Walk the dog" };

const page = (todos: TodoDto[], pageCount = 1): TodosPage => ({
  todos,
  pagination: { page: 1, pageSize: 10, totalCount: todos.length, pageCount },
});

const lastQuery = () => vi.mocked(listTodos).mock.lastCall?.[1];
const rowFor = (todo: TodoDto) =>
  [...vi.mocked(TodoRow).mock.calls].reverse().find(([props]) => props.todo.id === todo.id)?.[0];

async function renderLoaded(props: Partial<Parameters<typeof TodosList>[0]> = {}) {
  render(<TodosList {...props} />);
  await waitFor(() => expect(screen.queryByTestId("todos-list-loading")).not.toBeInTheDocument());
}

describe("TodosList", () => {
  describe("loading", () => {
    it("shows the loading state, then a row per todo", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries, dog]));

      render(<TodosList />);

      expect(screen.getByTestId("todos-list-loading")).toBeInTheDocument();
      expect(await screen.findAllByTestId("todo-row")).toHaveLength(2);
      expect(rowFor(groceries)).toMatchObject({ todo: groceries, pending: false });
    });

    it("requests the first page of /api/todos without filters", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([]));

      await renderLoaded();

      expect(listTodos).toHaveBeenCalledWith(
        "/api/todos",
        { page: 1, title: "", status: undefined },
        expect.any(AbortSignal),
      );
    });

    it("uses the endpoint it is given", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([]));

      await renderLoaded({ endpoint: "/api/todos/my" });

      expect(vi.mocked(listTodos).mock.calls[0][0]).toBe("/api/todos/my");
    });

    it.each([
      [new ApiError(500), "Could not load todos: API responded with 500"],
      [new TypeError("Failed to fetch"), "Could not load todos: Failed to fetch"],
    ])("shows an error when loading fails (%s)", async (error, message) => {
      vi.mocked(listTodos).mockRejectedValue(error);

      await renderLoaded();

      expect(screen.getByTestId("error-alert")).toHaveTextContent(message);
      expect(screen.queryByTestId("todos-list-add")).not.toBeInTheDocument();
      expect(Pagination).not.toHaveBeenCalled();
    });
  });

  describe("empty list", () => {
    it("says there are no todos yet", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([]));

      await renderLoaded();

      expect(screen.getByTestId("todos-list-empty")).toHaveTextContent("No todos yet.");
    });

    it("says nothing matches the searched title", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([]));
      await renderLoaded();

      act(() => lastProps(TodoSearchForm).onSubmit("zebra", null));

      await waitFor(() =>
        expect(screen.getByTestId("todos-list-empty")).toHaveTextContent('No todos match "zebra".'),
      );
    });

    it("names the picked state", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([]));
      await renderLoaded({ status: "overdue" });

      expect(screen.getByTestId("todos-list-empty")).toHaveTextContent("No overdue todos.");

      act(() => lastProps(TodoSearchForm).onSubmit("dog", null));

      await waitFor(() =>
        expect(screen.getByTestId("todos-list-empty")).toHaveTextContent(
          'No overdue todos match "dog".',
        ),
      );
    });
  });

  describe("add form", () => {
    it("is shown, also when there are no todos yet", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([]));

      await renderLoaded();

      expect(screen.getByTestId("todos-list-add")).toBeInTheDocument();
      expect(lastProps(TodosForm)).toMatchObject({ visibleFields: allTodoFormFields });
    });

    it("passes the form fields on to the add form", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries]));

      await renderLoaded({ formFields: ["title", "deadline"] });

      expect(lastProps(TodosForm)).toMatchObject({ visibleFields: ["title", "deadline"] });
    });

    it("is hidden when canAdd is false", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries]));

      await renderLoaded({ canAdd: false });

      expect(screen.queryByTestId("todos-list-add")).not.toBeInTheDocument();
    });

    it("reloads the current page and tells the parent after a todo is added", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries], 2));
      const onTodosChanged = vi.fn();
      await renderLoaded({ onTodosChanged });
      act(() => lastProps(Pagination).onPageChange(2));
      await waitFor(() => expect(lastQuery()).toMatchObject({ page: 2 }));
      const calls = vi.mocked(listTodos).mock.calls.length;

      act(() => lastProps(TodosForm).onSaved?.(dog));

      expect(onTodosChanged).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(listTodos).toHaveBeenCalledTimes(calls + 1));
      expect(lastQuery()).toMatchObject({ page: 2 });
    });
  });

  describe("paging", () => {
    it("passes the page and the page count to the pagination", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries], 3));

      await renderLoaded();

      expect(lastProps(Pagination)).toMatchObject({ page: 1, pageCount: 3 });
    });

    it("loads the page the pagination asks for, without emitting a search", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries], 3));
      const onSearch = vi.fn();
      await renderLoaded({ onSearch });

      act(() => lastProps(Pagination).onPageChange(2));

      await waitFor(() => expect(lastQuery()).toMatchObject({ page: 2 }));
      expect(onSearch).not.toHaveBeenCalled();
    });
  });

  describe("search", () => {
    it("passes the filters to the search form, which shows when the list is loading", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries]));
      render(<TodosList filters={["title", "owner"]} />);

      expect(lastProps(TodoSearchForm)).toMatchObject({
        filters: ["title", "owner"],
        searching: true,
      });
      await waitFor(() => expect(lastProps(TodoSearchForm).searching).toBe(false));
    });

    it("loads page 1 with the submitted title and owner, and emits them", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries], 3));
      const onSearch = vi.fn();
      await renderLoaded({ onSearch });
      act(() => lastProps(Pagination).onPageChange(2));

      act(() => lastProps(TodoSearchForm).onSubmit("dog", "u1"));

      expect(screen.getByTestId("todos-list-loading")).toBeInTheDocument();
      await waitFor(() =>
        expect(lastQuery()).toEqual({ page: 1, title: "dog", ownerId: "u1", status: undefined }),
      );
      expect(onSearch).toHaveBeenCalledWith("dog", "u1");
    });

    it("searches again when the same search is submitted twice", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([dog]));
      await renderLoaded();

      act(() => lastProps(TodoSearchForm).onSubmit("dog", null));
      await waitFor(() => expect(listTodos).toHaveBeenCalledTimes(2));
      act(() => lastProps(TodoSearchForm).onSubmit("dog", null));

      await waitFor(() => expect(listTodos).toHaveBeenCalledTimes(3));
    });

    it("loads page 1 with the new state when the status prop changes, keeping the title", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries], 3));
      const { rerender } = render(<TodosList />);
      await waitFor(() => expect(listTodos).toHaveBeenCalled());
      act(() => lastProps(TodoSearchForm).onSubmit("dog", null));
      act(() => lastProps(Pagination).onPageChange?.(2));

      rerender(<TodosList status="completed" />);

      await waitFor(() =>
        expect(lastQuery()).toMatchObject({ page: 1, title: "dog", status: "completed" }),
      );
    });
  });

  describe("completing a todo", () => {
    it("completes through the todo's completePath, then reloads and tells the parent", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries]));
      let finish = () => {};
      vi.mocked(completeTodo).mockImplementation(
        () => new Promise<void>((resolve) => (finish = resolve)),
      );
      const onTodosChanged = vi.fn();
      await renderLoaded({ onTodosChanged });

      act(() => {
        void rowFor(groceries)?.onStatusClick?.(groceries);
      });

      expect(completeTodo).toHaveBeenCalledWith("/api/todos/1/complete");
      expect(rowFor(groceries)?.pending).toBe(true);
      await act(async () => finish());
      expect(onTodosChanged).toHaveBeenCalledTimes(1);
      expect(listTodos).toHaveBeenCalledTimes(2);
      expect(rowFor(groceries)?.pending).toBe(false);
    });

    it("does nothing for a todo without completePath", async () => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries]));
      await renderLoaded();

      await act(async () => {
        await rowFor(groceries)?.onStatusClick?.({ ...groceries, availableActions: {} });
      });

      expect(completeTodo).not.toHaveBeenCalled();
    });

    it.each([
      [
        new ApiError(409, "Already completed"),
        'Could not complete "Buy groceries": Already completed',
      ],
      [new ApiError(500), 'Could not complete "Buy groceries": API responded with 500'],
      [
        new TypeError("Failed to fetch"),
        `Could not complete "Buy groceries": the server can't be reached.`,
      ],
    ])("shows an error and keeps the list when completing fails (%s)", async (error, message) => {
      vi.mocked(listTodos).mockResolvedValue(page([groceries]));
      vi.mocked(completeTodo).mockRejectedValue(error);
      const onTodosChanged = vi.fn();
      await renderLoaded({ onTodosChanged });
      await act(async () => {
        await rowFor(groceries)?.onStatusClick?.(groceries);
      });

      expect(screen.getByTestId("error-alert")).toHaveTextContent(message);
      expect(screen.getAllByTestId("todo-row")).toHaveLength(1);
      expect(onTodosChanged).not.toHaveBeenCalled();
    });
  });
});
