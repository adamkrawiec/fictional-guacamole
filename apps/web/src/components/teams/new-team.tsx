import { useState } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "../../api/client";
import { createTeam, type TeamFormValues } from "../../api/teams";
import { TeamForm } from "./team-form";

type State = { status: "idle" } | { status: "saving" } | { status: "error"; error: string };

const saveErrorMessage = (err: unknown) => {
  if (!(err instanceof ApiError)) return "Could not reach the server. Please try again.";
  if (err.status === 401) return "Sign in to add a team";
  if (err.status === 403) return "You don't have access to teams";
  return err.serverMessage ?? `Saving failed (${err.status})`;
};

export function NewTeam() {
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ status: "idle" });

  async function saveTeam(values: TeamFormValues) {
    setState({ status: "saving" });
    try {
      await createTeam(values);
    } catch (err: unknown) {
      setState({ status: "error", error: saveErrorMessage(err) });
      return;
    }
    navigate("/teams");
  }

  return (
    <TeamForm
      saving={state.status === "saving"}
      error={state.status === "error" ? state.error : null}
      onSubmit={saveTeam}
    />
  );
}
