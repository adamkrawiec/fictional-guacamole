import { useState } from "react";
import { TodosList } from "../todos-list/todos-list";
import { TodosSummary } from "../todos-summary/todos-summary";
import { useTodosSummary } from "../todos-summary/use-todos-summary";

export function TodosOverview() {
  const [title, setTitle] = useState("");
  const { state, reload } = useTodosSummary({ title });

  return (
    <>
      <TodosSummary state={state} />
      <TodosList canAdd onTodosChanged={reload} onSearch={setTitle} />
    </>
  );
}
