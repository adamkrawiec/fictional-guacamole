import { useState } from "react";
import { useNavigate } from "react-router";
import { type TeamFormValues, updateTeam } from "../../api/teams";
import { ErrorAlert } from "../alert/error-alert";
import { saveErrorMessage } from "./save-error-message";
import { TeamForm } from "./team-form";
import { useTeam } from "./use-team";

type SaveState = { status: "idle" } | { status: "saving" } | { status: "error"; error: string };

export function EditTeam({ id }: { id: string }) {
  const navigate = useNavigate();
  const state = useTeam(id);
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });

  async function saveTeam(teamId: number, values: TeamFormValues) {
    setSaveState({ status: "saving" });
    try {
      await updateTeam(teamId, values);
    } catch (err: unknown) {
      setSaveState({ status: "error", error: saveErrorMessage(err, "Sign in to edit a team") });
      return;
    }
    navigate("/teams");
  }

  if (state.status === "loading") {
    return (
      <p
        data-testid="edit-team-loading"
        className="animate-pulse text-slate-500 dark:text-slate-400"
      >
        Loading team…
      </p>
    );
  }

  if (state.status === "error") {
    return <ErrorAlert>{state.error}</ErrorAlert>;
  }

  const { team } = state;

  return (
    <TeamForm
      key={team.id}
      initialTeam={team}
      saving={saveState.status === "saving"}
      error={saveState.status === "error" ? saveState.error : null}
      onSubmit={(values) => saveTeam(team.id, values)}
    />
  );
}
