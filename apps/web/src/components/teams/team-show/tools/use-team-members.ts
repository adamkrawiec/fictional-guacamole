import { useCallback, useEffect, useRef, useState } from "react";
import type { TeamMemberDto } from "../../../../api/team-dto";
import { listTeamMembers, removeTeamMember } from "../../../../api/teams";
import { loadErrorMessage } from "../../tools/use-team";

export type TeamMembersState =
  | { status: "loading" }
  | { status: "success"; members: TeamMemberDto[] }
  | { status: "error"; error: string };

export function useTeamMembers(teamId: number) {
  const [state, setState] = useState<TeamMembersState>({ status: "loading" });
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback((id: number) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    listTeamMembers(id, controller.signal)
      .then((members) => {
        if (controller.signal.aborted) return;
        setState({ status: "success", members });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", error: loadErrorMessage(err) });
      });
  }, []);

  useEffect(() => {
    load(teamId);
    return () => controllerRef.current?.abort();
  }, [teamId, load]);

  const reload = useCallback(() => load(teamId), [load, teamId]);

  const remove = useCallback(
    async (userId: string) => {
      await removeTeamMember(teamId, userId);
      setState((current) =>
        current.status === "success"
          ? { status: "success", members: current.members.filter(({ id }) => id !== userId) }
          : current,
      );
    },
    [teamId],
  );

  return { state, remove, reload };
}
