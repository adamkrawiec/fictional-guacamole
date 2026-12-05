import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TodosFilter } from "./todos-filter";

describe("TodosFilter", () => {
  it("submits the trimmed phrase with the Search button", async () => {
    const onSubmit = vi.fn();
    render(<TodosFilter searching={false} onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText("Filter by title"), "  Milk  ");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(onSubmit).toHaveBeenCalledWith("Milk");
  });

  it("submits with Enter", async () => {
    const onSubmit = vi.fn();
    render(<TodosFilter searching={false} onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText("Filter by title"), "milk{Enter}");

    expect(onSubmit).toHaveBeenCalledWith("milk");
  });

  it("submits an empty phrase, which clears the filter", async () => {
    const onSubmit = vi.fn();
    render(<TodosFilter searching={false} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(onSubmit).toHaveBeenCalledWith("");
  });

  it("disables the button while searching", () => {
    render(<TodosFilter searching onSubmit={() => {}} />);

    expect(screen.getByRole("button", { name: "Searching…" })).toBeDisabled();
  });
});
