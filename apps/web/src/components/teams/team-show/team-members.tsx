import { useState } from "react";
import { ApiError } from "../../../api/client";
import type { TeamDto, TeamMemberDto } from "../../../api/team-dto";
import { ErrorAlert } from "../../alert/error-alert";
import { displayName } from "../../users/display-name";
import { AddTeamMember } from "./add-team-member";
import { TeamMembersTable } from "./team-members-table";
import { useTeamMembers } from "./tools/use-team-members";

const removeErrorMessage = (member: TeamMemberDto, err: unknown) =>
  err instanceof ApiError
    ? `Could not remove ${displayName(member)}: ${err.serverMessage ?? err.message}`
    : `Could not remove ${displayName(member)}: the server can't be reached.`;

export function TeamMembers({ team }: { team: TeamDto }) {
  const { state, remove, reload } = useTeamMembers(team.id);
  const [removingIds, setRemovingIds] = useState<string[]>([]);
  const [removeError, setRemoveError] = useState<string | null>(null);

  async function removeMember(member: TeamMemberDto) {
    if (!window.confirm(`Remove ${displayName(member)} from ${team.name}?`)) return;

    setRemovingIds((ids) => [...ids, member.id]);
    setRemoveError(null);
    try {
      await remove(member.id);
    } catch (err: unknown) {
      setRemoveError(removeErrorMessage(member, err));
    } finally {
      setRemovingIds((ids) => ids.filter((id) => id !== member.id));
    }
  }

  const canEdit = team.availableActions.editPath !== undefined;

  if (state.status === "loading") {
    return (
      <p
        data-testid="team-members-loading"
        className="animate-pulse text-slate-500 dark:text-slate-400"
      >
        Loading members…
      </p>
    );
  }

  if (state.status === "error") {
    return <ErrorAlert>Could not load members: {state.error}</ErrorAlert>;
  }

  return (
    <>
      {removeError && <ErrorAlert className="mb-4">{removeError}</ErrorAlert>}
      {state.reloadError && (
        <ErrorAlert className="mb-4">Could not refresh members: {state.reloadError}</ErrorAlert>
      )}
      {state.members.length === 0 ? (
        <p data-testid="team-members-empty" className="text-slate-500 dark:text-slate-400">
          No members yet
        </p>
      ) : (
        <TeamMembersTable
          members={state.members}
          teamName={team.name}
          removingIds={removingIds}
          onRemove={canEdit ? removeMember : undefined}
        />
      )}
      {canEdit && (
        <AddTeamMember
          teamId={team.id}
          memberIds={state.members.map(({ id }) => id)}
          onAdded={reload}
        />
      )}
    </>
  );
}
