import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TodoDto } from "../todo-dto";
import { TodosOverview } from "./todos-overview";

const openTodo: TodoDto = {
  id: 1,
  title: "Buy groceries",
  status: "todo",
  availableActions: { completePath: "/api/todos/1/complete" },
  deadline: "2099-12-01T00:00:00.000Z",
  completedAt: null,
  createdAt: "2026-11-01T10:00:00.000Z",
  owner: { id: "u1", name: "Ada" },
  assigner: null,
};

const listBody = (todos: TodoDto[]) => ({
  todos,
  pagination: { page: 1, pageSize: 10, totalCount: todos.length, pageCount: 1 },
});

const summaryRegion = () => screen.getByRole("region", { name: "Todos summary" });
const tileValue = (label: string) =>
  within(within(summaryRegion()).getByText(label).parentElement as HTMLElement).getByRole(
    "definition",
  );

type Api = {
  summaries: unknown[];
  completeStatus?: number;
};

function mockApi({ summaries, completeStatus = 200 }: Api) {
  let summaryCalls = 0;
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/todos/summary") {
      const body = summaries[Math.min(summaryCalls, summaries.length - 1)];
      summaryCalls++;
      return Response.json(body);
    }
    if (url === "/api/todos/1/complete" && init?.method === "PUT") {
      return completeStatus === 200
        ? Response.json({ todo: { ...openTodo, status: "completed" } })
        : Response.json({ error: "Nope" }, { status: completeStatus });
    }
    if (url === "/api/todos" && init?.method === "POST") {
      return Response.json({ todo: { ...openTodo, id: 2 } }, { status: 201 });
    }
    return Response.json(listBody([openTodo]));
  });
  vi.stubGlobal("fetch", fetchMock);
  return {
    fetchMock,
    summaryCalls: () => fetchMock.mock.calls.filter(([url]) => url === "/api/todos/summary").length,
  };
}

const before = { summary: { completed: 0, overdue: 0, total: 1, percentage: 0 } };
const after = { summary: { completed: 1, overdue: 0, total: 1, percentage: 100 } };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TodosOverview", () => {
  it("shows the summary from /api/todos/summary above the todos list", async () => {
    mockApi({ summaries: [before] });

    render(<TodosOverview />);

    expect(screen.getByText("Loading summary…")).toBeInTheDocument();
    await waitFor(() => expect(tileValue("Total")).toHaveTextContent("1"));
    const list = await screen.findByRole("table");
    expect(
      summaryRegion().compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("refreshes the tiles after a todo is completed, keeping the old ones meanwhile", async () => {
    const { summaryCalls } = mockApi({ summaries: [before, after] });
    const user = userEvent.setup();
    render(<TodosOverview />);
    await waitFor(() => expect(tileValue("Completion")).toHaveTextContent("0%"));

    await user.click(
      await screen.findByRole("button", { name: /Mark "Buy groceries" as completed/ }),
    );

    await waitFor(() => expect(tileValue("Completion")).toHaveTextContent("100%"));
    expect(tileValue("Completed")).toHaveTextContent("1");
    expect(summaryCalls()).toBe(2);
    expect(screen.queryByText("Loading summary…")).not.toBeInTheDocument();
  });

  it("refreshes the tiles after a todo is added", async () => {
    const { summaryCalls } = mockApi({ summaries: [before, after] });
    const user = userEvent.setup();
    render(<TodosOverview />);
    await screen.findByRole("table");

    await user.type(screen.getByLabelText("Title"), "Plan the trip");
    fireEvent.change(screen.getByLabelText("Deadline"), { target: { value: "2026-12-24" } });
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    await waitFor(() => expect(summaryCalls()).toBe(2));
  });

  it("doesn't refresh the tiles when completing fails", async () => {
    const { summaryCalls } = mockApi({ summaries: [before, after], completeStatus: 403 });
    const user = userEvent.setup();
    render(<TodosOverview />);
    await waitFor(() => expect(tileValue("Completion")).toHaveTextContent("0%"));

    await user.click(
      await screen.findByRole("button", { name: /Mark "Buy groceries" as completed/ }),
    );

    expect(await screen.findByText(/Could not complete "Buy groceries"/)).toBeInTheDocument();
    expect(summaryCalls()).toBe(1);
  });

  it("shows an error when the summary request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url === "/api/todos/summary"
          ? new Response(null, { status: 403 })
          : Response.json(listBody([openTodo])),
      ),
    );

    render(<TodosOverview />);

    expect(await within(summaryRegion()).findByRole("alert")).toHaveTextContent(
      "Could not load the summary: API responded with 403",
    );
  });

  it.each([
    ["an empty summary", { summary: {} }],
    ["no summary at all", { todos: [] }],
    ["an empty body", null],
  ])("shows 0 for every count on %s", async (_case, body) => {
    mockApi({ summaries: [body] });

    render(<TodosOverview />);

    await waitFor(() => expect(tileValue("Completion")).toHaveTextContent("0%"));
    for (const label of ["Total", "Completed", "Overdue"]) {
      expect(tileValue(label)).toHaveTextContent("0");
    }
  });

  it("shows 0 only for the counts that are missing", async () => {
    mockApi({ summaries: [{ summary: { total: 5 } }] });

    render(<TodosOverview />);

    await waitFor(() => expect(tileValue("Total")).toHaveTextContent("5"));
    expect(tileValue("Completed")).toHaveTextContent("0");
    expect(tileValue("Completion")).toHaveTextContent("0%");
  });
});
