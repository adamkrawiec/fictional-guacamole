import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../../api/client";
import type { TodoDto, TodoStatusFilter } from "../../../api/todo-dto";
import { listTodos, completeTodo as sendComplete } from "../../../api/todos";
import { ErrorAlert } from "../../alert/error-alert";
import { Pagination } from "../../pagination/pagination";
import { TodoSearchForm } from "../todos-filter/todo-search-form";
import { allTodoFormFields, type TodoFormField, TodosForm } from "../todos-form/todos-form";
import { TodoRow } from "./components/todo-row";

type State =
  | { status: "loading" }
  | { status: "success"; todos: TodoDto[]; pageCount: number }
  | { status: "error"; error: string };

type Props = {
  endpoint?: string;
  canAdd?: boolean;
  formFields?: TodoFormField[];
  onTodosChanged?: () => void;
  onSearch?: (title: string, ownerId: string | null) => void;
  status?: TodoStatusFilter;
  filters?: Array<string>;
};

type Query = { page: number; title: string; status?: TodoStatusFilter; ownerId?: string | null };

const emptyMessage = (title: string, status?: TodoStatusFilter) => {
  const todos = status ? `${status} todos` : "todos";
  if (title) return `No ${todos} match "${title}".`;
  return status ? `No ${todos}.` : "No todos yet.";
};

export function TodosList({
  endpoint = "/api/todos",
  canAdd = true,
  formFields = allTodoFormFields,
  onTodosChanged,
  onSearch,
  status,
  filters = [],
}: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [query, setQuery] = useState<Query>({ page: 1, title: "", status });
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadTodos = useCallback(
    async (queryToLoad: Query, signal?: AbortSignal) => {
      try {
        const data = await listTodos(endpoint, queryToLoad, signal);
        setState({ status: "success", todos: data.todos, pageCount: data.pagination.pageCount });
      } catch (err: unknown) {
        if (signal?.aborted) {
          return;
        }
        setState({
          status: "error",
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }
    },
    [endpoint],
  );

  async function completeTodo(todo: TodoDto) {
    const url = todo.availableActions.completePath;
    if (!url) return;

    setPendingId(todo.id);
    setActionError(null);
    try {
      await sendComplete(url);
      onTodosChanged?.();
      await loadTodos(query);
    } catch (err: unknown) {
      setActionError(
        err instanceof ApiError
          ? `Could not complete "${todo.title}": ${err.serverMessage ?? err.message}`
          : `Could not complete "${todo.title}": the server can't be reached.`,
      );
    } finally {
      setPendingId(null);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadTodos(query, controller.signal);
    return () => controller.abort();
  }, [query, loadTodos]);

  useEffect(() => {
    setQuery((current) => (current.status === status ? current : { ...current, page: 1, status }));
  }, [status]);

  function search(title: string, ownerId: string | null) {
    setState({ status: "loading" });
    setQuery((current) => ({ ...current, page: 1, title, ownerId }));
    onSearch?.(title, ownerId);
  }

  return (
    <>
      <TodoSearchForm searching={state.status === "loading"} onSubmit={search} filters={filters} />
      <TodosResults
        state={state}
        title={query.title}
        statusFilter={query.status}
        actionError={actionError}
        pendingId={pendingId}
        onStatusClick={completeTodo}
      />

      {state.status === "success" && (
        <Pagination
          page={query.page}
          pageCount={state.pageCount}
          onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
        />
      )}

      {canAdd && state.status !== "error" && (
        <section
          data-testid="todos-list-add"
          className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800"
        >
          <h2 className="text-xl font-semibold tracking-tight">Add a todo</h2>
          <div className="mt-4">
            <TodosForm
              visibleFields={formFields}
              onSaved={() => {
                onTodosChanged?.();
                loadTodos(query);
              }}
            />
          </div>
        </section>
      )}
    </>
  );
}

type TodosResultsProps = {
  state: State;
  title: string;
  statusFilter?: TodoStatusFilter;
  actionError: string | null;
  pendingId: number | null;
  onStatusClick: (todo: TodoDto) => void;
};

function TodosResults({
  state,
  title,
  statusFilter,
  actionError,
  pendingId,
  onStatusClick,
}: TodosResultsProps) {
  if (state.status === "loading") {
    return (
      <p
        data-testid="todos-list-loading"
        className="animate-pulse text-slate-500 dark:text-slate-400"
      >
        Loading todos…
      </p>
    );
  }

  if (state.status === "error") {
    return <ErrorAlert>Could not load todos: {state.error}</ErrorAlert>;
  }

  return (
    <>
      {actionError && <ErrorAlert className="mb-4">{actionError}</ErrorAlert>}

      {state.todos.length === 0 ? (
        <p data-testid="todos-list-empty" className="text-slate-500 dark:text-slate-400">
          {emptyMessage(title, statusFilter)}
        </p>
      ) : (
        <TodosTable todos={state.todos} onStatusClick={onStatusClick} pendingId={pendingId} />
      )}
    </>
  );
}

type TodosTableProps = {
  todos: TodoDto[];
  onStatusClick: (todo: TodoDto) => void;
  pendingId: number | null;
};

function TodosTable({ todos, onStatusClick, pendingId }: TodosTableProps) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <tr>
          <th scope="col" className="py-2 pr-4 font-medium">
            Title
          </th>
          <th scope="col" className="py-2 pr-4 font-medium">
            Owner
          </th>
          <th scope="col" className="py-2 pr-4 font-medium">
            Status
          </th>
          <th scope="col" className="py-2 pr-4 font-medium">
            Starts
          </th>
          <th scope="col" className="py-2 font-medium">
            Deadline
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
        {todos.map((todo) => (
          <TodoRow
            key={todo.id}
            todo={todo}
            onStatusClick={onStatusClick}
            pending={pendingId === todo.id}
          />
        ))}
      </tbody>
    </table>
  );
}
