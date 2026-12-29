import { ErrorAlert } from "../../alert/error-alert";
import type { TeamState } from "../tools/use-team";

export function TeamLoadStatus({ state }: { state: TeamState }) {
  if (state.status === "loading") {
    return (
      <p
        data-testid="team-load-status-loading"
        className="animate-pulse text-slate-500 dark:text-slate-400"
      >
        Loading team…
      </p>
    );
  }

  if (state.status === "error") {
    return <ErrorAlert>{state.error}</ErrorAlert>;
  }

  return null;
}
