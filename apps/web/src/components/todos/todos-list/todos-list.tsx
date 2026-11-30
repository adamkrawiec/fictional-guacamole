import { useCallback, useEffect, useState } from "react";
import type { TodoDto } from "../todo-dto";
import { TodosForm } from "../todos-form/todos-form";

type TodosResponse = {
  todos: TodoDto[];
};

type State =
  | { status: "loading" }
  | { status: "success"; todos: TodoDto[] }
  | { status: "error"; error: string };

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });

type Props = {
  canAdd?: boolean;
};

export function TodosList({ canAdd = true }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });

  const loadTodos = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/todos", { signal });
      if (!res.ok) {
        throw new Error(`API responded with ${res.status}`);
      }
      const data: TodosResponse = await res.json();
      setState({ status: "success", todos: data.todos });
    } catch (err: unknown) {
      if (signal?.aborted) {
        return;
      }
      setState({
        status: "error",
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadTodos(controller.signal);
    return () => controller.abort();
  }, [loadTodos]);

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
      {state.todos.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">No todos yet.</p>
      ) : (
        <TodosTable todos={state.todos} />
      )}

      {canAdd && (
        <section className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="text-xl font-semibold tracking-tight">Add a todo</h2>
          <div className="mt-4">
            <TodosForm onSaved={() => loadTodos()} />
          </div>
        </section>
      )}
    </>
  );
}

function TodosTable({ todos }: { todos: TodoDto[] }) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <tr>
          <th scope="col" className="py-2 pr-4 font-medium">
            Title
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
          <tr key={todo.id}>
            <td
              className={
                todo.done
                  ? "py-2 pr-4 text-slate-400 line-through dark:text-slate-500"
                  : "py-2 pr-4 font-medium"
              }
            >
              {todo.title}
            </td>
            <td className="py-2 pr-4">
              {todo.done ? (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-900">
                  Done
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                  To do
                </span>
              )}
            </td>
            <td className="py-2 whitespace-nowrap text-slate-500 dark:text-slate-400">
              <time dateTime={todo.deadline.slice(0, 10)}>
                {dateFormat.format(new Date(todo.deadline))}
              </time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
