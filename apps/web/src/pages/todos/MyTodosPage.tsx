import { Link } from "react-router";
import { useSession } from "../../auth/session";
import { MyTodos } from "../../components/todos/my-todos/my-todos";

export function MyTodosPage() {
  const session = useSession();

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">My todos</h1>
      <div className="mt-6">
        {session ? (
          <MyTodos />
        ) : (
          <p className="text-slate-500 dark:text-slate-400" data-testid="my-todos-log-in">
            <Link to="/login" className="font-medium underline">
              Log in
            </Link>{" "}
            to see your todos.
          </p>
        )}
      </div>
    </>
  );
}
