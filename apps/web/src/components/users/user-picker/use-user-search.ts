import { useEffect, useState } from "react";
import type { PickerUser, UserSearchStatus } from "./user-picker";

type Options = {
  minQueryLength?: number;
  debounceMs?: number;
};

type Search = { status: UserSearchStatus; users: PickerUser[] };

const searchUrl = (endpoint: string, name: string) =>
  `${endpoint}${endpoint.includes("?") ? "&" : "?"}${new URLSearchParams({ name })}`;

export function useUserSearch(
  endpoint: string,
  query: string,
  { minQueryLength = 2, debounceMs = 300 }: Options = {},
): Search {
  const [search, setSearch] = useState<Search>({ status: "idle", users: [] });
  const name = query.trim();
  const tooShort = name.length < minQueryLength;

  useEffect(() => {
    if (tooShort) {
      setSearch({ status: "idle", users: [] });
      return;
    }

    const controller = new AbortController();
    setSearch({ status: "loading", users: [] });
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(searchUrl(endpoint, name), { signal: controller.signal });
        if (!res.ok) throw new Error(`API responded with ${res.status}`);
        const data: { users: PickerUser[] } = await res.json();
        if (controller.signal.aborted) return;
        setSearch({ status: "success", users: data.users });
      } catch {
        if (!controller.signal.aborted) setSearch({ status: "error", users: [] });
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [endpoint, name, tooShort, debounceMs]);

  return search;
}
