import { type FormEvent, useState } from "react";
import { OwnerFilter } from "../filters/owner-filter";
import { TextFilter } from "../filters/text-filter";

type Props = {
  searching: boolean;
  onSubmit: (phrase: string, ownerId: string | null) => void;
};

export function TodoSearchForm({ searching, onSubmit }: Props) {
  const [phrase, setPhrase] = useState("");
  const [ownerId, setOwnerId] = useState<string | null>("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(phrase.trim(), ownerId);
  }

  return (
    <search className="mb-6 block">
      <form onSubmit={handleSubmit} aria-label="Filter todos" className="flex items-end gap-3">
        <TextFilter label="Title" name="title" value={phrase} onChange={setPhrase} />
        <OwnerFilter label="Owner" name="owner" value={ownerId} onChange={setOwnerId} />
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
