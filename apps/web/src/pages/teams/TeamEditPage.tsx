import { useParams } from "react-router";
import { EditTeam } from "../../components/teams/edit-team";

export function TeamEditPage() {
  const { id = "" } = useParams<{ id: string }>();

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Edit team</h1>
      <div className="mt-6">
        <EditTeam key={id} id={id} />
      </div>
    </>
  );
}
