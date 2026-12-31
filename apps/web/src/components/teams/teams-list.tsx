import { useEffect, useState } from "react";
import { ApiError } from "../../api/client";
import type { TeamDto } from "../../api/team-dto";
import { deleteTeam, listTeams } from "../../api/teams";
import { ErrorAlert } from "../alert/error-alert";
import { Pagination } from "../pagination/pagination";
import { TeamsTable } from "./teams-table";

type State =
  | { status: "loading" }
  | { status: "success"; teams: TeamDto[]; pageCount: number }
  | { status: "error"; error: string };

const loadErrorMessage = (err: unknown) => {
  if (err instanceof ApiError && err.status === 401) return "Sign in to see the list of teams";
  if (err instanceof ApiError && err.status === 403) return "You don't have access to teams";
  return err instanceof Error ? err.message : "Unknown error";
};

export function TeamsList() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [query, setQuery] = useState({ page: 1 });
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    listTeams(query, controller.signal)
      .then(({ teams, pagination }) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(pagination.pageCount, 1);
        if (query.page > lastPage) {
          setQuery({ page: lastPage });
          return;
        }
        setState({ status: "success", teams, pageCount: pagination.pageCount });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", error: loadErrorMessage(err) });
      });

    return () => controller.abort();
  }, [query]);

  function changePage(page: number) {
    setActionError(null);
    setState({ status: "loading" });
    setQuery({ page });
  }

  async function removeTeam(team: TeamDto) {
    if (!window.confirm(`Delete ${team.name}? This can't be undone.`)) return;

    setDeletingId(team.id);
    setActionError(null);
    try {
      await deleteTeam(team.id);
      setState({ status: "loading" });
      setQuery((current) => ({ ...current }));
    } catch (err: unknown) {
      setActionError(
        err instanceof ApiError
          ? `Could not delete "${team.name}": ${err.serverMessage ?? err.message}`
          : `Could not delete "${team.name}": the server can't be reached.`,
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (state.status === "loading") {
    return (
      <p
        data-testid="teams-list-loading"
        className="animate-pulse text-slate-500 dark:text-slate-400"
      >
        Loading teams…
      </p>
    );
  }

  if (state.status === "error") {
    return <ErrorAlert>Could not load teams: {state.error}</ErrorAlert>;
  }

  return (
    <>
      {actionError && <ErrorAlert className="mb-4">{actionError}</ErrorAlert>}
      {state.teams.length === 0 ? (
        <p data-testid="teams-list-empty" className="text-slate-500 dark:text-slate-400">
          No teams yet.
        </p>
      ) : (
        <TeamsTable teams={state.teams} deletingId={deletingId} onDelete={removeTeam} />
      )}
      <Pagination page={query.page} pageCount={state.pageCount} onPageChange={changePage} />
    </>
  );
}
