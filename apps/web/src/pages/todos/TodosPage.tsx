import { Link } from "react-router";
import { useSession } from "../../auth/session";
import { TodosList } from "../../components/todos/todos-list/todos-list";
import { TodosSummary } from "../../components/todos/todos-summary/todos-summary";

export function TodosPage() {
  const session = useSession();

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Todos</h1>
      <div className="mt-6">
        {session?.availableActions.todosIndexPath ? (
          <>
            <TodosSummary />
            <TodosList canAdd />
          </>
        ) : (
          <p className="text-slate-500 dark:text-slate-400">
            You don't have access to every todo. See{" "}
            <Link to="/my-todos" className="font-medium underline">
              your todos
            </Link>{" "}
            instead.
          </p>
        )}
      </div>
    </>
  );
}
