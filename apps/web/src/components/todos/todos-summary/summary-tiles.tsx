import type { TodoSummary } from "../todo-summary-dto";
import { SummaryTile } from "./summary-tile";

type Props = {
  summary: TodoSummary;
};

export function SummaryTiles({ summary }: Props) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <SummaryTile label="Total" value={String(summary.total)} inverted />
      <SummaryTile label="Completed" value={String(summary.completed)} />
      <SummaryTile label="Overdue" value={String(summary.overdue)} />
      <SummaryTile label="Completion" value={`${summary.percentage}%`} />
    </dl>
  );
}
