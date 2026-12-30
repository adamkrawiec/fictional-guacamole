import { Link } from "react-router";
import type { TeamDto, TeamManagerDto } from "../../../api/team-dto";
import { EditTeamLink } from "../edit-team-link";
import { displayName } from "../tools/display-name";

export function TeamDetails({ team }: { team: TeamDto }) {
  return (
    <dl className="space-y-3">
      <div>
        <dt className="text-sm text-slate-500 dark:text-slate-400">Name</dt>
        <dd className="flex items-start justify-between gap-4 font-medium">
          <span className="min-w-0 break-words" data-testid="team-details-name">
            {team.name}
          </span>
          {team.editPath && <EditTeamLink to={team.editPath} teamName={team.name} />}
        </dd>
      </div>
      <div>
        <dt className="text-sm text-slate-500 dark:text-slate-400">Manager</dt>
        <dd className="font-medium" data-testid="team-details-manager">
          {team.manager ? <ManagerName manager={team.manager} /> : "No manager"}
        </dd>
      </div>
    </dl>
  );
}

function ManagerName({ manager }: { manager: TeamManagerDto }) {
  if (!manager.showPath) return displayName(manager);

  return (
    <Link
      to={manager.showPath}
      data-testid="team-details-manager-link"
      className="underline hover:no-underline"
    >
      {displayName(manager)}
    </Link>
  );
}
