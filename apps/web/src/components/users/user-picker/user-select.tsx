import { useEffect, useState } from "react";
import { useUserSearch } from "./use-user-search";
import { type PickerUser, type SelectedUser, UserPicker } from "./user-picker";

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
  const { status, users } = useUserSearch(endpoint, query, { minQueryLength, debounceMs });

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
      users={excludeIds ? users.filter(({ id }) => !excludeIds.includes(id)) : users}
      status={status}
      onQueryChange={setQuery}
      onChange={select}
    />
  );
}
