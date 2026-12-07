import { ErrorAlert } from "../../alert/error-alert";
import { SummaryTiles } from "./summary-tiles";
import type { TodosSummaryState } from "./use-todos-summary";

type Props = {
  state: TodosSummaryState;
};

export function TodosSummary({ state }: Props) {
  return (
    <section aria-label="Todos summary" className="mb-6">
      {state.status === "loading" && (
        <p className="animate-pulse text-slate-500 dark:text-slate-400">Loading summary…</p>
      )}
      {state.status === "error" && (
        <ErrorAlert>Could not load the summary: {state.error}</ErrorAlert>
      )}
      {state.status === "success" && <SummaryTiles summary={state.summary} />}
    </section>
  );
}
