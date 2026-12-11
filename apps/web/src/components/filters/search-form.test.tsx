import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../test/props";
import { SearchForm } from "./search-form";
import { TextFilter } from "./text-filter";

vi.mock("./text-filter", () => ({ TextFilter: vi.fn(() => null) }));

const renderForm = (props: Partial<Parameters<typeof SearchForm>[0]> = {}) =>
  render(<SearchForm label="Name" name="name" searching={false} onSubmit={vi.fn()} {...props} />);

describe("SearchForm", () => {
  it("passes its label, name and the current phrase to the text filter", () => {
    renderForm();

    act(() => lastProps(TextFilter).onChange("ada"));

    expect(lastProps(TextFilter)).toMatchObject({ label: "Name", name: "name", value: "ada" });
  });

  it("submits the trimmed phrase", async () => {
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    act(() => lastProps(TextFilter).onChange("  Ada  "));
    await userEvent.click(screen.getByTestId("search-form-submit"));

    expect(onSubmit).toHaveBeenCalledWith("Ada");
  });

  it("submits an empty phrase, which clears the filter", async () => {
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    await userEvent.click(screen.getByTestId("search-form-submit"));

    expect(onSubmit).toHaveBeenCalledWith("");
  });

  it("disables the button while searching", () => {
    renderForm({ searching: true });

    expect(screen.getByTestId("search-form-submit")).toBeDisabled();
    expect(screen.getByTestId("search-form-submit")).toHaveTextContent("Searching…");
  });
});
