import { NewTeam } from "../../components/teams/new-team";

export function TeamNewPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">New team</h1>
      <div className="mt-6">
        <NewTeam />
      </div>
    </>
  );
}
