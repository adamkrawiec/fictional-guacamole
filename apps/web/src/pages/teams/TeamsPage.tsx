import { TeamsList } from "../../components/teams/teams-list";

export function TeamsPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Teams</h1>
      <div className="mt-6">
        <TeamsList />
      </div>
    </>
  );
}
