import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../test/props";
import { SearchForm } from "../filters/search-form";
import { UsersFilter } from "./users-filter";

vi.mock("../filters/search-form", () => ({ SearchForm: vi.fn(() => null) }));

describe("UsersFilter", () => {
  it("is a search form for the name, passing searching and onSubmit through", () => {
    const onSubmit = vi.fn();
    render(<UsersFilter searching onSubmit={onSubmit} />);

    expect(lastProps(SearchForm)).toEqual({
      label: "Name",
      name: "name",
      searching: true,
      onSubmit,
    });
  });
});
