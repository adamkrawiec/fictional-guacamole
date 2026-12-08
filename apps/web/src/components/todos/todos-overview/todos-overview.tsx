import { useState } from "react";
import type { TodoStatusFilter } from "../todo-dto";
import { TodosList } from "../todos-list/todos-list";
import { TodosSummary } from "../todos-summary/todos-summary";
import { useTodosSummary } from "../todos-summary/use-todos-summary";

export function TodosOverview() {
  const [title, setTitle] = useState("");
  const [ownerId, setOwner] = useState<string | null>(null);
  const [status, setStatus] = useState<TodoStatusFilter | undefined>();
  const { state, reload } = useTodosSummary({ title, ownerId });

  function onSearch(title: string, ownerId: null | string) {
    setTitle(title);
    setOwner(ownerId);
  }
  return (
    <>
      <TodosSummary state={state} selectedStatus={status} onSelect={setStatus} />
      <TodosList canAdd status={status} onTodosChanged={reload} onSearch={onSearch} />
    </>
  );
}
