import { useCallback, useEffect, useRef, useState } from "react";
import { type TodoSummary, toTodoSummary } from "../todo-summary-dto";

export type TodosSummaryState =
  | { status: "loading" }
  | { status: "success"; summary: TodoSummary }
  | { status: "error"; error: string };

type Options = {
  endpoint?: string;
  title?: string;
  ownerId?: string | null;
};

type Query = { title: string; ownerId?: string | null };

const queryString = ({ title, ownerId }: Query) => {
  if (!title && !ownerId) return "";

  const params = new URLSearchParams();
  if (title) params.set("title", title);
  if (ownerId) params.set("ownerId", ownerId);
  return `?${params.toString()}`;
};

export function useTodosSummary({
  endpoint = "/api/todos/summary",
  title = "",
  ownerId,
}: Options = {}) {
  const [state, setState] = useState<TodosSummaryState>({ status: "loading" });
  const current = useRef<AbortController | null>(null);
  const titleRef = useRef(title);
  const ownerIdRef = useRef(ownerId);

  const load = useCallback(async () => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;

    try {
      const res = await fetch(
        `${endpoint}${queryString({ title: titleRef.current, ownerId: ownerIdRef.current })}`,
        {
          signal: controller.signal,
        },
      );
      if (!res.ok) throw new Error(`API responded with ${res.status}`);
      const summary = toTodoSummary(await res.json());
      if (!controller.signal.aborted) setState({ status: "success", summary });
    } catch (err: unknown) {
      if (controller.signal.aborted) return;
      setState({ status: "error", error: err instanceof Error ? err.message : "Unknown error" });
    }
  }, [endpoint]);

  useEffect(() => {
    titleRef.current = title;
    ownerIdRef.current = ownerId;
    load();
    return () => current.current?.abort();
  }, [title, ownerId, load]);

  return { state, reload: load };
}
