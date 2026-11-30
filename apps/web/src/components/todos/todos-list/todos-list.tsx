import { useEffect, useState } from "react";
import type { TodoDto } from "../todo-dto";

type TodosResponse = {
  todos: TodoDto[];
};

type State =
  | { status: "loading" }
  | { status: "success"; todos: TodoDto[] }
  | { status: "error"; error: string };

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function TodosList() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/todos", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`API responded with ${res.status}`);
        }
        const data: TodosResponse = await res.json();
        setState({ status: "success", todos: data.todos });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setState({
          status: "error",
          error: err instanceof Error ? err.message : "Unknown error",
        });
      });

    return () => controller.abort();
  }, []);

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

  if (state.todos.length === 0) {
    return <p className="text-slate-500 dark:text-slate-400">No todos yet.</p>;
  }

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
            Created
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
        {state.todos.map((todo) => (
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
              <time dateTime={todo.createdAt}>{dateFormat.format(new Date(todo.createdAt))}</time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
