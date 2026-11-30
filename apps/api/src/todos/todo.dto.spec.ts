import { describe, expect, it } from "vitest";
import { toTodoDto, toTodoDtos } from "./todo.dto";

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
      deadline: "2026-12-01T12:00:00.000Z",
      completedAt: "2026-11-20T08:00:00.000Z",
      createdAt: "2026-11-01T10:00:00.000Z",
      owner: { id: "u1", name: "Ada" },
      assigner: { id: "u2", name: "Alan" },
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

  it("uses null for a missing deadline, completedAt and assigner", () => {
    expect(toTodoDto(todo({ deadline: null, completedAt: null, assigner: null }))).toMatchObject({
      deadline: null,
      completedAt: null,
      assigner: null,
    });
  });

  it("maps a list", () => {
    expect(toTodoDtos([todo({ id: 1 }), todo({ id: 2 })]).map((dto) => dto.id)).toEqual([1, 2]);
  });
});
