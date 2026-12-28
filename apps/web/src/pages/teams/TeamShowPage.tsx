import { useParams } from "react-router";
import { TeamShow } from "../../components/teams/team-show/team-show";

export function TeamShowPage() {
  const { id = "" } = useParams<{ id: string }>();

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Team</h1>
      <div className="mt-6">
        <TeamShow key={id} id={id} />
      </div>
    </>
  );
}
