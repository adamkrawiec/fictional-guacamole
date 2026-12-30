import { Pencil } from "lucide-react";
import { Link } from "react-router";
import type { TeamDto } from "../../../api/team-dto";
import { displayName } from "../tools/display-name";

export function TeamDetails({ team }: { team: TeamDto }) {
  return (
    <div className="space-y-4">
      <dl className="space-y-3">
        <div>
          <dt className="text-sm text-slate-500 dark:text-slate-400">Name</dt>
          <dd className="font-medium" data-testid="team-details-name">
            {team.name}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500 dark:text-slate-400">Manager</dt>
          <dd className="font-medium" data-testid="team-details-manager">
            {team.manager ? displayName(team.manager) : "No manager"}
          </dd>
        </div>
      </dl>
      <Link
        to={`${team.url}/edit`}
        data-testid="team-details-edit-link"
        title={`Edit ${team.name}`}
        className="inline-flex items-center gap-1.5 rounded p-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      >
        <Pencil className="size-4" aria-hidden="true" />
        Edit
      </Link>
    </div>
  );
}
