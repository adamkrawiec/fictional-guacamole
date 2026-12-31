import { Field, Input, Label } from "@headlessui/react";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { ApiError } from "../../../api/client";
import { type CreatedTodo, createTodo, type TodoFormValues } from "../../../api/todos";
import { ErrorAlert } from "../../alert/error-alert";
import { UserSelect } from "../../users/user-picker/user-select";

export type TodoFormField = "title" | "owner" | "startsAt" | "deadline";

export const allTodoFormFields: TodoFormField[] = ["title", "owner", "startsAt", "deadline"];

type Props = {
  endpoint?: string;
  onSaved?: (todo: CreatedTodo) => void;
  visibleFields?: TodoFormField[];
};

type State =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved" }
  | { status: "error"; error: string };

const blank: TodoFormValues = { title: "", startsAt: "", deadline: "", ownerId: null };

const inputClass =
  "mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 ring-1 ring-slate-300 focus:ring-2 focus:ring-slate-900 dark:bg-slate-950 dark:ring-slate-700 dark:focus:ring-slate-100";

export function TodosForm({
  endpoint = "/api/todos",
  onSaved,
  visibleFields = allTodoFormFields,
}: Props) {
  const [values, setValues] = useState<TodoFormValues>(blank);
  const [state, setState] = useState<State>({ status: "idle" });

  const setField = (field: keyof TodoFormValues) => (event: ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));
  const setOwnerField = (ownerId: string | null) => {
    setValues((current) => ({ ...current, ownerId }));
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ status: "saving" });

    try {
      const todo = await createTodo(endpoint, values);
      setState({ status: "saved" });
      setValues(blank);
      onSaved?.(todo);
    } catch (err: unknown) {
      let error = "Could not reach the server. Please try again.";
      if (err instanceof ApiError) {
        error =
          err.status === 401
            ? "Sign in to add a todo"
            : (err.serverMessage ?? `Saving failed (${err.status})`);
      }
      setState({ status: "error", error });
    }
  }

  const saving = state.status === "saving";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {visibleFields.includes("title") && (
        <Field>
          <Label className="text-sm font-medium">Title</Label>
          <Input
            name="title"
            type="text"
            data-testid="form-title-input"
            required
            value={values.title}
            onChange={setField("title")}
            className={inputClass}
          />
        </Field>
      )}

      {visibleFields.includes("owner") && (
        <Field className="block">
          <UserSelect name="owner" label="Owner" value={values.ownerId} onChange={setOwnerField} />
        </Field>
      )}

      {visibleFields.includes("startsAt") && (
        <Field className="block">
          <Label className="text-sm font-medium">Starts at</Label>
          <Input
            name="startsAt"
            type="date"
            data-testid="form-starts-at-input"
            max={values.deadline || undefined}
            value={values.startsAt}
            onChange={setField("startsAt")}
            className={inputClass}
          />
        </Field>
      )}

      {visibleFields.includes("deadline") && (
        <Field className="block">
          <Label className="text-sm font-medium">Deadline</Label>
          <Input
            name="deadline"
            type="date"
            data-testid="form-deadline-input"
            required
            value={values.deadline}
            onChange={setField("deadline")}
            className={inputClass}
          />
        </Field>
      )}

      {state.status === "error" && <ErrorAlert>{state.error}</ErrorAlert>}

      {state.status === "saved" && (
        <p
          role="status"
          data-testid="todos-form-saved"
          className="rounded-lg bg-emerald-50 px-4 py-3 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900"
        >
          Todo added.
        </p>
      )}

      <button
        type="submit"
        data-testid="form-submit"
        disabled={saving}
        className="w-full rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
      >
        {saving ? "Adding…" : "Add todo"}
      </button>
    </form>
  );
}
