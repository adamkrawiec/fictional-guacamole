import { describe, expect, it } from "vitest";
import { markAsCompletedPath, todoStatus, toTodoDto, toTodoDtos } from "./todo.dto";

const todo = (overrides: Partial<Parameters<typeof toTodoDto>[0]> = {}) => ({
  id: 1,
  title: "Buy groceries",
  done: false,
  userId: "u1",
  assignerId: "u2",
  createdAt: new Date("2026-11-01T10:00:00.000Z"),
  updatedAt: new Date("2026-11-01T10:00:00.000Z"),
  deadline: new Date("2026-12-01T12:00:00.000Z"),
  completedAt: new Date("2026-11-20T08:00:00.000Z"),
  user: { id: "u1", name: "Ada", email: "ada@example.com" },
  assigner: { id: "u2", name: "Alan", email: "alan@example.com" },
  ...overrides,
});

describe("toTodoDto", () => {
  it("returns the title, dates as ISO strings and the owner and assigner as id and name", () => {
    expect(toTodoDto(todo())).toEqual({
      id: 1,
      title: "Buy groceries",
      status: "completed",
      deadline: "2026-12-01T12:00:00.000Z",
      completedAt: "2026-11-20T08:00:00.000Z",
      createdAt: "2026-11-01T10:00:00.000Z",
      owner: { id: "u1", name: "Ada" },
      assigner: { id: "u2", name: "Alan" },
      refs: {},
    });
  });

  it("leaves internal fields out", () => {
    const dto = toTodoDto(todo());

    for (const key of ["done", "userId", "assignerId", "updatedAt", "user"]) {
      expect(dto).not.toHaveProperty(key);
    }
    expect(dto.owner).not.toHaveProperty("email");
    expect(dto.assigner).not.toHaveProperty("email");
  });

  it("uses null for a missing completedAt and assigner", () => {
    expect(toTodoDto(todo({ completedAt: null, assigner: null }))).toMatchObject({
      completedAt: null,
      assigner: null,
    });
  });

  it("adds the status", () => {
    const now = new Date("2026-12-01T00:00:00.000Z");

    expect(toTodoDto(todo({ completedAt: null }), now).status).toBe("todo");
    expect(
      toTodoDto(todo({ completedAt: null, deadline: new Date("2026-11-30") }), now).status,
    ).toBe("overdue");
  });

  it("links to markAsCompleted only while the todo isn't completed", () => {
    expect(toTodoDto(todo({ completedAt: null })).refs).toEqual({
      markAsCompleted: "/api/todos/1/complete",
    });
    expect(toTodoDto(todo()).refs).toEqual({});
  });

  it("builds the markAsCompleted path from the id", () => {
    expect(markAsCompletedPath(42)).toBe("/api/todos/42/complete");
  });

  it("maps a list", () => {
    expect(toTodoDtos([todo({ id: 1 }), todo({ id: 2 })]).map((dto) => dto.id)).toEqual([1, 2]);
  });
});

describe("todoStatus", () => {
  const now = new Date("2026-12-01T12:00:00.000Z");
  const before = new Date("2026-12-01T11:59:59.999Z");
  const after = new Date("2026-12-01T12:00:00.001Z");

  it("is completed when completedAt is set, even past the deadline", () => {
    expect(todoStatus({ completedAt: before, deadline: before }, now)).toBe("completed");
  });

  it("is overdue when not completed and the deadline has passed", () => {
    expect(todoStatus({ completedAt: null, deadline: before }, now)).toBe("overdue");
  });

  it("is todo when the deadline is still ahead or exactly now", () => {
    expect(todoStatus({ completedAt: null, deadline: after }, now)).toBe("todo");
    expect(todoStatus({ completedAt: null, deadline: now }, now)).toBe("todo");
  });
});
