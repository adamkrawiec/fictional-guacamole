import { afterEach, describe, expect, it, vi } from "vitest";
import { completeTodo, createTodo, getTodoSummary, listTodos } from "./todos";

const stubFetch = (response: Response) => {
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const page = { todos: [], pagination: { page: 1, pageSize: 10, totalCount: 0, pageCount: 1 } };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("listTodos", () => {
  it("requests the page with every filter that is set", async () => {
    const fetchMock = stubFetch(Response.json(page));

    await expect(
      listTodos("/api/todos", { page: 2, title: "dog", status: "overdue", ownerId: "u1" }),
    ).resolves.toEqual(page);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/todos?page=2&title=dog&status=overdue&ownerId=u1",
      expect.anything(),
    );
  });

  it("leaves out the filters that aren't set", async () => {
    const fetchMock = stubFetch(Response.json(page));

    await listTodos("/api/todos/my", { page: 1, title: "", ownerId: null });

    expect(fetchMock).toHaveBeenCalledWith("/api/todos/my?page=1", expect.anything());
  });
});

describe("getTodoSummary", () => {
  it("requests the summary for the filters and maps it", async () => {
    const fetchMock = stubFetch(
      Response.json({ summary: { completed: 1, overdue: 2, total: 4, percentage: 25 } }),
    );

    await expect(
      getTodoSummary("/api/todos/summary", { title: "dog", ownerId: "u1" }),
    ).resolves.toEqual({ completed: 1, overdue: 2, total: 4, percentage: 25 });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/todos/summary?title=dog&ownerId=u1",
      expect.anything(),
    );
  });

  it("requests the plain endpoint without filters", async () => {
    const fetchMock = stubFetch(Response.json({}));

    await expect(getTodoSummary("/api/todos/summary", {})).resolves.toEqual({
      completed: 0,
      overdue: 0,
      total: 0,
      percentage: 0,
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/todos/summary", expect.anything());
  });
});

describe("createTodo", () => {
  it("POSTs the values and returns the created todo, leaving out an empty startsAt", async () => {
    const todo = { id: 7, title: "Plan the trip" };
    const fetchMock = stubFetch(Response.json({ todo }, { status: 201 }));
    const values = { title: "Plan the trip", startsAt: "", deadline: "2026-12-24", ownerId: null };

    await expect(createTodo("/api/todos", values)).resolves.toEqual(todo);
    expect(fetchMock).toHaveBeenCalledWith("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Plan the trip", deadline: "2026-12-24", ownerId: null }),
    });
  });

  it("sends the startsAt that was picked", async () => {
    const fetchMock = stubFetch(Response.json({ todo: {} }, { status: 201 }));

    await createTodo("/api/todos", {
      title: "x",
      startsAt: "2026-12-20",
      deadline: "2026-12-24",
      ownerId: null,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/todos",
      expect.objectContaining({
        body: JSON.stringify({
          title: "x",
          deadline: "2026-12-24",
          ownerId: null,
          startsAt: "2026-12-20",
        }),
      }),
    );
  });
});

describe("completeTodo", () => {
  it("PUTs to the path the API gave", async () => {
    const fetchMock = stubFetch(Response.json({ todo: {} }));

    await completeTodo("/api/todos/1/complete");

    expect(fetchMock).toHaveBeenCalledWith("/api/todos/1/complete", { method: "PUT" });
  });
});
