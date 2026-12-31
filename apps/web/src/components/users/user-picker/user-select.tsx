import { useEffect, useState } from "react";
import { useUserSearch } from "./use-user-search";
import { type PickerUser, type SelectedUser, UserPicker } from "./user-picker";

const SUGGESTION_COUNT = 10;
const MAX_SEARCH_LIMIT = 100;

type Props = {
  label: string;
  name?: string;
  endpoint?: string;
  value?: string | null;
  initialUser?: SelectedUser | null;
  onChange?: (userId: string | null) => void;
  excludeIds?: string[];
  minQueryLength?: number;
  debounceMs?: number;
};

export function UserSelect({
  label,
  name,
  endpoint = "/api/users",
  value,
  initialUser = null,
  onChange,
  excludeIds,
  minQueryLength,
  debounceMs,
}: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<SelectedUser | null>(initialUser);
  const [focused, setFocused] = useState(false);
  const { status, users } = useUserSearch(endpoint, query, {
    minQueryLength,
    debounceMs,
    enabled: focused,
    limit: Math.min(SUGGESTION_COUNT + (excludeIds?.length ?? 0), MAX_SEARCH_LIMIT),
  });
  const allowed = excludeIds ? users.filter(({ id }) => !excludeIds.includes(id)) : users;

  useEffect(() => {
    if (value === null) setSelected(null);
  }, [value]);

  function select(user: PickerUser | null) {
    setSelected(user);
    onChange?.(user?.id ?? null);
  }

  return (
    <UserPicker
      label={label}
      name={name}
      selected={selected}
      users={query.trim() === "" ? allowed.slice(0, SUGGESTION_COUNT) : allowed}
      status={status}
      onQueryChange={setQuery}
      onChange={select}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
}
