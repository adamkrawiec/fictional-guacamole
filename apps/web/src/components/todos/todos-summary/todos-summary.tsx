import { useEffect, useState } from "react";
import { ErrorAlert } from "../../alert/error-alert";
import { SummaryTiles, type TodoSummary } from "./summary-tiles";

type State =
  | { status: "loading" }
  | { status: "success"; summary: TodoSummary }
  | { status: "error"; error: string };

type Props = {
  endpoint?: string;
};

export function TodosSummary({ endpoint = "/api/todos/summary" }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    fetch(endpoint, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`API responded with ${res.status}`);
        const data: { summary?: TodoSummary } | null = await res.json();
        if (!data?.summary) throw new Error("unexpected response from the API");
        setState({ status: "success", summary: data.summary });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          error: err instanceof Error ? err.message : "Unknown error",
        });
      });

    return () => controller.abort();
  }, [endpoint]);

  return (
    <section aria-label="Todos summary" className="mb-6">
      {state.status === "loading" && (
        <p className="animate-pulse text-slate-500 dark:text-slate-400">Loading summary…</p>
      )}
      {state.status === "error" && (
        <ErrorAlert>Could not load the summary: {state.error}</ErrorAlert>
      )}
      {state.status === "success" && <SummaryTiles summary={state.summary} />}
    </section>
  );
}
