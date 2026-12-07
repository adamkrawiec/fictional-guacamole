import { useEffect, useRef, useState } from "react";
import { useUserSearch } from "./use-user-search";
import { type PickerUser, UserPicker } from "./user-picker";

type Props = {
  label: string;
  name?: string;
  endpoint?: string;
  lookupEndpoint?: string;
  value?: string | null;
  onChange?: (userId: string | null) => void;
  minQueryLength?: number;
  debounceMs?: number;
};

export function UserSelect({
  label,
  name,
  endpoint = "/api/users",
  lookupEndpoint = "/api/users",
  value,
  onChange,
  minQueryLength,
  debounceMs,
}: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<PickerUser | null>(null);
  const known = useRef(new Map<string, PickerUser>());
  const { status, users } = useUserSearch(endpoint, query, { minQueryLength, debounceMs });
  const controlled = value !== undefined;

  useEffect(() => {
    if (!controlled) return;
    if (value === null) {
      setSelected(null);
      return;
    }

    const cached = known.current.get(value);
    if (cached) {
      setSelected(cached);
      return;
    }

    setSelected({ id: value, name: "", email: "" });
    const controller = new AbortController();
    fetch(`${lookupEndpoint}/${encodeURIComponent(value)}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const data: { user: PickerUser } = await res.json();
        if (controller.signal.aborted) return;
        known.current.set(data.user.id, data.user);
        setSelected(data.user);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [controlled, value, lookupEndpoint]);

  function select(user: PickerUser | null) {
    if (user) known.current.set(user.id, user);
    if (!controlled) setSelected(user);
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
