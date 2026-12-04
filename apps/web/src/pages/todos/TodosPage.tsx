import { useSession } from "../../auth/session";
import { TodosList } from "../../components/todos/todos-list/todos-list";

export function TodosPage() {
  const session = useSession();

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Todos</h1>
      <div className="mt-6">
        <TodosList canAdd={Boolean(session)} />
      </div>
    </>
  );
}
