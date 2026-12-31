import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../api/client";
import { type CreatedTodo, createTodo } from "../../../api/todos";
import { lastProps } from "../../../test/props";
import type { DateField } from "../../date-field/date-field";
import { UserSelect } from "../../users/user-picker/user-select";
import { TodosForm } from "./todos-form";

vi.mock("../../../api/todos", () => ({ createTodo: vi.fn() }));
vi.mock("../../users/user-picker/user-select", () => ({ UserSelect: vi.fn(() => null) }));
vi.mock("../../date-field/date-field", () => ({
  DateField: vi.fn(({ label, onChange, ...props }: ComponentProps<typeof DateField>) => (
    <input
      {...props}
      aria-label={label}
      type="date"
      onChange={(event) => onChange(event.target.value)}
    />
  )),
}));
vi.mock("../../alert/error-alert", () => ({
  ErrorAlert: vi.fn(({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  )),
}));

const created: CreatedTodo = {
  id: 1,
  title: "Plan the trip",
  startsAt: null,
  deadline: "2026-12-24T00:00:00.000Z",
  completedAt: null,
  createdAt: "2026-11-30T20:00:00.000Z",
  owner: { id: "u1", name: "Ada" },
  assigner: { id: "u1", name: "Ada" },
};

async function fillIn(title: string, deadline = "2026-12-24") {
  const user = userEvent.setup();
  if (title) await user.type(screen.getByTestId("form-title-input"), title);
  if (deadline) {
    fireEvent.change(screen.getByTestId("form-deadline-input"), { target: { value: deadline } });
  }
  return user;
}

async function submitFilledIn(title = "Plan the trip") {
  const user = await fillIn(title);
  await user.click(screen.getByTestId("form-submit"));
}

describe("TodosForm", () => {
  it("starts empty, with no owner picked", () => {
    render(<TodosForm />);

    expect(screen.getByTestId("form-title-input")).toHaveValue("");
    expect(screen.getByTestId("form-deadline-input")).toHaveValue("");
    expect(lastProps(UserSelect)).toMatchObject({ label: "Owner", name: "owner", value: null });
  });

  it("doesn't let the start date pass the deadline", () => {
    render(<TodosForm />);

    fireEvent.change(screen.getByTestId("form-deadline-input"), {
      target: { value: "2026-12-24" },
    });

    expect(screen.getByTestId("form-starts-at-input")).toHaveAttribute("max", "2026-12-24");
  });

  it("creates the todo with the title, the dates and the picked owner, then empties the form", async () => {
    vi.mocked(createTodo).mockResolvedValue(created);
    const onSaved = vi.fn();
    render(<TodosForm onSaved={onSaved} />);
    act(() => lastProps(UserSelect).onChange?.("u2"));
    fireEvent.change(screen.getByTestId("form-starts-at-input"), {
      target: { value: "2026-12-20" },
    });

    await submitFilledIn();

    expect(await screen.findByTestId("todos-form-saved")).toBeInTheDocument();
    expect(createTodo).toHaveBeenCalledWith("/api/todos", {
      title: "Plan the trip",
      startsAt: "2026-12-20",
      deadline: "2026-12-24",
      ownerId: "u2",
    });
    expect(onSaved).toHaveBeenCalledWith(created);
    expect(screen.getByTestId("form-title-input")).toHaveValue("");
    expect(screen.getByTestId("form-starts-at-input")).toHaveValue("");
    expect(screen.getByTestId("form-deadline-input")).toHaveValue("");
    expect(lastProps(UserSelect).value).toBeNull();
  });

  it("sends no owner when none was picked, to the endpoint it is given", async () => {
    vi.mocked(createTodo).mockResolvedValue(created);
    render(<TodosForm endpoint="/api/teams/1/todos" />);

    await submitFilledIn();

    expect(createTodo).toHaveBeenCalledWith("/api/teams/1/todos", {
      title: "Plan the trip",
      startsAt: "",
      deadline: "2026-12-24",
      ownerId: null,
    });
  });

  it("hides the owner picker and sends no owner when owner isn't a visible field", async () => {
    vi.mocked(createTodo).mockResolvedValue(created);
    render(<TodosForm visibleFields={["title", "startsAt", "deadline"]} />);

    await submitFilledIn();

    expect(UserSelect).not.toHaveBeenCalled();
    expect(vi.mocked(createTodo).mock.lastCall?.[1]).toMatchObject({ ownerId: null });
  });

  it("shows only the visible fields", () => {
    render(<TodosForm visibleFields={["title", "deadline"]} />);

    expect(screen.queryByTestId("form-starts-at-input")).not.toBeInTheDocument();
    expect(screen.getByTestId("form-deadline-input")).toBeInTheDocument();
  });

  it("doesn't send anything without a deadline", async () => {
    render(<TodosForm />);

    const user = await fillIn("Plan the trip", "");
    await user.click(screen.getByTestId("form-submit"));

    expect(createTodo).not.toHaveBeenCalled();
  });

  it("doesn't send anything without a title", async () => {
    render(<TodosForm />);

    const user = await fillIn("");
    await user.click(screen.getByTestId("form-submit"));

    expect(createTodo).not.toHaveBeenCalled();
  });

  it("disables the button while saving", async () => {
    vi.mocked(createTodo).mockReturnValue(new Promise(() => {}));
    render(<TodosForm />);

    await submitFilledIn();

    expect(screen.getByTestId("form-submit")).toBeDisabled();
  });

  it.each([
    [new ApiError(400, '"title" is not allowed to be empty'), '"title" is not allowed to be empty'],
    [new ApiError(401, "Unauthorized"), "Sign in to add a todo"],
    [new ApiError(500), "Saving failed (500)"],
    [new TypeError("Failed to fetch"), "Could not reach the server. Please try again."],
  ])("shows an error and keeps what was typed when saving fails (%s)", async (error, message) => {
    vi.mocked(createTodo).mockRejectedValue(error);
    render(<TodosForm />);

    await submitFilledIn("   x");

    expect(await screen.findByTestId("error-alert")).toHaveTextContent(message);
    expect(screen.getByTestId("form-title-input")).toHaveValue("   x");
  });
});
