import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router";
import { TeamShow } from "../../components/teams/team-show/team-show";

export function TeamShowPage() {
  const { id = "" } = useParams<{ id: string }>();

  return (
    <>
      <Link
        to="/teams"
        data-testid="team-show-back-link"
        className="absolute bottom-full left-0 mb-1 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to teams
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">Team</h1>
      <div className="mt-6">
        <TeamShow key={id} id={id} />
      </div>
    </>
  );
}
