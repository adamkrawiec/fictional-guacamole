import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TodosForm } from "./todos-form";

const created = {
  id: 1,
  title: "Plan the trip",
  deadline: "2026-12-24T00:00:00.000Z",
  completedAt: null,
  createdAt: "2026-11-30T20:00:00.000Z",
  owner: { id: "u1", name: "Ada" },
  assigner: { id: "u1", name: "Ada" },
};

function mockFetch(result: Response | Error) {
  const fetchMock = vi.fn(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function fillIn(title: string, deadline = "2026-12-24") {
  const user = userEvent.setup();
  if (title) await user.type(screen.getByTestId("form-title-input"), title);
  if (deadline)
    fireEvent.change(screen.getByLabelText("Deadline"), { target: { value: deadline } });
  return user;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TodosForm", () => {
  it("starts empty", () => {
    render(<TodosForm />);

    expect(screen.getByTestId("form-title-input")).toHaveValue("");
    expect(screen.getByLabelText("Deadline")).toHaveValue("");
  });

  it("marks title and deadline as required", () => {
    render(<TodosForm />);

    expect(screen.getByTestId("form-title-input")).toBeRequired();
    expect(screen.getByLabelText("Deadline")).toBeRequired();
  });

  it("POSTs the title and the deadline as an ISO date, then empties the form", async () => {
    const fetchMock = mockFetch(Response.json({ todo: created }, { status: 201 }));
    const onSaved = vi.fn();
    render(<TodosForm onSaved={onSaved} />);

    const user = await fillIn("Plan the trip");
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Todo added.");
    expect(fetchMock).toHaveBeenCalledWith("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Plan the trip", deadline: "2026-12-24", ownerId: null }),
    });
    expect(onSaved).toHaveBeenCalledWith(created);
    expect(screen.getByTestId("form-title-input")).toHaveValue("");
    expect(screen.getByLabelText("Deadline")).toHaveValue("");
  });

  it("doesn't send anything without a deadline", async () => {
    const fetchMock = mockFetch(Response.json({ todo: created }, { status: 201 }));
    render(<TodosForm />);

    const user = await fillIn("Plan the trip", "");
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("doesn't send anything without a title", async () => {
    const fetchMock = mockFetch(Response.json({ todo: created }, { status: 201 }));
    render(<TodosForm />);

    const user = await fillIn("");
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the API's error and keeps what was typed", async () => {
    mockFetch(Response.json({ error: '"title" is not allowed to be empty' }, { status: 400 }));
    render(<TodosForm />);

    const user = await fillIn("   x");
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      '"title" is not allowed to be empty',
    );
    expect(screen.getByTestId("form-title-input")).toHaveValue("   x");
  });

  it("asks to sign in when the API responds with 401", async () => {
    mockFetch(Response.json({ error: "Unauthorized" }, { status: 401 }));
    render(<TodosForm />);

    const user = await fillIn("Plan the trip");
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Sign in to add a todo");
  });

  it("shows an error when the server can't be reached", async () => {
    mockFetch(new TypeError("Failed to fetch"));
    render(<TodosForm />);

    const user = await fillIn("Plan the trip");
    await user.click(screen.getByRole("button", { name: "Add todo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not reach the server. Please try again.",
    );
  });
});
