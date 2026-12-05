import { useEffect, useState } from "react";
import { useUserSearch } from "./use-user-search";
import { type PickerUser, UserPicker } from "./user-picker";

type Props = {
  label: string;
  name?: string;
  endpoint?: string;
  value?: string | null;
  onChange?: (userId: string | null) => void;
  minQueryLength?: number;
  debounceMs?: number;
};

export function UserSelect({
  label,
  name,
  endpoint = "/api/users",
  value,
  onChange,
  minQueryLength,
  debounceMs,
}: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<PickerUser | null>(null);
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
      users={users}
      status={status}
      onQueryChange={setQuery}
      onChange={select}
    />
  );
}
