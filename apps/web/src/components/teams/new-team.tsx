import { useState } from "react";
import { useNavigate } from "react-router";
import { createTeam, type TeamFormValues } from "../../api/teams";
import { useSession } from "../../auth/session";
import { ErrorAlert } from "../alert/error-alert";
import { saveErrorMessage } from "./save-error-message";
import { TeamForm } from "./team-form";

type State = { status: "idle" } | { status: "saving" } | { status: "error"; error: string };

export function NewTeam() {
  const navigate = useNavigate();
  const canCreate = Boolean(useSession()?.availableActions.teamsNewPath);
  const [state, setState] = useState<State>({ status: "idle" });

  async function saveTeam(values: TeamFormValues) {
    setState({ status: "saving" });
    try {
      await createTeam(values);
    } catch (err: unknown) {
      setState({ status: "error", error: saveErrorMessage(err, "Sign in to add a team") });
      return;
    }
    navigate("/teams");
  }

  if (!canCreate) {
    return <ErrorAlert>You can't add a team</ErrorAlert>;
  }

  return (
    <TeamForm
      saving={state.status === "saving"}
      error={state.status === "error" ? state.error : null}
      onSubmit={saveTeam}
    />
  );
}
