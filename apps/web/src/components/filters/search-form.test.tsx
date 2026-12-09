import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchForm } from "./search-form";

const renderFilter = (props: { searching?: boolean; onSubmit?: (phrase: string) => void } = {}) =>
  render(
    <SearchForm
      label="Name"
      name="name"
      searching={props.searching ?? false}
      onSubmit={props.onSubmit ?? (() => {})}
    />,
  );

describe("SearchForm", () => {
  it("submits the trimmed phrase with the Search button or Enter", async () => {
    const onSubmit = vi.fn();
    renderFilter({ onSubmit });

    await userEvent.type(screen.getByTestId("text-search-input"), "  Ada  ");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    await userEvent.type(screen.getByTestId("text-search-input"), "{Enter}");

    expect(onSubmit).toHaveBeenNthCalledWith(1, "Ada");
    expect(onSubmit).toHaveBeenNthCalledWith(2, "Ada");
  });

  it("submits an empty phrase, which clears the filter", async () => {
    const onSubmit = vi.fn();
    renderFilter({ onSubmit });

    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(onSubmit).toHaveBeenCalledWith("");
  });

  it("disables the button while searching", () => {
    renderFilter({ searching: true });

    expect(screen.getByRole("button", { name: "Searching…" })).toBeDisabled();
  });
});
