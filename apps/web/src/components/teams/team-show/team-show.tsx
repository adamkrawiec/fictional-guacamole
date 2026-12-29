import { useTeam } from "../tools/use-team";
import { TeamDetails } from "./team-details";
import { TeamLoadStatus } from "./team-load-status";
import { TeamMembers } from "./team-members";

export function TeamShow({ id }: { id: string }) {
  const state = useTeam(id);

  if (state.status !== "success") {
    return <TeamLoadStatus state={state} />;
  }

  const { team } = state;

  return (
    <div className="space-y-8">
      <TeamDetails team={team} />
      <section>
        <h2 className="mb-3 text-xl font-semibold">Members</h2>
        <TeamMembers team={team} />
      </section>
    </div>
  );
}
