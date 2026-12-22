import { Link } from "react-router";
import { TeamsList } from "../../components/teams/teams-list";

export function TeamsPage() {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Teams</h1>
        <Link to="/teams/new" className="text-sm underline" data-testid="teams-new-link">
          New team
        </Link>
      </div>
      <div className="mt-6">
        <TeamsList />
      </div>
    </>
  );
}
