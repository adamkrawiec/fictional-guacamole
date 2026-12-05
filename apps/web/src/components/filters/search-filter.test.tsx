import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchFilter } from "./search-filter";

const renderFilter = (props: { searching?: boolean; onSubmit?: (phrase: string) => void } = {}) =>
  render(
    <SearchFilter
      label="Filter by name"
      name="name"
      searching={props.searching ?? false}
      onSubmit={props.onSubmit ?? (() => {})}
    />,
  );

describe("SearchFilter", () => {
  it("submits the trimmed phrase with the Search button or Enter", async () => {
    const onSubmit = vi.fn();
    renderFilter({ onSubmit });

    await userEvent.type(screen.getByLabelText("Filter by name"), "  Ada  ");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    await userEvent.type(screen.getByLabelText("Filter by name"), "{Enter}");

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
