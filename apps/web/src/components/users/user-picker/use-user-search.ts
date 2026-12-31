import { useEffect, useState } from "react";
import { searchUsers } from "../../../api/users";
import type { PickerUser, UserSearchStatus } from "./user-picker";

type Options = {
  minQueryLength?: number;
  debounceMs?: number;
  enabled?: boolean;
  limit?: number;
};

type Search = { status: UserSearchStatus; users: PickerUser[] };

export function useUserSearch(
  endpoint: string,
  query: string,
  { minQueryLength = 2, debounceMs = 300, enabled = false, limit }: Options = {},
): Search {
  const [search, setSearch] = useState<Search>({ status: "idle", users: [] });
  const name = query.trim();
  const browsing = enabled && name === "";
  const idle = !browsing && name.length < minQueryLength;
  const take = browsing ? limit : undefined;
  const delay = browsing ? 0 : debounceMs;

  useEffect(() => {
    if (idle) {
      setSearch({ status: "idle", users: [] });
      return;
    }

    const controller = new AbortController();
    setSearch({ status: "loading", users: [] });
    const timer = setTimeout(async () => {
      try {
        const users = await searchUsers(endpoint, name, controller.signal, take);
        if (controller.signal.aborted) return;
        setSearch({ status: "success", users });
      } catch {
        if (!controller.signal.aborted) setSearch({ status: "error", users: [] });
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [endpoint, name, idle, take, delay]);

  return search;
}
