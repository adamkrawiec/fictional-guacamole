import { useCallback, useEffect, useState } from "react";
import { Pagination } from "../../pagination/pagination";
import type { TodoDto } from "../todo-dto";
import { TodosForm } from "../todos-form/todos-form";
import { TodoRow } from "./components/todo-row";

type TodosResponse = {
  todos: TodoDto[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    pageCount: number;
  };
};

type State =
  | { status: "loading" }
  | { status: "success"; todos: TodoDto[]; pageCount: number }
  | { status: "error"; error: string };

type Props = {
  endpoint?: string;
  canAdd?: boolean;
};

export function TodosList({ endpoint = "/api/todos", canAdd = true }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadTodos = useCallback(
    async (pageToLoad: number, signal?: AbortSignal) => {
      try {
        const res = await fetch(`${endpoint}?page=${pageToLoad}`, { signal });
        if (!res.ok) {
          throw new Error(`API responded with ${res.status}`);
        }
        const data: TodosResponse = await res.json();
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
      const res = await fetch(url, { method: "PUT" });
      if (!res.ok) {
        const body: { error?: string } = await res.json().catch(() => ({}));
        setActionError(
          `Could not complete "${todo.title}": ${body.error ?? `API responded with ${res.status}`}`,
        );
        return;
      }
      await loadTodos(page);
    } catch {
      setActionError(`Could not complete "${todo.title}": the server can't be reached.`);
    } finally {
      setPendingId(null);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadTodos(page, controller.signal);
    return () => controller.abort();
  }, [page, loadTodos]);

  if (state.status === "loading") {
    return <p className="animate-pulse text-slate-500 dark:text-slate-400">Loading todos…</p>;
  }

  if (state.status === "error") {
    return (
      <p
        role="alert"
        className="rounded-lg bg-red-50 px-4 py-3 text-red-700 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-200 dark:ring-red-900"
      >
        Could not load todos: {state.error}
      </p>
    );
  }

  return (
    <>
      {actionError && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-red-700 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-200 dark:ring-red-900"
        >
          {actionError}
        </p>
      )}

      {state.todos.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">No todos yet.</p>
      ) : (
        <TodosTable todos={state.todos} onStatusClick={completeTodo} pendingId={pendingId} />
      )}

      <Pagination page={page} pageCount={state.pageCount} onPageChange={setPage} />

      {canAdd && (
        <section className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="text-xl font-semibold tracking-tight">Add a todo</h2>
          <div className="mt-4">
            <TodosForm onSaved={() => loadTodos(page)} />
          </div>
        </section>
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
