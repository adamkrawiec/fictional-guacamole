import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TextFilter } from "./text-filter";

describe("TextFilter", () => {
  it("shows the value it is given under its label", () => {
    render(<TextFilter label="Filter by name" name="name" value="ada" onChange={() => {}} />);

    expect(screen.getByLabelText("Filter by name")).toHaveValue("ada");
    expect(screen.getByLabelText("Filter by name")).toHaveAttribute("name", "name");
  });

  it("reports every change, without calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onChange = vi.fn();
    render(<TextFilter label="Filter by name" name="name" value="" onChange={onChange} />);

    await userEvent.type(screen.getByLabelText("Filter by name"), "a");

    expect(onChange).toHaveBeenCalledWith("a");
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
