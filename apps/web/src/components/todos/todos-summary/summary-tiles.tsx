import { SummaryTile } from "./summary-tile";

export type TodoSummary = {
  completed: number;
  overdue: number;
  total: number;
  percentage: number;
};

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
