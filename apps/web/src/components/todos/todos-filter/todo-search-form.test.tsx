import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../../test/props";
import { TextFilter } from "../../filters/text-filter";
import { UserSelect } from "../../users/user-picker/user-select";
import { TodoSearchForm } from "./todo-search-form";

vi.mock("../../filters/text-filter", () => ({ TextFilter: vi.fn(() => null) }));
vi.mock("../../users/user-picker/user-select", () => ({ UserSelect: vi.fn(() => null) }));

describe("TodoSearchForm", () => {
  it("shows only the filters it is asked for", () => {
    render(<TodoSearchForm searching={false} onSubmit={vi.fn()} filters={["title"]} />);

    expect(TextFilter).toHaveBeenCalled();
    expect(UserSelect).not.toHaveBeenCalled();
  });

  it("labels the title and owner filters", () => {
    render(<TodoSearchForm searching={false} onSubmit={vi.fn()} filters={["title", "owner"]} />);

    expect(lastProps(TextFilter)).toMatchObject({ label: "Title", name: "title", value: "" });
    expect(lastProps(UserSelect)).toMatchObject({ label: "Owner", name: "owner" });
  });

  it("submits the trimmed title and the picked owner", async () => {
    const onSubmit = vi.fn();
    render(<TodoSearchForm searching={false} onSubmit={onSubmit} filters={["title", "owner"]} />);

    act(() => lastProps(TextFilter).onChange("  dog  "));
    act(() => lastProps(UserSelect).onChange?.("u1"));
    await userEvent.click(screen.getByTestId("todo-search-submit"));

    expect(onSubmit).toHaveBeenCalledWith("dog", "u1");
  });

  it("submits an empty title and no owner when nothing was picked", async () => {
    const onSubmit = vi.fn();
    render(<TodoSearchForm searching={false} onSubmit={onSubmit} filters={["title", "owner"]} />);

    await userEvent.click(screen.getByTestId("todo-search-submit"));

    expect(onSubmit).toHaveBeenCalledWith("", "");
  });

  it("passes the current values back to the filters", () => {
    render(<TodoSearchForm searching={false} onSubmit={vi.fn()} filters={["title", "owner"]} />);

    act(() => lastProps(TextFilter).onChange("dog"));
    act(() => lastProps(UserSelect).onChange?.("u1"));

    expect(lastProps(TextFilter).value).toBe("dog");
    expect(lastProps(UserSelect).value).toBe("u1");
  });

  it("disables the button while searching", () => {
    render(<TodoSearchForm searching onSubmit={vi.fn()} filters={["title"]} />);

    expect(screen.getByTestId("todo-search-submit")).toBeDisabled();
    expect(screen.getByTestId("todo-search-submit")).toHaveTextContent("Searching…");
  });
});
