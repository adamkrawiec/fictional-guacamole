// A todo as the API returns it (apps/api/src/todos/todo.dto.ts)
export type TodoStatus = "todo" | "scheduled" | "overdue" | "completed";

export type TodoStatusFilter = "completed" | "overdue";

export type TodoPersonDto = {
  id: string;
  name: string;
  avatarUrl?: string | null;
};

export type TodoAvailableActions = {
  editPath?: string;
  completePath?: string;
  destroyPath?: string;
};

export type TodoDto = {
  id: number;
  title: string;
  status: TodoStatus;
  startsAt: string | null;
  deadline: string;
  completedAt: string | null;
  createdAt: string;
  owner: TodoPersonDto;
  assigner: TodoPersonDto | null;
  availableActions: TodoAvailableActions;
};
