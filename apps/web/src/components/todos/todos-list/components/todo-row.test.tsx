import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TodoDto } from "../../../../api/todo-dto";
import { lastProps } from "../../../../test/props";
import { UserAvatar } from "../../../users/user-avatar";
import { StatusBadge } from "./status-badge";
import { TodoRow } from "./todo-row";

vi.mock("./status-badge", () => ({ StatusBadge: vi.fn(() => null) }));
vi.mock("../../../users/user-avatar", () => ({ UserAvatar: vi.fn(() => null) }));

const openTodo: TodoDto = {
  id: 1,
  title: "Buy groceries",
  status: "todo",
  availableActions: { completePath: "/api/todos/1/complete" },
  startsAt: "2026-11-25T00:00:00.000Z",
  deadline: "2026-12-01T00:00:00.000Z",
  completedAt: null,
  createdAt: "2026-11-01T10:00:00.000Z",
  owner: { id: "u1", name: "Ada" },
  assigner: null,
};
const completedTodo: TodoDto = { ...openTodo, status: "completed", availableActions: {} };

function renderRow(props: Partial<Parameters<typeof TodoRow>[0]> = {}) {
  render(
    <table>
      <tbody>
        <TodoRow todo={openTodo} {...props} />
      </tbody>
    </table>,
  );
}

describe("TodoRow", () => {
  it("shows the title, the owner and the deadline as a date", () => {
    renderRow();

    expect(screen.getByTestId("todo-row").tagName).toBe("TR");

    expect(screen.getByTestId("todo-row-title")).toHaveTextContent("Buy groceries");
    expect(screen.getByTestId("todo-row-owner")).toHaveTextContent("Ada");
    expect(screen.getByTestId("todo-row-deadline")).toHaveAttribute("datetime", "2026-12-01");
  });

  it("shows the owner's avatar", () => {
    renderRow({
      todo: { ...openTodo, owner: { id: "u1", name: "Ada", avatarUrl: "/avatars/a.webp" } },
    });

    expect(lastProps(UserAvatar)).toEqual({ userId: "u1", avatarUrl: "/avatars/a.webp" });
  });

  it("shows the start as a date", () => {
    renderRow();

    expect(screen.getByTestId("todo-row-starts-at")).toHaveAttribute("datetime", "2026-11-25");
  });

  it("shows a dash when the todo has no start", () => {
    renderRow({ todo: { ...openTodo, startsAt: null } });

    expect(screen.getByTestId("todo-row-starts-at")).toHaveTextContent("—");
  });

  it("strikes through only a completed todo", () => {
    renderRow({ todo: completedTodo });
    expect(screen.getByTestId("todo-row-title")).toHaveClass("line-through");
  });

  it("doesn't strike through an open todo", () => {
    renderRow();
    expect(screen.getByTestId("todo-row-title")).not.toHaveClass("line-through");
  });

  it("passes the status, the pending state and an accessible name to the badge", () => {
    renderRow({ pending: true });

    expect(lastProps(StatusBadge)).toMatchObject({
      status: "todo",
      disabled: true,
      "aria-label": 'Mark "Buy groceries" as completed',
    });
  });

  it("makes the badge emit the todo when the API sent a completePath", () => {
    const onStatusClick = vi.fn();
    renderRow({ onStatusClick });

    lastProps(StatusBadge).onClick?.();

    expect(onStatusClick).toHaveBeenCalledWith(openTodo);
  });

  it("leaves the badge without onClick when there's no completePath", () => {
    renderRow({ todo: completedTodo, onStatusClick: vi.fn() });
    expect(lastProps(StatusBadge).onClick).toBeUndefined();
  });

  it("leaves the badge without onClick when nobody listens", () => {
    renderRow();
    expect(lastProps(StatusBadge).onClick).toBeUndefined();
  });
});
