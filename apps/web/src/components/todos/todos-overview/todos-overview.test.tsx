import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TodoDto } from "../todo-dto";
import { TodosOverview } from "./todos-overview";

const titleFilter = () =>
  within(screen.getByRole("form", { name: "Filter todos" })).getByLabelText("Title");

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
  within(summaryRegion()).getByText(label).nextElementSibling as HTMLElement;

type Api = {
  summaries: unknown[];
  completeStatus?: number;
};

const todoCompleteMock = (completeStatus: number) => {
  return completeStatus === 200
    ? Response.json({ todo: { ...openTodo, status: "completed" } })
    : Response.json({ error: "Nope" }, { status: completeStatus });
};

const todoSummaryMock = (summaryCalls: number, summaries: unknown[]) => {
  const body = summaries[Math.min(summaryCalls, summaries.length - 1)];
  return Response.json(body);
};
function mockApi({ summaries, completeStatus = 200 }: Api) {
  let summaryCalls = 0;
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/todos/summary") {
      const response = todoSummaryMock(summaryCalls, summaries);
      summaryCalls++;
      return response;
    }
    if (url === "/api/todos/1/complete" && init?.method === "PUT") {
      return todoCompleteMock(completeStatus);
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

    await user.type(
      within(screen.getByRole("form", { name: "Add a todo" })).getByLabelText("Title"),
      "Plan the trip",
    );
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

  describe("with the title filter", () => {
    const dogTodo: TodoDto = { ...openTodo, id: 7, title: "Walk the dog" };
    const summaries: Record<string, unknown> = {
      "": { summary: { completed: 1, overdue: 0, total: 9, percentage: 11 } },
      dog: { summary: { completed: 0, overdue: 0, total: 1, percentage: 0 } },
    };

    function mockFilteredApi() {
      const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
        const { pathname, searchParams } = new URL(url, "http://localhost");
        const title = searchParams.get("title") ?? "";
        if (pathname === "/api/todos/summary") return Response.json(summaries[title]);
        if (pathname === "/api/todos/7/complete" && init?.method === "PUT") {
          return Response.json({ todo: { ...dogTodo, status: "completed" } });
        }
        const page = Number(searchParams.get("page") ?? "1");
        const todos = title
          ? [{ ...dogTodo, availableActions: { completePath: "/api/todos/7/complete" } }]
          : [openTodo];
        return Response.json({
          todos,
          pagination: { page, pageSize: 10, totalCount: 11, pageCount: title ? 1 : 2 },
        });
      });
      vi.stubGlobal("fetch", fetchMock);
      return {
        summaryUrls: () =>
          fetchMock.mock.calls
            .map(([url]) => url)
            .filter((url) => url.startsWith("/api/todos/summary")),
      };
    }

    async function searchFor(user: ReturnType<typeof userEvent.setup>, phrase: string) {
      const input = titleFilter();
      await user.clear(input);
      if (phrase) await user.type(input, phrase);
      await user.click(screen.getByRole("button", { name: "Search" }));
    }

    it("shows the summary of the matching todos after a search", async () => {
      const { summaryUrls } = mockFilteredApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("9"));

      await searchFor(user, "dog");

      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("1"));
      expect(summaryUrls()).toEqual(["/api/todos/summary", "/api/todos/summary?title=dog"]);
    });

    it("shows the overall summary again when the search is cleared", async () => {
      const { summaryUrls } = mockFilteredApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await searchFor(user, "dog");
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("1"));

      await searchFor(user, "");

      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("9"));
      expect(summaryUrls().at(-1)).toBe("/api/todos/summary");
    });

    it("doesn't refetch the summary when changing page", async () => {
      const { summaryUrls } = mockFilteredApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("9"));

      await user.click(await screen.findByRole("button", { name: "Next" }));
      await screen.findByText("Page 2 of 2");

      expect(summaryUrls()).toEqual(["/api/todos/summary"]);
    });

    it("refreshes the tiles for the current filter after a todo is completed", async () => {
      const { summaryUrls } = mockFilteredApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await searchFor(user, "dog");
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("1"));

      await user.click(
        await screen.findByRole("button", { name: /Mark "Walk the dog" as completed/ }),
      );

      await waitFor(() => expect(summaryUrls()).toHaveLength(3));
      expect(summaryUrls().at(-1)).toBe("/api/todos/summary?title=dog");
    });
  });

  describe("with slow requests", () => {
    const dogTodo: TodoDto = {
      ...openTodo,
      id: 7,
      title: "Walk the dog",
      availableActions: { completePath: "/api/todos/7/complete" },
    };
    const totals: Record<string, number> = { "": 9, dog: 1, cat: 2 };
    const summaryFor = (title: string) => ({
      summary: { completed: 0, overdue: 0, total: totals[title], percentage: 0 },
    });

    type Held = { title: string; signal: AbortSignal; answer: () => void };

    function mockSlowApi({ hold = [] as string[], holdComplete = false } = {}) {
      const heldSummaries: Held[] = [];
      let answerComplete: () => void = () => {};
      const summaryUrls: string[] = [];
      vi.stubGlobal(
        "fetch",
        vi.fn((url: string, init?: RequestInit) => {
          const { pathname, searchParams } = new URL(url, "http://localhost");
          const title = searchParams.get("title") ?? "";
          if (pathname === "/api/todos/summary") {
            summaryUrls.push(url);
            const response = () => Response.json(summaryFor(title));
            if (!hold.includes(title)) return Promise.resolve(response());
            return new Promise<Response>((resolve) => {
              heldSummaries.push({
                title,
                signal: init?.signal as AbortSignal,
                answer: () => resolve(response()),
              });
            });
          }
          if (pathname === "/api/todos/7/complete" && init?.method === "PUT") {
            const response = () => Response.json({ todo: { ...dogTodo, status: "completed" } });
            if (!holdComplete) return Promise.resolve(response());
            return new Promise<Response>((resolve) => {
              answerComplete = () => resolve(response());
            });
          }
          if (pathname === "/api/todos" && init?.method === "POST") {
            return Promise.resolve(Response.json({ todo: { ...dogTodo, id: 8 } }, { status: 201 }));
          }
          return Promise.resolve(Response.json(listBody(title ? [dogTodo] : [openTodo])));
        }),
      );
      return { heldSummaries, summaryUrls, answerComplete: () => answerComplete() };
    }

    async function searchFor(user: ReturnType<typeof userEvent.setup>, phrase: string) {
      const input = titleFilter();
      await user.clear(input);
      if (phrase) await user.type(input, phrase);
      await user.click(screen.getByRole("button", { name: "Search" }));
    }

    it("refreshes for the latest search when a slow completion finishes after the search changed", async () => {
      const api = mockSlowApi({ holdComplete: true });
      const user = userEvent.setup();
      render(<TodosOverview />);
      await searchFor(user, "dog");
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("1"));

      await user.click(
        await screen.findByRole("button", { name: /Mark "Walk the dog" as completed/ }),
      );
      await searchFor(user, "cat");
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("2"));
      api.answerComplete();

      await waitFor(() => expect(api.summaryUrls).toHaveLength(4));
      expect(api.summaryUrls.at(-1)).toBe("/api/todos/summary?title=cat");
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("2"));
    });

    it("keeps the current tiles until the filtered summary arrives", async () => {
      const api = mockSlowApi({ hold: ["dog"] });
      const user = userEvent.setup();
      render(<TodosOverview />);
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("9"));

      await searchFor(user, "dog");
      await waitFor(() => expect(api.heldSummaries).toHaveLength(1));

      expect(tileValue("Total")).toHaveTextContent("9");
      expect(screen.queryByText("Loading summary…")).not.toBeInTheDocument();
      api.heldSummaries[0].answer();
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("1"));
    });

    it("cancels an older summary request when the search changes again, and ignores its late answer", async () => {
      const api = mockSlowApi({ hold: ["dog"] });
      const user = userEvent.setup();
      render(<TodosOverview />);
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("9"));

      await searchFor(user, "dog");
      await waitFor(() => expect(api.heldSummaries).toHaveLength(1));
      await searchFor(user, "cat");
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("2"));

      expect(api.heldSummaries[0].signal.aborted).toBe(true);
      api.heldSummaries[0].answer();
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(tileValue("Total")).toHaveTextContent("2");
    });

    it("refreshes the tiles for the current filter after a todo is added", async () => {
      const api = mockSlowApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await searchFor(user, "dog");
      await waitFor(() => expect(tileValue("Total")).toHaveTextContent("1"));

      await user.type(
        within(screen.getByRole("form", { name: "Add a todo" })).getByLabelText("Title"),
        "Feed the dog",
      );
      fireEvent.change(screen.getByLabelText("Deadline"), { target: { value: "2026-12-24" } });
      await user.click(screen.getByRole("button", { name: "Add todo" }));

      await waitFor(() => expect(api.summaryUrls).toHaveLength(3));
      expect(api.summaryUrls.at(-1)).toBe("/api/todos/summary?title=dog");
    });
  });

  describe("filtering by tile", () => {
    const completedTodo: TodoDto = {
      ...openTodo,
      id: 2,
      title: "Done thing",
      status: "completed",
      availableActions: {},
    };
    const overdueTodo: TodoDto = { ...openTodo, id: 3, title: "Late thing", status: "overdue" };

    function mockStatusApi() {
      const urls: string[] = [];
      vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string) => {
          urls.push(url);
          const { pathname, searchParams } = new URL(url, "http://localhost");
          if (pathname === "/api/todos/summary") {
            return Response.json({
              summary: { completed: 1, overdue: 1, total: 3, percentage: 33 },
            });
          }
          const status = searchParams.get("status");
          const page = Number(searchParams.get("page") ?? "1");
          const todos =
            status === "completed"
              ? [completedTodo]
              : status === "overdue"
                ? [overdueTodo]
                : [openTodo, completedTodo, overdueTodo];
          return Response.json({
            todos,
            pagination: { page, pageSize: 10, totalCount: todos.length, pageCount: status ? 1 : 2 },
          });
        }),
      );
      return {
        listUrls: () => urls.filter((url) => url.startsWith("/api/todos?")),
        summaryUrls: () => urls.filter((url) => url.startsWith("/api/todos/summary")),
      };
    }

    const tileButton = (label: RegExp) =>
      within(screen.getByRole("group", { name: "Filter todos by state" })).getByRole("button", {
        name: label,
      });

    it("shows only completed todos after clicking Completed, from page 1", async () => {
      const api = mockStatusApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await screen.findByRole("cell", { name: "Buy groceries" });
      await user.click(screen.getByRole("button", { name: "Next" }));
      await waitFor(() => expect(api.listUrls().at(-1)).toBe("/api/todos?page=2"));

      await user.click(tileButton(/Completed/));

      expect(await screen.findByRole("cell", { name: "Done thing" })).toBeInTheDocument();
      expect(screen.queryByRole("cell", { name: "Buy groceries" })).not.toBeInTheDocument();
      expect(api.listUrls().at(-1)).toBe("/api/todos?page=1&status=completed");
      expect(tileButton(/Completed/)).toHaveAttribute("aria-pressed", "true");
    });

    it("shows only overdue todos after clicking Overdue", async () => {
      const api = mockStatusApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await screen.findByRole("cell", { name: "Buy groceries" });

      await user.click(tileButton(/Overdue/));

      expect(await screen.findByRole("cell", { name: "Late thing" })).toBeInTheDocument();
      expect(screen.queryByRole("cell", { name: "Done thing" })).not.toBeInTheDocument();
      expect(api.listUrls().at(-1)).toBe("/api/todos?page=1&status=overdue");
    });

    it("shows every todo again after clicking Total", async () => {
      const api = mockStatusApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await screen.findByRole("cell", { name: "Buy groceries" });
      await user.click(tileButton(/Overdue/));
      await screen.findByRole("cell", { name: "Late thing" });

      await user.click(tileButton(/Total/));

      expect(await screen.findByRole("cell", { name: "Buy groceries" })).toBeInTheDocument();
      expect(api.listUrls().at(-1)).toBe("/api/todos?page=1");
      expect(tileButton(/Total/)).toHaveAttribute("aria-pressed", "true");
    });

    it("keeps the title filter when picking a state, and keeps the tiles' numbers", async () => {
      const api = mockStatusApi();
      const user = userEvent.setup();
      render(<TodosOverview />);
      await screen.findByRole("cell", { name: "Buy groceries" });
      await user.type(titleFilter(), "thing");
      await user.click(screen.getByRole("button", { name: "Search" }));
      await waitFor(() => expect(api.listUrls().at(-1)).toBe("/api/todos?page=1&title=thing"));

      await user.click(tileButton(/Completed/));

      await waitFor(() =>
        expect(api.listUrls().at(-1)).toBe("/api/todos?page=1&title=thing&status=completed"),
      );
      expect(api.summaryUrls().every((url) => !url.includes("status="))).toBe(true);
      expect(tileValue("Total")).toHaveTextContent("3");
    });

    it("says when no todos have the picked state", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string) =>
          url.startsWith("/api/todos/summary")
            ? Response.json({ summary: { completed: 0, overdue: 0, total: 0, percentage: 0 } })
            : Response.json(listBody([])),
        ),
      );
      const user = userEvent.setup();
      render(<TodosOverview />);
      await screen.findByText("No todos yet.");

      await user.click(tileButton(/Overdue/));

      expect(await screen.findByText("No overdue todos.")).toBeInTheDocument();
    });
  });
});
