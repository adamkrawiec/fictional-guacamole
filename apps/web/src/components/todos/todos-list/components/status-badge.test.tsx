import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it.each([
    ["todo", "To do"],
    ["scheduled", "Scheduled"],
    ["overdue", "Overdue"],
    ["completed", "Completed"],
  ] as const)("shows %s as %s", (status, label) => {
    render(<StatusBadge status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each(["todo", "scheduled", "overdue", "completed"] as const)(
    "has the same fixed width as %s",
    (status) => {
      render(<StatusBadge status={status} />);

      expect(screen.getByText(/To do|Scheduled|Overdue|Completed/)).toHaveClass("w-24");
    },
  );

  it("is plain text without onClick", () => {
    render(<StatusBadge status="todo" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("is a button that calls onClick when given one", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<StatusBadge status="overdue" onClick={onClick} aria-label="Mark it as completed" />);

    await user.click(screen.getByRole("button", { name: "Mark it as completed" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("previews the completed look on hover when clickable", () => {
    render(<StatusBadge status="todo" onClick={() => {}} />);

    expect(screen.getByRole("button", { name: "To do" })).toHaveClass(
      "hover:bg-emerald-50",
      "hover:text-emerald-700",
      "hover:opacity-80",
    );
  });

  it("switches its text to Completed on hover, keeping its accessible name", () => {
    render(<StatusBadge status="overdue" onClick={() => {}} />);

    const button = screen.getByRole("button", { name: "Overdue" });
    expect(screen.getByText("Overdue")).toHaveClass("group-hover:hidden");
    expect(screen.getByText("Completed")).toHaveClass("hidden", "group-hover:inline");
    expect(screen.getByText("Completed")).toHaveAttribute("aria-hidden", "true");
    expect(button).toHaveClass("group");
  });

  it("doesn't call onClick while disabled", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<StatusBadge status="todo" onClick={onClick} disabled />);

    await user.click(screen.getByRole("button", { name: "To do" }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it.each(["todo", "scheduled", "overdue", "completed"] as const)(
    "exposes the %s status as data-status, as plain text and as a button",
    (status) => {
      const { rerender } = render(<StatusBadge status={status} />);
      expect(screen.getByTestId("todo-status-badge")).toHaveAttribute("data-status", status);

      rerender(<StatusBadge status={status} onClick={() => {}} />);
      expect(screen.getByTestId("todo-status-badge")).toHaveAttribute("data-status", status);
    },
  );
});
