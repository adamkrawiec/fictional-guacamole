import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router";
import type { TeamDto } from "../../api/team-dto";

type Props = {
  teams: TeamDto[];
  deletingId: number | null;
  onDelete: (team: TeamDto) => void;
};

export function TeamsTable({ teams, deletingId, onDelete }: Props) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <tr>
          <th scope="col" className="py-2 pr-4 font-medium">
            Title
          </th>
          <th scope="col" className="py-2 pr-4 font-medium">
            Manager
          </th>
          <th scope="col" className="py-2">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
        {teams.map((team) => (
          <TeamRow
            key={team.id}
            team={team}
            deleting={deletingId === team.id}
            onDelete={onDelete}
          />
        ))}
      </tbody>
    </table>
  );
}

type TeamRowProps = {
  team: TeamDto;
  deleting: boolean;
  onDelete: (team: TeamDto) => void;
};

function TeamRow({ team, deleting, onDelete }: TeamRowProps) {
  const editLabel = `Edit ${team.name}`;
  const deleteLabel = `Delete ${team.name}`;

  return (
    <tr data-testid="teams-table-row">
      <td className="py-2 pr-4 font-medium" data-testid="teams-table-title">
        <Link to={team.url} data-testid="teams-table-show-link" className="hover:underline">
          {team.name}
        </Link>
      </td>
      <td className="py-2 pr-4" data-testid="teams-table-manager">
        {team.manager?.name ?? "—"}
      </td>
      <td className="py-2 text-right whitespace-nowrap">
        <Link
          to={`${team.url}/edit`}
          data-testid="teams-table-edit"
          aria-label={editLabel}
          title={editLabel}
          className="inline-flex rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <Pencil className="size-4" aria-hidden="true" />
        </Link>
        <button
          type="button"
          data-testid="teams-table-delete"
          onClick={() => onDelete(team)}
          disabled={deleting}
          aria-label={deleteLabel}
          title={deleteLabel}
          className="inline-flex rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-red-950 dark:hover:text-red-300"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </td>
    </tr>
  );
}
