import { Pencil } from "lucide-react";
import { Link } from "react-router";
import type { TeamDto } from "../../api/team-dto";

export function EditTeamLink({ team }: { team: TeamDto }) {
  const { editPath } = team.availableActions;
  if (!editPath) return null;

  const label = `Edit ${team.name}`;

  return (
    <Link
      to={editPath}
      data-testid="edit-team-link"
      aria-label={label}
      title={label}
      className="inline-flex shrink-0 rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
    >
      <Pencil className="size-4" aria-hidden="true" />
    </Link>
  );
}
