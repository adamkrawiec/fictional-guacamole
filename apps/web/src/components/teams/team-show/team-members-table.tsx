import { LogOut } from "lucide-react";
import type { TeamMemberDto } from "../../../api/team-dto";
import { Tooltip } from "../../tooltip/tooltip";
import { displayName } from "../../users/display-name";
import { UserCell } from "../../users/user-cell";

type Props = {
  members: TeamMemberDto[];
  teamName: string;
  removingIds: string[];
  onRemove?: (member: TeamMemberDto) => void;
};

export function TeamMembersTable({ members, teamName, removingIds, onRemove }: Props) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <tr>
          <th scope="col" className="py-2 pr-4 font-medium">
            Name
          </th>
          {onRemove && (
            <th scope="col" className="py-2">
              <span className="sr-only">Actions</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
        {members.map((member) => (
          <TeamMemberRow
            key={member.id}
            member={member}
            teamName={teamName}
            removing={removingIds.includes(member.id)}
            onRemove={onRemove}
          />
        ))}
      </tbody>
    </table>
  );
}

type RowProps = {
  member: TeamMemberDto;
  teamName: string;
  removing: boolean;
  onRemove?: (member: TeamMemberDto) => void;
};

function TeamMemberRow({ member, teamName, removing, onRemove }: RowProps) {
  const removeLabel = `Remove ${displayName(member)} from ${teamName}`;

  return (
    <tr data-testid="team-members-table-row">
      <td className="py-2 pr-4" data-testid="team-members-table-name">
        <UserCell user={member} />
      </td>
      {onRemove && (
        <td className="py-2 text-right whitespace-nowrap">
          <Tooltip text="Unassign from team">
            <button
              type="button"
              data-testid="team-members-table-remove"
              onClick={() => onRemove(member)}
              disabled={removing}
              aria-label={removeLabel}
              className="inline-flex rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-red-950 dark:hover:text-red-300"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </Tooltip>
        </td>
      )}
    </tr>
  );
}
