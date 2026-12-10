import { type FormEvent, useState } from "react";
import { TextFilter } from "./text-filter";

type Props = {
  label: string;
  name: string;
  searching: boolean;
  onSubmit: (phrase: string) => void;
};

export function SearchForm({ label, name, searching, onSubmit }: Props) {
  const [phrase, setPhrase] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(phrase.trim());
  }

  return (
    <search className="mb-6 block">
      <form onSubmit={handleSubmit} className="flex items-end gap-3">
        <TextFilter label={label} name={name} value={phrase} onChange={setPhrase} />
        <button
          type="submit"
          data-testid="search-form-submit"
          disabled={searching}
          className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
        >
          {searching ? "Searching…" : "Search"}
        </button>
      </form>
    </search>
  );
}
