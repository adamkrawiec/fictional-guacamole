import { useState } from "react";
import type { TodoStatusFilter } from "../todo-dto";
import { TodosList } from "../todos-list/todos-list";
import { TodosSummary } from "../todos-summary/todos-summary";
import { useTodosSummary } from "../todos-summary/use-todos-summary";

export function TodosOverview() {
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<TodoStatusFilter | undefined>();
  const { state, reload } = useTodosSummary({ title });

  return (
    <>
      <TodosSummary state={state} selectedStatus={status} onSelect={setStatus} />
      <TodosList canAdd status={status} onTodosChanged={reload} onSearch={setTitle} />
    </>
  );
}
