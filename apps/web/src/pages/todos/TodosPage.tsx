import { Link } from "react-router";
import { useSession } from "../../auth/session";
import { TodosOverview } from "../../components/todos/todos-overview/todos-overview";

export function TodosPage() {
  const session = useSession();

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Todos</h1>
      <div className="mt-6">
        {session?.availableActions.todosIndexPath ? (
          <TodosOverview />
        ) : (
          <p className="text-slate-500 dark:text-slate-400" data-testid="todos-no-access">
            You don't have access to every todo. See{" "}
            <Link
              to="/my-todos"
              className="font-medium underline"
              data-testid="todos-my-todos-link"
            >
              your todos
            </Link>{" "}
            instead.
          </p>
        )}
      </div>
    </>
  );
}
