// A todo as the API returns it (apps/api/src/todos/todo.dto.ts)
export type TodoStatus = "todo" | "overdue" | "completed";

export type TodoPersonDto = {
  id: string;
  name: string;
};

export type TodoRefs = {
  markAsCompleted?: string;
};

export type TodoDto = {
  id: number;
  title: string;
  status: TodoStatus;
  deadline: string;
  completedAt: string | null;
  createdAt: string;
  owner: TodoPersonDto;
  assigner: TodoPersonDto | null;
  refs: TodoRefs;
};
