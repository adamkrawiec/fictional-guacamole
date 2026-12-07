export type TodoSummary = {
  completed: number;
  overdue: number;
  total: number;
  percentage: number;
};

const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

export const toTodoSummary = (data: unknown): TodoSummary => {
  const summary =
    typeof data === "object" && data !== null && "summary" in data
      ? (data.summary as Partial<Record<keyof TodoSummary, unknown>> | null)
      : null;
  return {
    completed: count(summary?.completed),
    overdue: count(summary?.overdue),
    total: count(summary?.total),
    percentage: count(summary?.percentage),
  };
};
