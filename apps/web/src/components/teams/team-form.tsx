import { Field, Input, Label } from "@headlessui/react";
import { type FormEvent, useState } from "react";
import type { TeamDto } from "../../api/team-dto";
import type { TeamFormValues } from "../../api/teams";
import { ErrorAlert } from "../alert/error-alert";
import { UserSelect } from "../users/user-picker/user-select";

type Props = {
  initialTeam?: Pick<TeamDto, "name" | "manager">;
  saving: boolean;
  error: string | null;
  onSubmit: (values: TeamFormValues) => void;
};

const inputClass =
  "mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 ring-1 ring-slate-300 focus:ring-2 focus:ring-slate-900 dark:bg-slate-950 dark:ring-slate-700 dark:focus:ring-slate-100";

export function TeamForm({ initialTeam, saving, error, onSubmit }: Props) {
  const [values, setValues] = useState<TeamFormValues>({
    name: initialTeam?.name ?? "",
    managerId: initialTeam?.manager?.id ?? null,
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field>
        <Label className="text-sm font-medium">Name</Label>
        <Input
          name="name"
          type="text"
          data-testid="team-form-name-input"
          required
          maxLength={100}
          pattern=".*\S.*"
          title="Enter a team name"
          value={values.name}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
          className={inputClass}
        />
      </Field>

      <Field>
        <UserSelect
          name="manager"
          label="Manager"
          value={values.managerId}
          initialUser={initialTeam?.manager}
          onChange={(managerId) => setValues((current) => ({ ...current, managerId }))}
        />
      </Field>

      {error && <ErrorAlert>{error}</ErrorAlert>}

      <button
        type="submit"
        data-testid="team-form-submit"
        disabled={saving}
        className="w-full rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
