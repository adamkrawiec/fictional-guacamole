import { type FormEvent, useState } from "react";
import { TodoNameFilter } from "./todo-name-filter";

type Props = {
  searching: boolean;
  onSubmit: (title: string) => void;
};

export function TodosFilter({ searching, onSubmit }: Props) {
  const [title, setTitle] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(title.trim());
  }

  return (
    <search className="mb-6 block">
      <form onSubmit={handleSubmit} className="flex items-end gap-3">
        <TodoNameFilter value={title} onChange={setTitle} />
        <button
          type="submit"
          disabled={searching}
          className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
        >
          {searching ? "Searching…" : "Search"}
        </button>
      </form>
    </search>
  );
}
