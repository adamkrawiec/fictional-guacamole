import { useState } from "react";
import type { TodoStatusFilter } from "../../../api/todo-dto";
import { TodosList } from "../todos-list/todos-list";
import { TodosSummary } from "../todos-summary/todos-summary";
import { useTodosSummary } from "../todos-summary/use-todos-summary";

export function TodosOverview() {
  const [title, setTitle] = useState("");
  const [ownerId, setOnwerId] = useState<string | null>("");
  const [status, setStatus] = useState<TodoStatusFilter | undefined>();
  const { state, reload } = useTodosSummary({ title, ownerId });

  function onSearch(newTitle: string, newOwnerId: string | null) {
    setTitle(newTitle);
    setOnwerId(newOwnerId);
  }
  return (
    <>
      <TodosSummary state={state} selectedStatus={status} onSelect={setStatus} />
      <TodosList
        canAdd
        status={status}
        filters={["title", "owner"]}
        onTodosChanged={reload}
        onSearch={onSearch}
      />
    </>
  );
}
