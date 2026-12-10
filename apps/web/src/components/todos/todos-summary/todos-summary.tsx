import type { TodoStatusFilter } from "../../../api/todo-dto";
import { ErrorAlert } from "../../alert/error-alert";
import { SummaryTiles } from "./summary-tiles";
import type { TodosSummaryState } from "./use-todos-summary";

type Props = {
  state: TodosSummaryState;
  selectedStatus?: TodoStatusFilter;
  onSelect?: (status: TodoStatusFilter | undefined) => void;
};

export function TodosSummary({ state, selectedStatus, onSelect }: Props) {
  return (
    <section aria-label="Todos summary" className="mb-6" data-testid="todos-summary">
      {state.status === "loading" && (
        <p
          data-testid="todos-summary-loading"
          className="animate-pulse text-slate-500 dark:text-slate-400"
        >
          Loading summary…
        </p>
      )}
      {state.status === "error" && (
        <ErrorAlert>Could not load the summary: {state.error}</ErrorAlert>
      )}
      {state.status === "success" && (
        <SummaryTiles summary={state.summary} selectedStatus={selectedStatus} onSelect={onSelect} />
      )}
    </section>
  );
}
