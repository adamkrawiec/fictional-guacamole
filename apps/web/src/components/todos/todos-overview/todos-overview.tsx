import { TodosList } from "../todos-list/todos-list";
import { TodosSummary } from "../todos-summary/todos-summary";
import { useTodosSummary } from "../todos-summary/use-todos-summary";

export function TodosOverview() {
  const { state, reload } = useTodosSummary();

  return (
    <>
      <TodosSummary state={state} />
      <TodosList canAdd onTodosChanged={reload} />
    </>
  );
}
