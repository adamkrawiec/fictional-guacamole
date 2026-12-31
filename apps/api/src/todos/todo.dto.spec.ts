import { describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { completeTodoPath, todoPath, todoStatus, toTodoDto, toTodoDtos } from "./todo.dto";

const viewer = (id: string) => ({ id, role: "user" }) as AuthSession["user"];
const owner = viewer("u1");
const stranger = viewer("u3");

const todo = (overrides: Partial<Parameters<typeof toTodoDto>[0]> = {}) => ({
  id: 1,
  title: "Buy groceries",
  done: false,
  userId: "u1",
  assignerId: "u2",
  createdAt: new Date("2026-11-01T10:00:00.000Z"),
  updatedAt: new Date("2026-11-01T10:00:00.000Z"),
  startsAt: new Date("2026-11-25T00:00:00.000Z"),
  deadline: new Date("2026-12-01T12:00:00.000Z"),
  completedAt: new Date("2026-11-20T08:00:00.000Z"),
  user: { id: "u1", name: "Ada", email: "ada@example.com" },
  assigner: { id: "u2", name: "Alan", email: "alan@example.com" },
  ...overrides,
});

describe("toTodoDto", () => {
  it("returns the title, dates as ISO strings and the owner and assigner as id and name", async () => {
    expect(await toTodoDto(todo(), undefined)).toEqual({
      id: 1,
      title: "Buy groceries",
      status: "completed",
      startsAt: "2026-11-25T00:00:00.000Z",
      deadline: "2026-12-01T12:00:00.000Z",
      completedAt: "2026-11-20T08:00:00.000Z",
      createdAt: "2026-11-01T10:00:00.000Z",
      owner: { id: "u1", name: "Ada" },
      assigner: { id: "u2", name: "Alan" },
      availableActions: {},
    });
  });

  it("leaves internal fields out", async () => {
    const dto = await toTodoDto(todo(), owner);

    for (const key of ["done", "userId", "assignerId", "updatedAt", "user"]) {
      expect(dto).not.toHaveProperty(key);
    }
    expect(dto.owner).not.toHaveProperty("email");
    expect(dto.assigner).not.toHaveProperty("email");
  });

  it("uses null for a missing startsAt, completedAt and assigner", async () => {
    const dto = await toTodoDto(todo({ startsAt: null, completedAt: null, assigner: null }), owner);

    expect(dto).toMatchObject({
      startsAt: null,
      completedAt: null,
      assigner: null,
    });
  });

  it("adds the status", async () => {
    const now = new Date("2026-12-01T00:00:00.000Z");

    expect((await toTodoDto(todo({ completedAt: null }), owner, now)).status).toBe("todo");
    expect(
      (await toTodoDto(todo({ completedAt: null, deadline: new Date("2026-11-30") }), owner, now))
        .status,
    ).toBe("overdue");
    expect(
      (
        await toTodoDto(
          todo({ completedAt: null, startsAt: new Date("2026-12-01T06:00:00.000Z") }),
          owner,
          now,
        )
      ).status,
    ).toBe("scheduled");
  });

  it("offers the owner edit, complete and destroy while the todo isn't completed", async () => {
    expect((await toTodoDto(todo({ completedAt: null }), owner)).availableActions).toEqual({
      editPath: "/api/todos/1",
      completePath: "/api/todos/1/complete",
      destroyPath: "/api/todos/1",
    });
  });

  it("doesn't offer complete once the todo is completed", async () => {
    expect((await toTodoDto(todo(), owner)).availableActions).toEqual({
      editPath: "/api/todos/1",
      destroyPath: "/api/todos/1",
    });
  });

  it("offers nothing to someone else, or to a signed-out viewer", async () => {
    expect((await toTodoDto(todo({ completedAt: null }), stranger)).availableActions).toEqual({});
    expect((await toTodoDto(todo({ completedAt: null }), undefined)).availableActions).toEqual({});
  });

  it("builds the paths from the id", () => {
    expect(todoPath(42)).toBe("/api/todos/42");
    expect(completeTodoPath(42)).toBe("/api/todos/42/complete");
  });

  it("maps a list", async () => {
    const dtos = await toTodoDtos([todo({ id: 1 }), todo({ id: 2 })], owner);

    expect(dtos.map((dto) => dto.id)).toEqual([1, 2]);
  });
});

describe("todoStatus", () => {
  const now = new Date("2026-12-01T12:00:00.000Z");
  const before = new Date("2026-12-01T11:59:59.999Z");
  const after = new Date("2026-12-01T12:00:00.001Z");

  it("is completed when completedAt is set, even past the deadline", () => {
    expect(todoStatus({ startsAt: null, completedAt: before, deadline: before }, now)).toBe(
      "completed",
    );
  });

  it("is overdue when not completed and the deadline has passed", () => {
    expect(todoStatus({ startsAt: null, completedAt: null, deadline: before }, now)).toBe(
      "overdue",
    );
  });

  it("is todo when the deadline is still ahead or exactly now", () => {
    expect(todoStatus({ startsAt: null, completedAt: null, deadline: after }, now)).toBe("todo");
    expect(todoStatus({ startsAt: null, completedAt: null, deadline: now }, now)).toBe("todo");
  });

  describe("with a startsAt", () => {
    const deadline = new Date("2026-12-24T00:00:00.000Z");

    it("is scheduled while startsAt is still ahead", () => {
      expect(todoStatus({ startsAt: after, completedAt: null, deadline }, now)).toBe("scheduled");
    });

    it("is todo from startsAt on", () => {
      expect(todoStatus({ startsAt: now, completedAt: null, deadline }, now)).toBe("todo");
      expect(todoStatus({ startsAt: before, completedAt: null, deadline }, now)).toBe("todo");
    });

    it("is completed or overdue rather than scheduled", () => {
      expect(todoStatus({ startsAt: after, completedAt: before, deadline }, now)).toBe("completed");
      expect(todoStatus({ startsAt: after, completedAt: null, deadline: before }, now)).toBe(
        "overdue",
      );
    });
  });
});
