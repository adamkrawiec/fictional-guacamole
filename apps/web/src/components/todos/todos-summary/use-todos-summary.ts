import { useCallback, useEffect, useRef, useState } from "react";
import { withQuery } from "../../../api/with-query";
import { type TodoSummary, toTodoSummary } from "../todo-summary-dto";

export type TodosSummaryState =
  | { status: "loading" }
  | { status: "success"; summary: TodoSummary }
  | { status: "error"; error: string };

type Options = {
  endpoint?: string;
  title?: string;
  ownerId?: string | null; // do I need | null if attr has ?
};

export function useTodosSummary({
  endpoint = "/api/todos/summary",
  title = "",
  ownerId = "",
}: Options = {}) {
  const [state, setState] = useState<TodosSummaryState>({ status: "loading" });
  const current = useRef<AbortController | null>(null);
  const titleRef = useRef(title);
  const ownerRef = useRef(ownerId);

  const load = useCallback(async () => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;

    try {
      const res = await fetch(
        withQuery(endpoint, { title: titleRef.current, ownerId: ownerRef.current }),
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
    ownerRef.current = ownerId;
    load();
    return () => current.current?.abort();
  }, [title, ownerId, load]);

  return { state, reload: load };
}
