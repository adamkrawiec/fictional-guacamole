import { useEffect, useState } from "react";
import { searchUsers } from "../../../api/users";
import type { PickerUser, UserSearchStatus } from "./user-picker";

type Options = {
  minQueryLength?: number;
  debounceMs?: number;
};

type Search = { status: UserSearchStatus; users: PickerUser[] };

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
        const users = await searchUsers(endpoint, name, controller.signal);
        if (controller.signal.aborted) return;
        setSearch({ status: "success", users });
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
