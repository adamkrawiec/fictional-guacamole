import { useEffect, useState } from "react";
import { ApiError } from "../../../api/client";
import type { TeamDto } from "../../../api/team-dto";
import { getTeam } from "../../../api/teams";

export type TeamState =
  | { status: "loading" }
  | { status: "success"; team: TeamDto }
  | { status: "error"; error: string };

const errorMessages: Record<number, string> = {
  401: "Sign in to see this team",
  403: "You don't have access to this team",
  404: "Team not found",
};

export const loadErrorMessage = (err: unknown) => {
  if (err instanceof ApiError) return errorMessages[err.status] ?? err.message;
  return err instanceof Error ? err.message : "Unknown error";
};

export function useTeam(id: string): TeamState {
  const [state, setState] = useState<TeamState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });

    getTeam(id, controller.signal)
      .then((team) => {
        if (controller.signal.aborted) return;
        setState({ status: "success", team });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", error: loadErrorMessage(err) });
      });

    return () => controller.abort();
  }, [id]);

  return state;
}
