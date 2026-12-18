import { TodosList } from "../todos-list/todos-list";

export function MyTodos() {
  return (
    <TodosList
      endpoint="/api/todos/my"
      canAdd={true}
      formFields={["title", "startsAt", "deadline"]}
      filters={["title"]}
    />
  );
}
