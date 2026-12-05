import { type ChangeEvent, type FormEvent, useState } from "react";
import { ErrorAlert } from "../../alert/error-alert";
import { UserSelect } from "../../users/user-picker/user-select";

export type TodoFormValues = {
  title: string;
  deadline: string;
  ownerId: string | null;
};

export type CreatedTodo = {
  id: number;
  title: string;
  deadline: string | null;
  completedAt: string | null;
  createdAt: string;
  owner: { id: string; name: string };
  assigner: { id: string; name: string } | null;
};

type Props = {
  endpoint?: string;
  onSaved?: (todo: CreatedTodo) => void;
};

type State =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved" }
  | { status: "error"; error: string };

const blank: TodoFormValues = { title: "", deadline: "", ownerId: "" };

const inputClass =
  "mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 ring-1 ring-slate-300 focus:ring-2 focus:ring-slate-900 dark:bg-slate-950 dark:ring-slate-700 dark:focus:ring-slate-100";

export function TodosForm({ endpoint = "/api/todos", onSaved }: Props) {
  const [values, setValues] = useState<TodoFormValues>(blank);
  const [state, setState] = useState<State>({ status: "idle" });

  const setField = (field: keyof TodoFormValues) => (event: ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));
  const setOwnerField = (ownerId: string | null) => {
    setValues((current) => ({ ...current, ownerId }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ status: "saving" });

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const body: { error?: string } = await res.json().catch(() => ({}));
        const error =
          res.status === 401
            ? "Sign in to add a todo"
            : (body.error ?? `Saving failed (${res.status})`);
        setState({ status: "error", error });
        return;
      }

      const data: { todo: CreatedTodo } = await res.json();
      setState({ status: "saved" });
      setValues(blank);
      onSaved?.(data.todo);
    } catch {
      setState({ status: "error", error: "Could not reach the server. Please try again." });
    }
  }

  const saving = state.status === "saving";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium">Title</span>
        <input
          name="title"
          type="text"
          required
          value={values.title}
          onChange={setField("title")}
          className={inputClass}
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium">Owner</span>
        <UserSelect
          name="owner"
          label="owner"
          value={values.ownerId}
          onChange={setOwnerField}
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium">Deadline</span>
        <input
          name="deadline"
          type="date"
          required
          value={values.deadline}
          onChange={setField("deadline")}
          className={inputClass}
        />
      </label>

      {state.status === "error" && <ErrorAlert>{state.error}</ErrorAlert>}

      {state.status === "saved" && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 px-4 py-3 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900"
        >
          Todo added.
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
      >
        {saving ? "Adding…" : "Add todo"}
      </button>
    </form>
  );
}
