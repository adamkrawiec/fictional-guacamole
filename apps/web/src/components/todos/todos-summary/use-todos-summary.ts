import { useCallback, useEffect, useRef, useState } from "react";
import type { TodoSummary } from "../../../api/todo-summary-dto";
import { getTodoSummary } from "../../../api/todos";

export type TodosSummaryState =
  | { status: "loading" }
  | { status: "success"; summary: TodoSummary }
  | { status: "error"; error: string };

type Options = {
  endpoint?: string;
  title?: string;
  ownerId?: string | null;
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
      const summary = await getTodoSummary(
        endpoint,
        { title: titleRef.current, ownerId: ownerIdRef.current },
        controller.signal,
      );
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
