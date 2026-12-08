import { useCallback, useEffect, useRef, useState } from "react";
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

const summaryUrl = (endpoint: string, title: string) =>
  title
    ? `${endpoint}${endpoint.includes("?") ? "&" : "?"}${new URLSearchParams({ title })}`
    : endpoint;

export function useTodosSummary({ endpoint = "/api/todos/summary", title = "" }: Options = {}) {
  const [state, setState] = useState<TodosSummaryState>({ status: "loading" });
  const current = useRef<AbortController | null>(null);
  const titleRef = useRef(title);

  const load = useCallback(async () => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;

    try {
      const res = await fetch(summaryUrl(endpoint, titleRef.current), {
        signal: controller.signal,
      });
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
    load();
    return () => current.current?.abort();
  }, [title, load]);

  return { state, reload: load };
}
