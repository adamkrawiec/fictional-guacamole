import { type FormEvent, useState } from "react";
import { TextFilter } from "../../filters/text-filter";
import { UserSelect } from "../../users/user-picker/user-select";

type Props = {
  searching: boolean;
  onSubmit: (phrase: string, userId: string | null) => void;
  filters: Array<string>;
};

export function TodoSearchForm({ searching, onSubmit, filters }: Props) {
  const [phrase, setPhrase] = useState("");
  const [user, setUser] = useState<string | null>("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(phrase.trim(), user);
  }

  const setOwnerId = (ownerId: string | null) => {
    setUser(ownerId);
  };
  return (
    <search className="mb-6 block">
      <form onSubmit={handleSubmit} className="flex items-end gap-3" data-testid="todo-search-form">
        {filters.includes("title") && (
          <TextFilter label="Title" name="title" value={phrase} onChange={setPhrase} />
        )}
        {filters.includes("owner") && (
          <UserSelect label="Owner" name="owner" value={user} onChange={setOwnerId} />
        )}
        <button
          type="submit"
          data-testid="todo-search-submit"
          disabled={searching}
          className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
        >
          {searching ? "Searching…" : "Search"}
        </button>
      </form>
    </search>
  );
}
