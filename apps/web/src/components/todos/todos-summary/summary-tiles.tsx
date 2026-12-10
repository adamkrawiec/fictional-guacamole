import type { TodoStatusFilter } from "../../../api/todo-dto";
import type { TodoSummary } from "../../../api/todo-summary-dto";
import { SummaryTile } from "./summary-tile";

type Props = {
  summary: TodoSummary;
  selectedStatus?: TodoStatusFilter;
  onSelect?: (status: TodoStatusFilter | undefined) => void;
};

export function SummaryTiles({ summary, selectedStatus, onSelect }: Props) {
  const select = (status: TodoStatusFilter | undefined) =>
    onSelect ? () => onSelect(status) : undefined;

  return (
    <fieldset className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <legend className="sr-only">Filter todos by state</legend>
      <SummaryTile
        label="Total"
        value={String(summary.total)}
        inverted
        selected={!selectedStatus}
        onClick={select(undefined)}
      />
      <SummaryTile
        label="Completed"
        value={String(summary.completed)}
        selected={selectedStatus === "completed"}
        onClick={select("completed")}
      />
      <SummaryTile
        label="Overdue"
        value={String(summary.overdue)}
        selected={selectedStatus === "overdue"}
        onClick={select("overdue")}
      />
      <SummaryTile label="Completion" value={`${summary.percentage}%`} />
    </fieldset>
  );
}
