import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../../../../api/client";
import type { TeamMemberDto } from "../../../../api/team-dto";
import { listTeamMembers, removeTeamMember } from "../../../../api/teams";
import { loadErrorMessage } from "../../tools/use-team";

export type TeamMembersState =
  | { status: "loading" }
  | { status: "success"; members: TeamMemberDto[]; reloadError?: string }
  | { status: "error"; error: string };

export function useTeamMembers(teamId: number) {
  const [state, setState] = useState<TeamMembersState>({ status: "loading" });
  const controllerRef = useRef<AbortController | null>(null);
  const pendingRef = useRef<AbortController | null>(null);

  const load = useCallback((id: number, keepMembers: boolean) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    pendingRef.current = controller;

    listTeamMembers(id, controller.signal)
      .then((members) => {
        if (controller.signal.aborted) return;
        setState({ status: "success", members });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const error = loadErrorMessage(err);
        setState((current) =>
          keepMembers && current.status === "success"
            ? { status: "success", members: current.members, reloadError: error }
            : { status: "error", error },
        );
      })
      .finally(() => {
        if (pendingRef.current === controller) pendingRef.current = null;
      });
  }, []);

  useEffect(() => {
    load(teamId, false);
    return () => controllerRef.current?.abort();
  }, [teamId, load]);

  const reload = useCallback(() => load(teamId, true), [load, teamId]);

  const remove = useCallback(
    async (userId: string) => {
      try {
        await removeTeamMember(teamId, userId);
      } catch (err: unknown) {
        if (err instanceof ApiError && err.status === 404) load(teamId, true);
        throw err;
      }
      setState((current) =>
        current.status === "success"
          ? { ...current, members: current.members.filter(({ id }) => id !== userId) }
          : current,
      );
      if (pendingRef.current) load(teamId, true);
    },
    [load, teamId],
  );

  return { state, remove, reload };
}
